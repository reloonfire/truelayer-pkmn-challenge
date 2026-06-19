# Production readiness guide

Concrete implementation steps for each consideration from the README.

## Caching

PokeAPI data is static — species data never changes. Caching eliminates redundant upstream calls and protects against rate limits.

### What to do

Add a cache layer between the adapter and the upstream API. Use the `@nestjs/cache-manager` package with an in-memory cache (or Redis for distributed deployments).

```bash
yarn add @nestjs/cache-manager cache-manager
```

```typescript
// src/infrastructure/cache/cached-poke-api.adapter.ts
import { Injectable } from '@nestjs/common';
import { Cacheable } from 'cache-manager';

@Injectable()
export class CachedPokeApiAdapter implements PokemonRepository {
  constructor(
    private readonly pokeApi: PokeApiAdapter,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  async findByName(name: string): Promise<Pokemon> {
    const cacheKey = `pokemon:${name.toLowerCase()}`;
    const cached = await this.cache.get<Pokemon>(cacheKey);
    if (cached) return cached;

    const pokemon = await this.pokeApi.findByName(name);
    await this.cache.set(cacheKey, pokemon, 86_400_000); // 24h TTL
    return pokemon;
  }
}
```

For the FunTranslations adapter (rate limited to 5 req/min), cache aggressively with a shorter TTL:

```typescript
const cacheKey = `translation:${style}:${text}`;
const cached = await this.cache.get<string>(cacheKey);
if (cached) return cached;

const translated = await this.doTranslate(text, style);
await this.cache.set(cacheKey, translated, 300_000); // 5min TTL
return translated;
```

Wire in the module:

```typescript
// src/interfaces/pokemon.module.ts
import { CacheModule } from '@nestjs/cache-manager';

@Module({
  imports: [HttpModule, CacheModule.register({ ttl: 0 })],
  providers: [
    PokeApiAdapter,
    { provide: PokemonRepository, useClass: CachedPokeApiAdapter },
    // ...
  ],
})
```

### Key decisions

| Choice | Why |
|---|---|
| In-memory vs Redis | In-memory for single-instance; Redis when horizontal scaling |
| Cache-aside (lazy) | Simple, handles failures gracefully (miss → fetch) |
| Write-through | Not applicable — we never write data |
| TTL | 24h for PokeAPI (static data), 5min for translations (rate limit) |

---

## Resilience

External APIs fail. The system must degrade gracefully, not cascade failures.

### Circuit breaker

Use `@nestjs/bull` + `opossum` or wrap HTTP calls manually with a circuit breaker.

```bash
yarn add @nestjs/bull bull opossum
```

```typescript
// src/infrastructure/resilience/circuit-breaker.decorator.ts
import CircuitBreaker from 'opossum';

const options = {
  timeout: 5_000,        // 5s max per request
  errorThresholdPercentage: 50,  // open after 50% failures
  resetTimeout: 30_000,  // try again after 30s
};

function createBreaker<T>(fn: (...args: unknown[]) => Promise<T>) {
  const breaker = new CircuitBreaker(fn, options);
  breaker.fallback(() => {
    throw new ServiceUnavailableException('PokeAPI is temporarily unavailable');
  });
  return breaker.fire.bind(breaker);
}
```

### Retry with exponential backoff

Use `@nestjs/axios` interceptors or a dedicated retry wrapper.

```typescript
// src/infrastructure/resilience/retry.interceptor.ts
import { Injectable, NestInterceptor } from '@nestjs/common';
import { retryWhen, delay, scan, takeWhile, throwError } from 'rxjs';

@Injectable()
export class RetryInterceptor implements NestInterceptor {
  intercept(context, next) {
    return next.handle().pipe(
      retryWhen((errors) =>
        errors.pipe(
          scan((count, err) => {
            if (count >= 3 || err.status !== 429) throw err;
            return count + 1;
          }, 0),
          delay((attempt) => 2 ** attempt * 1000), // 1s, 2s, 4s
        ),
      ),
    );
  }
}
```

### Bulkhead pattern

Isolate external API calls into a dedicated thread pool so one slow downstream doesn't starve the main thread.

```typescript
// Use a semaphore or dedicated connection pool
import Bottleneck from 'bottleneck';

const pokeApiLimiter = new Bottleneck({
  maxConcurrent: 5,
  minTime: 200, // 5 req/s max
});

const funTranslationsLimiter = new Bottleneck({
  maxConcurrent: 1,
  minTime: 12_000, // 5 req/min = 1 per 12s
});
```

### Key decisions

| Choice | Why |
|---|---|
| Circuit breaker for downstream | Prevents cascading failures when an API is down |
| Retry only on 429/5xx | Don't retry 4xx — they won't succeed |
| Exponential backoff + jitter | Prevents thundering herd on retry |
| Bulkhead per API | One slow API doesn't block calls to another |

---

## Observability

### Structured logging

```bash
yarn add @nestjs/common pino pino-pretty
```

```typescript
// src/main.ts
import { Logger } from 'nestjs-pino';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  await app.listen(3000);
}
```

```typescript
// Log with correlation IDs in every request
app.use((req, res, next) => {
  req.correlationId = crypto.randomUUID();
  next();
});
```

### Metrics

```bash
yarn add @nestjs/terminus prom-client
```

```typescript
// src/interfaces/health/health.controller.ts
import { HealthCheckService, HttpHealthIndicator } from '@nestjs/terminus';

@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private http: HttpHealthIndicator,
  ) {}

  @Get()
  check() {
    return this.health.check([
      () => this.http.pingCheck('pokeapi', 'https://pokeapi.co/api/v2/'),
      () => this.http.pingCheck('funtranslations', 'https://api.funtranslations.mercxry.me/v1/'),
    ]);
  }
}
```

```typescript
// Prometheus metrics
import { makeCounter, makeHistogram } from 'prom-client';

const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Request duration in seconds',
  labelNames: ['method', 'route', 'status'],
});

const upstreamApiCalls = new Counter({
  name: 'upstream_api_calls_total',
  help: 'Total calls to external APIs',
  labelNames: ['api', 'status'],
});
```

### Distributed tracing

```bash
yarn add @nestjs/microservices @opentelemetry/node
```

For a simpler approach, add correlation IDs to logs and propagate them via HTTP headers (`x-correlation-id`) when calling downstream APIs.

### Key decisions

| Choice | Why |
|---|---|
| Pino for logging | Fastest JSON logger for Node.js |
| correlation-id in every request | Traces a request across service boundaries |
| Prometheus metrics | Industry standard, integrates with Grafana |
| Terminus health checks | Built into NestJS, easy to wire |

---

## Rate limiting & auth

### Application-level rate limiting

```bash
yarn add @nestjs/throttler
```

```typescript
// src/app.module.ts
import { ThrottlerModule } from '@nestjs/throttler';

@Module({
  imports: [
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]), // 100 req/min per IP
  ],
})
```

Apply more granular limits per endpoint if needed:

```typescript
@Controller('pokemon')
@Throttle({ default: { ttl: 60_000, limit: 10 } })
export class PokemonController {}
```

### API key auth (if needed)

```bash
yarn add @nestjs/passport passport passport-headerapikey
```

```typescript
// src/interfaces/auth/api-key.strategy.ts
import { HeaderAPIKeyStrategy } from 'passport-headerapikey';

@Injectable()
export class ApiKeyStrategy extends PassportStrategy(HeaderAPIKeyStrategy) {
  constructor() {
    super({ header: 'x-api-key' }, true, (apiKey, done) => {
      const valid = apiKey === process.env.API_KEY;
      return done(null, valid ? {} : false);
    });
  }
}
```

### Key decisions

| Choice | Why |
|---|---|
| ThrottlerModule | NestJS-native, supports multiple stores (Redis) |
| HeaderAPIKey strategy | Simple, stateless, standard for service-to-service |
| Per-endpoint limits | Protect expensive endpoints (translated) more aggressively |

---

## Testing

### Contract tests

Validate that your adapters correctly interpret the external API responses, even when the API changes.

```bash
yarn add @pact-foundation/pact
```

```typescript
// test/contracts/pokeapi.pact.spec.ts
describe('PokeAPI contract', () => {
  const provider = new Pact({ consumer: 'pokemon-api', provider: 'pokeapi' });

  it('returns pokemon-species shape', () => {
    return provider
      .given('a pokemon exists')
      .uponReceiving('a request for charizard')
      .withRequest({ method: 'GET', path: '/api/v2/pokemon-species/charizard' })
      .willRespondWith({ status: 200, body: { ... } })
      .verify(() => pokeApiAdapter.findByName('charizard'));
  });
});
```

Or simpler: snapshot tests that capture actual API responses and alert on unexpected changes.

### Load tests

```bash
yarn add -D artillery
```

```yaml
# artillery.yml
config:
  target: "http://localhost:3000"
  phases:
    - duration: 60
      arrivalRate: 10
      rampTo: 50
scenarios:
  - flow:
      - get:
          url: "/pokemon/charizard"
      - get:
          url: "/pokemon/pikachu/translated"
```

### Key decisions

| Choice | Why |
|---|---|
| Contract tests | Catch external API breaking changes early in CI |
| Snapshot tests | Quick to add, catch unexpected data format shifts |
| Artillery load tests | Validates caching and circuit breaker work under load |

---

## CI/CD

```yaml
# .github/workflows/ci.yml
name: CI
on: [push]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: make test
      - run: make test-e2e
      - run: make lint

  build-and-push:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: docker build --target=runner -t app:${{ github.sha }} .
      - run: docker tag app:${{ github.sha }} registry.example.com/app:${{ github.sha }}
      - run: docker push registry.example.com/app:${{ github.sha }}
```

### Dockerfile improvements for CI

Add a non-root user and read-only filesystem for production:

```dockerfile
FROM node:22-alpine AS runner

RUN addgroup -S app && adduser -S app -G app
USER app

WORKDIR /app
COPY --chown=app:app --from=build /app/dist ./dist
COPY --chown=app:app package.json yarn.lock ./
RUN yarn install --frozen-lockfile --production

EXPOSE 3000
CMD ["node", "dist/main.js"]
```

### Key decisions

| Choice | Why |
|---|---|
| Gate deploy on tests | Never deploy broken code |
| Tag images with SHA | Traceable deployments, easy rollback |
| Non-root user | Reduces attack surface |
| Read-only FS | Prevents writes at runtime (defence in depth) |

---

## Security

### Input validation

Validate the `name` parameter to prevent injection or abuse:

```typescript
// src/interfaces/controllers/pokemon.controller.ts
import { IsString, Matches } from 'class-validator';
import { ParseUUIDPipe } from '@nestjs/common';

// Option 1: pipe-level validation
@Get(':name')
async getPokemon(
  @Param('name', new ParseUUIDPipe({ version: '4' })) name: string,
) {}

// Option 2: DTO-level (more flexible)
export class PokemonParams {
  @IsString()
  @Matches(/^[a-zA-Z-]+$/)
  name: string;
}
```

### Dependency scanning

```yaml
# .github/workflows/security.yml
name: Security scan
on: [push]
jobs:
  snyk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: snyk/actions/node@master
        with:
          args: --severity-threshold=high
```

### Docker security

```dockerfile
# Already covered above — non-root user + --production install
# Additional: pin base image digest instead of tag
FROM node:22-alpine@sha256:abc123...
```

### Key decisions

| Choice | Why |
|---|---|
| Input validation at controller | Reject bad input before it reaches business logic |
| Allowlist character validation | Only valid Pokemon names pass through |
| Snyk in CI | Automatically block PRs with vulnerable deps |
| Pinned base image digest | Reproducible builds, no surprise updates |

---

## Summary checklist

- [ ] Cache layer (in-memory or Redis)
- [ ] Circuit breaker for PokeAPI and FunTranslations
- [ ] Retry with exponential backoff on 5xx/429
- [ ] Bulkhead / per-API connection limiting
- [ ] Structured JSON logging with correlation IDs
- [ ] Health check endpoint (`GET /health`)
- [ ] Prometheus metrics (request duration, upstream calls)
- [ ] Rate limiting per client IP
- [ ] API key authentication (if private service)
- [ ] Contract tests for external APIs
- [ ] Load tests in CI
- [ ] CI/CD pipeline (test → build → push)
- [ ] Non-root user in Dockerfile
- [ ] Dependency scanning
- [ ] Input validation on public endpoints

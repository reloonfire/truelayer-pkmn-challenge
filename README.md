# Pokemon API

A NestJS API that returns Pokemon information with fun translations.

- **`GET /pokemon/:name`** — returns name, description (first English flavour text), habitat, and legendary status
- **`GET /pokemon/:name/translated`** — same as above but the description is translated:
  - **Yoda** if the Pokemon's habitat is `cave` or it's legendary
  - **Shakespeare** otherwise

Both endpoints fetch live data from [PokeAPI](https://pokeapi.co/) and [FunTranslations API](https://funtranslations.mercxry.me/).

## Quick start

```bash
make test        # run unit tests
make start       # docker compose up — server on http://localhost:3000
```

**No Node.js or Yarn required.** Only Docker.

## All commands

| `make` target | What it does |
|---|---|
| `start` | Start production server on `:3000` |
| `build` | Compile TypeScript |
| `test` | Run 22 unit tests |
| `test-e2e` | Run 4 integration tests |
| `test-cov` | Run tests with coverage report |
| `test-watch` | Run tests in watch mode |
| `lint` | Lint all source files |
| `format` | Format with Prettier |
| `clean` | Remove `dist/` and `coverage/` |

Run any target directly without `make`:

```bash
docker compose run --rm test          # unit tests
docker compose run --rm test yarn lint
docker compose run --rm test yarn test:e2e
```

## Architecture

```
src/
├── domain/            # Enterprise business rules
│   ├── entities/      #   Pokemon entity (zero framework deps)
│   └── ports/         #   Repository & translation interfaces
├── application/       # Application business rules
│   └── use-cases/     #   GetPokemon, GetTranslatedPokemon
├── infrastructure/    # Interface adapters
│   ├── adapters/      #   PokeApi, FunTranslations (implements ports)
│   └── http/          #   Shared HTTP module
└── interfaces/        # Frameworks & drivers
    ├── controllers/   #   NestJS controllers
    ├── dto/           #   Response DTOs
    └── pokemon.module.ts
```

**Dependency Rule**: source code dependencies point inward. Domain knows nothing about NestJS, HTTP, or external APIs. Adapters implement interfaces defined by the domain layer. Controllers are thin — they parse input, call a use case, and return the result.

## API examples

```bash
# Basic info
curl http://localhost:3000/pokemon/charizard
# {"name":"charizard","description":"Spits fire that is hot enough to melt boulders. It may cause forest fires by blowing flames.","habitat":"mountain","isLegendary":false}

# Translated description
curl http://localhost:3000/pokemon/charizard/translated
# {"name":"charizard","description":"Spits fire that is hot enough to melt boulders, it doeth. It may cause forest fires by blowing flames, hmm.","habitat":"mountain","isLegendary":false}

# Unknown Pokemon
curl http://localhost:3000/pokemon/unknown
# {"message":"Pokemon 'unknown' not found","statusCode":404}
```

## Production considerations

If this were going to production, here's what would change:

### Caching

The PokeAPI data is static — a Pokemon's species data never changes. A cache (Redis or in-memory with TTL) would eliminate redundant upstream calls. The FunTranslations API has a 5 req/min rate limit, making caching essential for reliability at scale.

### Resilience

- **Circuit breaker** for external API calls — if PokeAPI or FunTranslations is down, fail fast instead of exhausting timeouts
- **Retry with exponential backoff** for transient failures (rate limits, network glitches)
- **Bulkhead / connection pooling** to isolate external call resource usage

### Observability

- Structured logging (JSON) with correlation IDs
- Metrics: request latency, error rates, upstream API response times
- Health check endpoint (`GET /health`) verifying upstream connectivity
- Distributed tracing across service boundaries

### Rate limiting & auth

- Application-level rate limiting per client/IP to protect against abuse
- API key validation if the service is internal-facing

### Testing

- Contract tests for external API integrations
- Load/stress tests to validate caching and resilience patterns
- Snapshot tests for response schemas to catch unintended changes

### CI/CD

- Automated pipeline: lint → unit test → build → e2e test → docker build → deploy
- Docker image tagged with commit SHA, deployed via rolling update or blue/green

### Security

- Input validation/sanitization on the `name` parameter
- Dependency scanning (Snyk / Dependabot)
- Non-root user in the Dockerfile
- Read-only filesystem at runtime

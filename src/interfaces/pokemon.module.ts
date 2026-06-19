import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { TerminusModule } from '@nestjs/terminus';
import { HttpModule } from '../infrastructure/http/http.module';
import { PokeApiAdapter } from '../infrastructure/adapters/poke-api.adapter';
import { FunTranslationsAdapter } from '../infrastructure/adapters/fun-translations.adapter';
import { CachedPokeApiAdapter } from '../infrastructure/cache/cached-poke-api.adapter';
import { CachedFunTranslationsAdapter } from '../infrastructure/cache/cached-fun-translations.adapter';
import { GetPokemonUseCase } from '../application/use-cases/get-pokemon.use-case';
import { GetTranslatedPokemonUseCase } from '../application/use-cases/get-translated-pokemon.use-case';
import { PokemonController } from './controllers/pokemon.controller';
import { HealthController } from './health/health.controller';
import { CorrelationIdMiddleware } from './middleware/correlation-id.middleware';
import { POKEMON_REPOSITORY, TRANSLATION_SERVICE } from '../infrastructure/di-tokens';

@Module({
  imports: [
    HttpModule,
    CacheModule.register({ ttl: 0 }),
    TerminusModule,
  ],
  controllers: [PokemonController, HealthController],
  providers: [
    PokeApiAdapter,
    FunTranslationsAdapter,
    {
      provide: POKEMON_REPOSITORY,
      useClass: CachedPokeApiAdapter,
    },
    {
      provide: TRANSLATION_SERVICE,
      useClass: CachedFunTranslationsAdapter,
    },
    {
      provide: GetPokemonUseCase,
      useFactory: (repository: PokeApiAdapter) =>
        new GetPokemonUseCase(repository),
      inject: [POKEMON_REPOSITORY],
    },
    {
      provide: GetTranslatedPokemonUseCase,
      useFactory: (
        repository: PokeApiAdapter,
        translationService: FunTranslationsAdapter,
      ) => new GetTranslatedPokemonUseCase(repository, translationService),
      inject: [POKEMON_REPOSITORY, TRANSLATION_SERVICE],
    },
  ],
})
export class PokemonModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(CorrelationIdMiddleware).forRoutes('*');
  }
}

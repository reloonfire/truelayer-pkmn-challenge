import { Module } from '@nestjs/common';
import { HttpModule } from '../infrastructure/http/http.module';
import { PokeApiAdapter } from '../infrastructure/adapters/poke-api.adapter';
import { FunTranslationsAdapter } from '../infrastructure/adapters/fun-translations.adapter';
import { GetPokemonUseCase } from '../application/use-cases/get-pokemon.use-case';
import { GetTranslatedPokemonUseCase } from '../application/use-cases/get-translated-pokemon.use-case';
import { PokemonController } from './controllers/pokemon.controller';

@Module({
  imports: [HttpModule],
  controllers: [PokemonController],
  providers: [
    PokeApiAdapter,
    FunTranslationsAdapter,
    {
      provide: GetPokemonUseCase,
      useFactory: (pokeApiAdapter: PokeApiAdapter) =>
        new GetPokemonUseCase(pokeApiAdapter),
      inject: [PokeApiAdapter],
    },
    {
      provide: GetTranslatedPokemonUseCase,
      useFactory: (
        pokeApiAdapter: PokeApiAdapter,
        funTranslationsAdapter: FunTranslationsAdapter,
      ) =>
        new GetTranslatedPokemonUseCase(pokeApiAdapter, funTranslationsAdapter),
      inject: [PokeApiAdapter, FunTranslationsAdapter],
    },
  ],
})
export class PokemonModule {}

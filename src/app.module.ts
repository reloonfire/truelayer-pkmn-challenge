import { Module } from '@nestjs/common';
import { PokemonModule } from './interfaces/pokemon.module';

@Module({
  imports: [PokemonModule],
})
export class AppModule {}

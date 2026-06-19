import { Pokemon } from '../entities/pokemon.entity';

export interface PokemonRepository {
  findByName(name: string): Promise<Pokemon>;
}

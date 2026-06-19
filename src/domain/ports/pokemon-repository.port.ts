import { Pokemon } from '../value-objects/pokemon.value-object';

export interface PokemonRepository {
  findByName(name: string): Promise<Pokemon>;
}

import { Pokemon } from '../../domain/value-objects/pokemon.value-object';
import { PokemonRepository } from '../../domain/ports/pokemon-repository.port';

export class GetPokemonUseCase {
  constructor(private readonly pokemonRepository: PokemonRepository) {}

  async execute(name: string): Promise<Pokemon> {
    return this.pokemonRepository.findByName(name);
  }
}

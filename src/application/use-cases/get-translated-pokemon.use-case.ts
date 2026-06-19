import { Pokemon } from '../../domain/value-objects/pokemon.value-object';
import { PokemonRepository } from '../../domain/ports/pokemon-repository.port';
import {
  TranslationService,
  TranslationStyle,
} from '../../domain/ports/translation-service.port';

export class GetTranslatedPokemonUseCase {
  constructor(
    private readonly pokemonRepository: PokemonRepository,
    private readonly translationService: TranslationService,
  ) {}

  async execute(name: string): Promise<Pokemon> {
    const pokemon = await this.pokemonRepository.findByName(name);

    const translationStyle = this.determineTranslationStyle(pokemon);

    const translatedDescription = await this.translationService.translate(
      pokemon.description,
      translationStyle,
    );

    return new Pokemon(
      pokemon.name,
      translatedDescription,
      pokemon.habitat,
      pokemon.isLegendary,
    );
  }

  private determineTranslationStyle(pokemon: Pokemon): TranslationStyle {
    const isCaveDweller = pokemon.habitat === 'cave';
    return isCaveDweller || pokemon.isLegendary ? 'yoda' : 'shakespeare';
  }
}

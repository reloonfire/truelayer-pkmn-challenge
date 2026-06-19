import { GetTranslatedPokemonUseCase } from './get-translated-pokemon.use-case';
import { PokemonRepository } from '../../domain/ports/pokemon-repository.port';
import { TranslationService } from '../../domain/ports/translation-service.port';
import { Pokemon } from '../../domain/value-objects/pokemon.value-object';

describe('GetTranslatedPokemonUseCase', () => {
  let useCase: GetTranslatedPokemonUseCase;
  let mockRepository: jest.Mocked<PokemonRepository>;
  let mockTranslationService: jest.Mocked<TranslationService>;

  beforeEach(() => {
    mockRepository = {
      findByName: jest.fn(),
    };
    mockTranslationService = {
      translate: jest.fn(),
    };
    useCase = new GetTranslatedPokemonUseCase(
      mockRepository,
      mockTranslationService,
    );
  });

  describe('translation style determination', () => {
    it('should use yoda translation for legendary pokemon', async () => {
      const legendaryPokemon = new Pokemon(
        'mewtwo',
        'A legendary pokemon.',
        'rare',
        true,
      );
      mockRepository.findByName.mockResolvedValue(legendaryPokemon);
      mockTranslationService.translate.mockResolvedValue(
        'A legendary pokemon, yoda style.',
      );

      const result = await useCase.execute('mewtwo');

      expect(mockTranslationService.translate).toHaveBeenCalledWith(
        'A legendary pokemon.',
        'yoda',
      );
      expect(result.description).toBe('A legendary pokemon, yoda style.');
    });

    it('should use yoda translation for cave-dwelling pokemon', async () => {
      const cavePokemon = new Pokemon('zubat', 'A cave bat.', 'cave', false);
      mockRepository.findByName.mockResolvedValue(cavePokemon);
      mockTranslationService.translate.mockResolvedValue(
        'A cave bat, yoda style.',
      );

      const result = await useCase.execute('zubat');

      expect(mockTranslationService.translate).toHaveBeenCalledWith(
        'A cave bat.',
        'yoda',
      );
      expect(result.description).toBe('A cave bat, yoda style.');
    });

    it('should use shakespeare translation for non-legendary, non-cave pokemon', async () => {
      const normalPokemon = new Pokemon(
        'charizard',
        'A fire pokemon.',
        'mountain',
        false,
      );
      mockRepository.findByName.mockResolvedValue(normalPokemon);
      mockTranslationService.translate.mockResolvedValue(
        'A fire pokemon, Shakespeare style.',
      );

      const result = await useCase.execute('charizard');

      expect(mockTranslationService.translate).toHaveBeenCalledWith(
        'A fire pokemon.',
        'shakespeare',
      );
      expect(result.description).toBe('A fire pokemon, Shakespeare style.');
    });

    it('should use yoda translation for cave-dwelling and legendary pokemon', async () => {
      const caveLegendaryPokemon = new Pokemon(
        'some-pokemon',
        'A description.',
        'cave',
        true,
      );
      mockRepository.findByName.mockResolvedValue(caveLegendaryPokemon);
      mockTranslationService.translate.mockResolvedValue('Yoda translation.');

      await useCase.execute('some-pokemon');

      expect(mockTranslationService.translate).toHaveBeenCalledWith(
        'A description.',
        'yoda',
      );
    });
  });

  it('should preserve name, habitat, and isLegendary fields', async () => {
    const pokemon = new Pokemon(
      'pikachu',
      'An electric mouse.',
      'forest',
      false,
    );
    mockRepository.findByName.mockResolvedValue(pokemon);
    mockTranslationService.translate.mockResolvedValue(
      'An electric mouse, Shakespeare style.',
    );

    const result = await useCase.execute('pikachu');

    expect(result.name).toBe('pikachu');
    expect(result.habitat).toBe('forest');
    expect(result.isLegendary).toBe(false);
  });

  it('should propagate repository errors', async () => {
    const error = new Error('Pokemon not found');
    mockRepository.findByName.mockRejectedValue(error);

    await expect(useCase.execute('unknown')).rejects.toThrow(error);
  });

  it('should propagate translation errors', async () => {
    const pokemon = new Pokemon(
      'charizard',
      'A fire pokemon.',
      'mountain',
      false,
    );
    mockRepository.findByName.mockResolvedValue(pokemon);
    const error = new Error('Translation failed');
    mockTranslationService.translate.mockRejectedValue(error);

    await expect(useCase.execute('charizard')).rejects.toThrow(error);
  });
});

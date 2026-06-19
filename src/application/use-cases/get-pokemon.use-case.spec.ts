import { GetPokemonUseCase } from './get-pokemon.use-case';
import { PokemonRepository } from '../../domain/ports/pokemon-repository.port';
import { Pokemon } from '../../domain/value-objects/pokemon.value-object';

describe('GetPokemonUseCase', () => {
  let useCase: GetPokemonUseCase;
  let mockRepository: jest.Mocked<PokemonRepository>;

  const mockPokemon = new Pokemon(
    'charizard',
    'Spits fire that is hot enough to melt boulders.',
    'mountain',
    false,
  );

  beforeEach(() => {
    mockRepository = {
      findByName: jest.fn(),
    };
    useCase = new GetPokemonUseCase(mockRepository);
  });

  it('should return pokemon from repository', async () => {
    mockRepository.findByName.mockResolvedValue(mockPokemon);

    const result = await useCase.execute('charizard');

    expect(result).toEqual(mockPokemon);
    expect(mockRepository.findByName).toHaveBeenCalledWith('charizard');
  });

  it('should propagate repository errors', async () => {
    const error = new Error('Pokemon not found');
    mockRepository.findByName.mockRejectedValue(error);

    await expect(useCase.execute('unknown')).rejects.toThrow(error);
  });
});

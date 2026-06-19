import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { PokemonController } from './pokemon.controller';
import { GetPokemonUseCase } from '../../application/use-cases/get-pokemon.use-case';
import { GetTranslatedPokemonUseCase } from '../../application/use-cases/get-translated-pokemon.use-case';
import { Pokemon } from '../../domain/value-objects/pokemon.value-object';

describe('PokemonController', () => {
  let controller: PokemonController;
  let getPokemonUseCase: jest.Mocked<GetPokemonUseCase>;
  let getTranslatedPokemonUseCase: jest.Mocked<GetTranslatedPokemonUseCase>;

  const mockPokemon = new Pokemon(
    'charizard',
    'Spits fire.',
    'mountain',
    false,
  );

  beforeEach(async () => {
    getPokemonUseCase = { execute: jest.fn() } as any;
    getTranslatedPokemonUseCase = { execute: jest.fn() } as any;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PokemonController],
      providers: [
        { provide: GetPokemonUseCase, useValue: getPokemonUseCase },
        {
          provide: GetTranslatedPokemonUseCase,
          useValue: getTranslatedPokemonUseCase,
        },
      ],
    }).compile();

    controller = module.get<PokemonController>(PokemonController);
  });

  describe('getPokemon', () => {
    it('should return pokemon data', async () => {
      getPokemonUseCase.execute.mockResolvedValue(mockPokemon);

      const result = await controller.getPokemon('charizard');

      expect(result).toEqual({
        name: 'charizard',
        description: 'Spits fire.',
        habitat: 'mountain',
        isLegendary: false,
      });
    });

    it('should throw NotFoundException on 404 errors', async () => {
      getPokemonUseCase.execute.mockRejectedValue(
        new Error('Request failed with status code 404'),
      );

      await expect(controller.getPokemon('unknown')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should propagate non-404 errors', async () => {
      getPokemonUseCase.execute.mockRejectedValue(new Error('Network error'));

      await expect(controller.getPokemon('charizard')).rejects.toThrow(
        'Network error',
      );
    });
  });

  describe('getTranslatedPokemon', () => {
    it('should return translated pokemon data', async () => {
      const translatedPokemon = new Pokemon(
        'charizard',
        'Spits fire, yoda style.',
        'mountain',
        false,
      );
      getTranslatedPokemonUseCase.execute.mockResolvedValue(translatedPokemon);

      const result = await controller.getTranslatedPokemon('charizard');

      expect(result).toEqual({
        name: 'charizard',
        description: 'Spits fire, yoda style.',
        habitat: 'mountain',
        isLegendary: false,
      });
    });

    it('should throw NotFoundException on 404 errors', async () => {
      getTranslatedPokemonUseCase.execute.mockRejectedValue(
        new Error('Request failed with status code 404'),
      );

      await expect(controller.getTranslatedPokemon('unknown')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});

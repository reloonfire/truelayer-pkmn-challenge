import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { of, throwError } from 'rxjs';
import { AxiosResponse } from 'axios';
import { PokeApiAdapter } from './poke-api.adapter';
import { Pokemon } from '../../domain/value-objects/pokemon.value-object';

describe('PokeApiAdapter', () => {
  let adapter: PokeApiAdapter;
  let httpService: jest.Mocked<HttpService>;

  const mockAxiosResponse = <T>(data: T): AxiosResponse<T> => ({
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: { headers: {} } as any,
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PokeApiAdapter,
        {
          provide: HttpService,
          useValue: { get: jest.fn(), post: jest.fn() },
        },
      ],
    }).compile();

    adapter = module.get<PokeApiAdapter>(PokeApiAdapter);
    httpService = module.get(HttpService);
  });

  it('should map pokemon-species response to Pokemon entity', async () => {
    const apiResponse = {
      name: 'charizard',
      flavor_text_entries: [
        {
          flavor_text: 'Spits fire that\nis hot enough to\nmelt boulders.',
          language: { name: 'en' },
        },
      ],
      habitat: { name: 'mountain' },
      is_legendary: false,
    };

    httpService.get.mockReturnValue(of(mockAxiosResponse(apiResponse)));

    const result = await adapter.findByName('charizard');

    expect(result).toBeInstanceOf(Pokemon);
    expect(result.name).toBe('charizard');
    expect(result.description).toBe(
      'Spits fire that is hot enough to melt boulders.',
    );
    expect(result.habitat).toBe('mountain');
    expect(result.isLegendary).toBe(false);
  });

  it('should lowercase the pokemon name in the URL', async () => {
    const apiResponse = {
      name: 'charizard',
      flavor_text_entries: [
        { flavor_text: 'A fire pokemon.', language: { name: 'en' } },
      ],
      habitat: null,
      is_legendary: false,
    };

    httpService.get.mockReturnValue(of(mockAxiosResponse(apiResponse)));

    await adapter.findByName('Charizard');

    expect(httpService.get).toHaveBeenCalledWith(
      'https://pokeapi.co/api/v2/pokemon-species/charizard',
    );
  });

  it('should return null habitat when habitat is missing', async () => {
    const apiResponse = {
      name: 'magnemite',
      flavor_text_entries: [
        { flavor_text: 'A magnet pokemon.', language: { name: 'en' } },
      ],
      habitat: null,
      is_legendary: false,
    };

    httpService.get.mockReturnValue(of(mockAxiosResponse(apiResponse)));

    const result = await adapter.findByName('magnemite');

    expect(result.habitat).toBeNull();
  });

  it('should throw when no English description exists', async () => {
    const apiResponse = {
      name: 'unknown',
      flavor_text_entries: [
        { flavor_text: 'Un texte français.', language: { name: 'fr' } },
      ],
      habitat: null,
      is_legendary: false,
    };

    httpService.get.mockReturnValue(of(mockAxiosResponse(apiResponse)));

    await expect(adapter.findByName('unknown')).rejects.toThrow(
      'No English description found for this Pokemon',
    );
  });

  it('should propagate HTTP errors', async () => {
    httpService.get.mockReturnValue(
      throwError(() => new Error('Request failed with status code 404')),
    );

    await expect(adapter.findByName('nonexistent')).rejects.toThrow(
      'Request failed with status code 404',
    );
  });
});

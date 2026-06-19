import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { of, throwError } from 'rxjs';
import { AxiosResponse } from 'axios';
import { FunTranslationsAdapter } from './fun-translations.adapter';

describe('FunTranslationsAdapter', () => {
  let adapter: FunTranslationsAdapter;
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
        FunTranslationsAdapter,
        {
          provide: HttpService,
          useValue: { get: jest.fn(), post: jest.fn() },
        },
      ],
    }).compile();

    adapter = module.get<FunTranslationsAdapter>(FunTranslationsAdapter);
    httpService = module.get(HttpService);
  });

  it('should translate text using shakespeare style', async () => {
    const apiResponse = {
      contents: {
        translated: 'Prithee, thou art a fine pokemon.',
        text: 'You are a fine pokemon.',
        translation: 'shakespeare',
      },
    };

    httpService.post.mockReturnValue(of(mockAxiosResponse(apiResponse)));

    const result = await adapter.translate(
      'You are a fine pokemon.',
      'shakespeare',
    );

    expect(result).toBe('Prithee, thou art a fine pokemon.');
    expect(httpService.post).toHaveBeenCalledWith(
      'https://api.funtranslations.mercxry.me/v1/translate/shakespeare',
      { text: 'You are a fine pokemon.' },
    );
  });

  it('should translate text using yoda style', async () => {
    const apiResponse = {
      contents: {
        translated: 'Most afraid of the dark, I am.',
        text: 'I am very afraid of the dark.',
        translation: 'yoda',
      },
    };

    httpService.post.mockReturnValue(of(mockAxiosResponse(apiResponse)));

    const result = await adapter.translate(
      'I am very afraid of the dark.',
      'yoda',
    );

    expect(result).toBe('Most afraid of the dark, I am.');
    expect(httpService.post).toHaveBeenCalledWith(
      'https://api.funtranslations.mercxry.me/v1/translate/yoda',
      { text: 'I am very afraid of the dark.' },
    );
  });

  it('should propagate HTTP errors', async () => {
    httpService.post.mockReturnValue(
      throwError(() => new Error('Request failed with status code 429')),
    );

    await expect(
      adapter.translate('Some text.', 'shakespeare'),
    ).rejects.toThrow('Request failed with status code 429');
  });
});

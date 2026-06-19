import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { FunTranslationsAdapter } from '../adapters/fun-translations.adapter';
import {
  TranslationService,
  TranslationStyle,
} from '../../domain/ports/translation-service.port';

@Injectable()
export class CachedFunTranslationsAdapter implements TranslationService {
  constructor(
    private readonly funTranslations: FunTranslationsAdapter,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  async translate(text: string, style: TranslationStyle): Promise<string> {
    const cacheKey = `translation:${style}:${text}`;
    const cached = await this.cache.get<string>(cacheKey);
    if (cached) return cached;

    const translated = await this.funTranslations.translate(text, style);
    await this.cache.set(cacheKey, translated, 300_000);
    return translated;
  }
}

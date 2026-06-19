import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import {
  TranslationService,
  TranslationStyle,
} from '../../domain/ports/translation-service.port';

interface FunTranslationsResponse {
  contents: {
    translated: string;
    text: string;
    translation: string;
  };
}

@Injectable()
export class FunTranslationsAdapter implements TranslationService {
  private readonly baseUrl = 'https://api.funtranslations.mercxry.me/v1';

  constructor(private readonly httpService: HttpService) {}

  async translate(text: string, style: TranslationStyle): Promise<string> {
    const url = `${this.baseUrl}/translate/${style}`;
    const { data } = await firstValueFrom(
      this.httpService.post<FunTranslationsResponse>(url, { text }),
    );

    return data.contents.translated;
  }
}

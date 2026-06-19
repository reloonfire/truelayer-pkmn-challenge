export type TranslationStyle = 'shakespeare' | 'yoda';

export interface TranslationService {
  translate(text: string, style: TranslationStyle): Promise<string>;
}

import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';

@Injectable()
export class PokemonNamePipe implements PipeTransform<string, string> {
  transform(value: string): string {
    const sanitized = value.trim().toLowerCase();

    if (!sanitized) {
      throw new BadRequestException('Pokemon name must not be empty');
    }

    if (!/^[a-z-]+$/.test(sanitized)) {
      throw new BadRequestException(
        'Pokemon name must only contain letters and hyphens',
      );
    }

    return sanitized;
  }
}

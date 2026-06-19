import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { Pokemon } from '../../domain/value-objects/pokemon.value-object';
import { PokemonRepository } from '../../domain/ports/pokemon-repository.port';

interface PokeApiSpeciesResponse {
  name: string;
  flavor_text_entries: Array<{
    flavor_text: string;
    language: { name: string };
  }>;
  habitat: { name: string } | null;
  is_legendary: boolean;
}

@Injectable()
export class PokeApiAdapter implements PokemonRepository {
  private readonly baseUrl = 'https://pokeapi.co/api/v2';

  constructor(private readonly httpService: HttpService) {}

  async findByName(name: string): Promise<Pokemon> {
    const url = `${this.baseUrl}/pokemon-species/${name.toLowerCase()}`;
    const { data } = await firstValueFrom(
      this.httpService.get<PokeApiSpeciesResponse>(url),
    );

    const description = this.extractEnglishDescription(data);
    const habitat = data.habitat?.name ?? null;

    return new Pokemon(data.name, description, habitat, data.is_legendary);
  }

  private extractEnglishDescription(data: PokeApiSpeciesResponse): string {
    const entry = data.flavor_text_entries.find(
      (entry) => entry.language.name === 'en',
    );
    if (!entry) {
      throw new Error('No English description found for this Pokemon');
    }
    return entry.flavor_text
      .replace(/[\f\n\r]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
}

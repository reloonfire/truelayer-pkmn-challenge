import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { PokemonRepository } from '../../domain/ports/pokemon-repository.port';
import { PokeApiAdapter } from '../adapters/poke-api.adapter';
import { Pokemon } from '../../domain/value-objects/pokemon.value-object';

@Injectable()
export class CachedPokeApiAdapter implements PokemonRepository {
  constructor(
    private readonly pokeApi: PokeApiAdapter,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  async findByName(name: string): Promise<Pokemon> {
    const cacheKey = `pokemon:${name.toLowerCase()}`;
    const cached = await this.cache.get<Pokemon>(cacheKey);
    if (cached) return cached;

    const pokemon = await this.pokeApi.findByName(name);
    await this.cache.set(cacheKey, pokemon, 86_400_000);
    return pokemon;
  }
}

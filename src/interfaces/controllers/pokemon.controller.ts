import { Controller, Get, Param, NotFoundException } from '@nestjs/common';
import { GetPokemonUseCase } from '../../application/use-cases/get-pokemon.use-case';
import { GetTranslatedPokemonUseCase } from '../../application/use-cases/get-translated-pokemon.use-case';
import { PokemonResponseDto } from '../dto/pokemon-response.dto';
import { PokemonNamePipe } from '../pipes/pokemon-name.pipe';

@Controller('pokemon')
export class PokemonController {
  constructor(
    private readonly getPokemonUseCase: GetPokemonUseCase,
    private readonly getTranslatedPokemonUseCase: GetTranslatedPokemonUseCase,
  ) {}

  @Get(':name')
  async getPokemon(
    @Param('name', PokemonNamePipe) name: string,
  ): Promise<PokemonResponseDto> {
    try {
      const pokemon = await this.getPokemonUseCase.execute(name);
      return new PokemonResponseDto(
        pokemon.name,
        pokemon.description,
        pokemon.habitat,
        pokemon.isLegendary,
      );
    } catch (error) {
      if (error instanceof Error && error.message.includes('404')) {
        throw new NotFoundException(`Pokemon '${name}' not found`);
      }
      throw error;
    }
  }

  @Get(':name/translated')
  async getTranslatedPokemon(
    @Param('name', PokemonNamePipe) name: string,
  ): Promise<PokemonResponseDto> {
    try {
      const pokemon = await this.getTranslatedPokemonUseCase.execute(name);
      return new PokemonResponseDto(
        pokemon.name,
        pokemon.description,
        pokemon.habitat,
        pokemon.isLegendary,
      );
    } catch (error) {
      if (error instanceof Error && error.message.includes('404')) {
        throw new NotFoundException(`Pokemon '${name}' not found`);
      }
      throw error;
    }
  }
}

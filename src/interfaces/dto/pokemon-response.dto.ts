export class PokemonResponseDto {
  constructor(
    public readonly name: string,
    public readonly description: string,
    public readonly habitat: string | null,
    public readonly isLegendary: boolean,
  ) {}
}

import { Controller, Get } from '@nestjs/common';
import {
  HealthCheckService,
  HealthCheck,
  HttpHealthIndicator,
} from '@nestjs/terminus';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly http: HttpHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () =>
        this.http.pingCheck('pokeapi', 'https://pokeapi.co/api/v2/pokemon-species/charizard'),
      () =>
        this.http.pingCheck(
          'funtranslations',
          'https://api.funtranslations.mercxry.me/v1/translate/shakespeare',
        ),
    ]);
  }
}

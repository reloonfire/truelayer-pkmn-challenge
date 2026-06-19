import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';

describe('Pokemon API (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('GET /pokemon/:name', () => {
    it('should return basic pokemon info for a known pokemon', () => {
      return request(app.getHttpServer())
        .get('/pokemon/charizard')
        .expect(200)
        .expect((res: request.Response) => {
          expect(res.body).toHaveProperty('name', 'charizard');
          expect(res.body).toHaveProperty('description');
          expect(res.body).toHaveProperty('habitat');
          expect(res.body).toHaveProperty('isLegendary');
          expect(typeof res.body.isLegendary).toBe('boolean');
        });
    });

    it('should return 404 for an unknown pokemon', () => {
      return request(app.getHttpServer())
        .get('/pokemon/unknown-monster-12345')
        .expect(404);
    });
  });

  describe('GET /pokemon/:name/translated', () => {
    it('should return pokemon info with translated description', () => {
      return request(app.getHttpServer())
        .get('/pokemon/charizard/translated')
        .expect(200)
        .expect((res: request.Response) => {
          expect(res.body).toHaveProperty('name', 'charizard');
          expect(res.body).toHaveProperty('description');
          expect(res.body).toHaveProperty('habitat');
          expect(res.body).toHaveProperty('isLegendary');
        });
    });

    it('should return 404 for an unknown pokemon', () => {
      return request(app.getHttpServer())
        .get('/pokemon/unknown-monster-12345/translated')
        .expect(404);
    });
  });
});

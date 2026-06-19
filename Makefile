.PHONY: build start start-dev start-prod lint format test test-watch test-cov test-e2e docker-up docker-build clean

build:
	docker compose run --rm test yarn build

start:
	docker compose up

start-dev:
	docker compose run --rm -p 3000:3000 app yarn start:dev

start-prod:
	docker compose up

lint:
	docker compose run --rm test yarn lint

format:
	docker compose run --rm test yarn format

test:
	docker compose run --rm test

test-watch:
	docker compose run --rm test yarn test:watch

test-cov:
	docker compose run --rm test yarn test:cov

test-e2e:
	docker compose run --rm test yarn test:e2e

docker-up:
	docker compose up

docker-build:
	docker compose build

clean:
	rm -rf dist coverage

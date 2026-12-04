COMPOSE ?= docker compose

.PHONY: up down logs dev

up:
	$(COMPOSE) up --build -d

down:
	$(COMPOSE) down

logs:
	$(COMPOSE) logs -f

dev:
	python serve.py

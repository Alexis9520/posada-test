# QuantifyGourmet - Makefile
# Comandos útiles para desarrollo

.PHONY: help up down db app logs clean build test test-integration gradle-wrapper

# Colores para output
BLUE := \033[36m
GREEN := \033[32m
YELLOW := \033[33m
RED := \033[31m
NC := \033[0m # No Color

help: ## Muestra esta ayuda
	@echo "$(BLUE)QuantifyGourmet - Comandos disponibles:$(NC)"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-20s$(NC) %s\n", $$1, $$2}'

# ═══════════════════════════════════════════════════════
# DOCKER COMMANDS
# ═══════════════════════════════════════════════════════

up: ## Levanta todos los servicios (app + db)
	@echo "$(BLUE)Iniciando QuantifyGourmet...$(NC)"
	docker-compose up --build -d
	@echo "$(GREEN)Servicios iniciados!$(NC)"
	@echo "$(YELLOW)API: http://localhost:8080$(NC)"
	@echo "$(YELLOW)Swagger: http://localhost:8080/swagger-ui.html$(NC)"
	@echo "$(YELLOW)PgAdmin: http://localhost:5050$(NC)"

down: ## Detiene todos los servicios
	@echo "$(BLUE)Deteniendo servicios...$(NC)"
	docker-compose down
	@echo "$(GREEN)Servicios detenidos$(NC)"

db: ## Solo levanta la base de datos
	@echo "$(BLUE)Iniciando PostgreSQL...$(NC)"
	docker-compose up postgres pgadmin -d
	@echo "$(GREEN)Base de datos lista!$(NC)"
	@echo "$(YELLOW)PostgreSQL: localhost:5432$(NC)"
	@echo "$(YELLOW)PgAdmin: http://localhost:5050$(NC)"

app: ## Solo levanta la aplicación (requiere db)
	@echo "$(BLUE)Iniciando aplicación...$(NC)"
	docker-compose up app --build -d
	@echo "$(GREEN)Aplicación iniciada!$(NC)"
	@echo "$(YELLOW)API: http://localhost:8080$(NC)"

logs: ## Muestra logs de todos los servicios
	docker-compose logs -f

logs-app: ## Muestra logs solo de la aplicación
	docker-compose logs -f app

db-logs: ## Muestra logs solo de la base de datos
	docker-compose logs -f postgres

clean: ## Limpia contenedores y volúmenes
	@echo "$(RED)Limpiando contenedores y volúmenes...$(NC)"
	docker-compose down -v
	docker system prune -f
	@echo "$(GREEN)Limpieza completada$(NC)"

# ═══════════════════════════════════════════════════════
# GRADLE COMMANDS
# ═══════════════════════════════════════════════════════

build: ## Build del proyecto
	@echo "$(BLUE)Compilando proyecto...$(NC)"
	./gradlew clean build -x test
	@echo "$(GREEN)Build completado!$(NC)"

test: ## Ejecuta tests unitarios
	@echo "$(BLUE)Ejecutando tests...$(NC)"
	./gradlew test
	@echo "$(GREEN)Tests completados!$(NC)"

test-integration: ## Ejecuta tests de integración
	@echo "$(BLUE)Ejecutando tests de integración...$(NC)"
	./gradlew integrationTest
	@echo "$(GREEN)Tests de integración completados!$(NC)"

test-all: ## Ejecuta todos los tests
	@echo "$(BLUE)Ejecutando todos los tests...$(NC)"
	./gradlew test integrationTest
	@echo "$(GREEN)Todos los tests completados!$(NC)"

coverage: ## Genera reporte de cobertura
	@echo "$(BLUE)Generando reporte de cobertura...$(NC)"
	./gradlew test jacocoTestReport
	@echo "$(GREEN)Reporte generado en: build/reports/jacoco/test/html/index.html$(NC)"

run: ## Ejecuta la aplicación localmente (requiere db)
	@echo "$(BLUE)Iniciando aplicación local...$(NC)"
	./gradlew bootRun

dev: ## Modo desarrollo con hot reload
	@echo "$(BLUE)Iniciando en modo desarrollo...$(NC)"
	./gradlew bootRun --args='--spring.profiles.active=dev'

# ═══════════════════════════════════════════════════════
# DATABASE COMMANDS
# ═══════════════════════════════════════════════════════

migrate: ## Ejecuta migraciones Flyway
	@echo "$(BLUE)Ejecutando migraciones...$(NC)"
	./gradlew flywayMigrate
	@echo "$(GREEN)Migraciones completadas!$(NC)"

migrate-info: ## Muestra información de migraciones
	./gradlew flywayInfo

db-clean: ## Limpia la base de datos (⚠️ CUIDADO)
	@echo "$(RED)⚠️ Esto eliminará todos los datos de la base de datos$(NC)"
	@read -p "¿Estás seguro? [y/N] " confirm && [ $$confirm = y ] && ./gradlew flywayClean || echo "Cancelado"

# ═══════════════════════════════════════════════════════
# UTILITY COMMANDS
# ═══════════════════════════════════════════════════════

format: ## Formatea el código con ktlint (si está configurado)
	./gradlew ktlintFormat

lint: ## Ejecuta linting con ktlint
	./gradlew ktlintCheck

dependencies-tree: ## Muestra árbol de dependencias
	./gradlew dependencies

wrapper: ## Actualiza Gradle wrapper
	./gradlew wrapper --gradle-version 8.5

# ═══════════════════════════════════════════════════════
# SETUP COMMANDS
# ═══════════════════════════════════════════════════════

setup: ## Configura el proyecto inicial
	@echo "$(BLUE)Configurando proyecto...$(NC)"
	@if not exist .env copy .env.example .env
	@echo "$(GREEN)Proyecto configurado!$(NC)"
	@echo "$(YELLOW)1. Revisa el archivo .env y configura las variables$(NC)"
	@echo "$(YELLOW)2. Ejecuta 'make db' para iniciar la base de datos$(NC)"
	@echo "$(YELLOW)3. Ejecuta 'make run' para iniciar la aplicación$(NC)"

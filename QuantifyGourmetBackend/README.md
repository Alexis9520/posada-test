# QuantifyGourmet

Sistema de gestión para restaurantes con cálculo de costos, control de inventario y análisis de rentabilidad.

## 🚀 Tecnologías

- **Backend:** Kotlin + Spring Boot 3.4
- **Base de Datos:** PostgreSQL 16
- **Seguridad:** Spring Security + JWT
- **Documentación:** OpenAPI/Swagger
- **Comunicación Real-time:** WebSockets
- **Migraciones:** Flyway
- **Testing:** JUnit 5 + MockK + TestContainers
- **Contenerización:** Docker + Docker Compose

## 📋 Requisitos

- Java 21 (JDK)
- Docker y Docker Compose
- Gradle 8.5+ (o usar wrapper)

## 🛠️ Configuración Inicial

1. **Clonar y configurar:**
```bash
make setup
```

2. **Configurar variables de entorno:**
```bash
cp .env.example .env
# Editar .env con tus configuraciones
```

3. **Iniciar base de datos:**
```bash
make db
```

4. **Ejecutar aplicación:**
```bash
make run
```

## 🔗 Endpoints

| Servicio | URL |
|----------|-----|
| API Base | http://localhost:8080 |
| Swagger UI | http://localhost:8080/swagger-ui.html |
| API Docs | http://localhost:8080/api-docs |
| Actuator Health | http://localhost:8080/actuator/health |
| PgAdmin | http://localhost:5050 |

## 🧪 Testing

```bash
# Tests unitarios
make test

# Tests de integración
make test-integration

# Todos los tests
make test-all

# Cobertura
make coverage
```

## 🐳 Docker

```bash
# Todo el stack
make up

# Solo base de datos
make db

# Ver logs
make logs

# Detener todo
make down

# Limpiar volúmenes
make clean
```

## 📁 Estructura del Proyecto

```
quantifyGourmet/
├── src/main/kotlin/com/example/quantifygourmet/
│   ├── config/          # Configuraciones (Security, WebSocket, etc.)
│   ├── controller/      # REST Controllers
│   ├── service/         # Business Logic
│   ├── repository/      # Repositorios JPA
│   ├── entity/          # Entidades JPA
│   ├── dto/             # DTOs (Request/Response)
│   ├── mapper/          # MapStruct Mappers
│   ├── security/        # JWT, Filters, Config Security
│   ├── websocket/       # WebSocket handlers
│   ├── exception/       # Excepciones y handlers
│   └── util/            # Utilidades
├── src/main/resources/
│   └── db/migration/    # Flyway migrations
├── docker/              # Configuraciones Docker
├── docs/                # Documentación
└── ...
```

## 📄 Licencia

MIT License

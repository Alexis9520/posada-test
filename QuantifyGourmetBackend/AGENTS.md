# Agent Operational Guide (AGENTS.md)

This repository contains the Backend for QuantifyGourmet, a restaurant management system.
It is a **Spring Boot 3.4+** application written in **Kotlin (JVM 21)**.

## 1. Build & Execution
Use the Gradle wrapper (`gradlew`) for all operations.

### Core Commands
- **Build**: `./gradlew clean build -x test` (Skip tests for quick build)
- **Run App**: `./gradlew bootRun`
- **Run All Tests**: `./gradlew test`
- **Run Specific Test**: 
  ```bash
  ./gradlew test --tests "com.example.quantifygourmet.service.AuthServiceTest"
  ./gradlew test --tests "*AuthServiceTest.login*"
  ```
- **Run Integration Tests**: `./gradlew integrationTest`
- **Check Style/Lint**: `./gradlew ktlintCheck` (if available) or standard build.

### Environment
- **Java**: JDK 21 required.
- **Database**: PostgreSQL 16 (Production/Dev), H2 (Tests), TestContainers (Integration).
- **Docker**: Use `docker-compose up -d` to start dependencies (Postgres).
- **Ports**: App runs on 8080. DB on 5432.

## 2. Architecture & Patterns

### Layers
- **Controller** (`web`): REST endpoints only. Delegate strictly to Service. Return `ResponseEntity<Dto>`.
  - Use `@RestController`, `@RequestMapping("/api/v1/...")`.
- **Service** (`service`): Business logic. DIRECT CLASSES (no interfaces unless necessary for polymorphism). 
  - `@Transactional` by default on class level.
- **Repository** (`repository`): Spring Data JPA interfaces.
- **Entity** (`entity`): JPA `@Entity` classes. 
  - Use `UUID` for IDs.
  - Extend `BaseEntity` for audit fields (id, created_at, etc.) if available.
- **DTO** (`dto`): Strictly separate `Request` and `Response` DTOs.
  - Use `data class` for immutability.
- **Mapper** (`mapper`): Use `MapStruct` interface with `@Mapper(componentModel = "spring")`.

### Kotlin Specifics
- **Immutability**: Use `val` by default. `var` only when necessary (e.g., JPA entities).
- **Null Safety**: Use nullable types `?` correctly. Avoid `!!`.
- **Expression Bodies**: Use `= ...` for simple one-line functions.
  ```kotlin
  fun findById(id: UUID) = repository.findById(id)
  ```
- **Collections**: Prefer read-only `List` over `MutableList` in public APIs.

## 3. Coding Standards

### Naming Conventions
- **Classes**: PascalCase (`AuthService`, `UserEntity`).
- **Functions/Vars**: camelCase (`generateToken`, `userId`).
- **Constants**: UPPER_SNAKE_CASE (`MAX_RETRY_COUNT`).
- **Packages**: lowercase (`com.example.quantifygourmet.service`).
- **Test Methods**: Backticks allowed for descriptive names.
  - `fun \`should throw exception when user not found\`()`

### Error Handling
- Use `GlobalExceptionHandler` (`@RestControllerAdvice`).
- Throw custom exceptions from Service layer:
  - `ResourceNotFoundException("Mensaje")`
  - `AuthenticationException("Mensaje")`
  - `BusinessRuleException("Mensaje")`
- DO NOT catch generic `Exception` unless logging and rethrowing.

### Database / Flyway
- Schema changes MUST go in `src/main/resources/db/migration`.
- Naming format: `V{YYYYMMDDHHmmSS}__description_snake_case.sql`.
- **Critical**: NEVER modify an existing migration file after it has been applied/pushed. Create a new version.
- Use PostgreSQL specific types if needed (e.g., JSONB), but handle gracefully in JPA.

## 4. Testing Guidelines

### Unit Tests (`src/test/kotlin`)
- Use **MockK** for mocking dependencies.
- annotate with `@ExtendWith(MockKExtension::class)` or usually just `@Test` with simple MockK usage.
- Focus on Service layer logic.
- Do NOT load Spring Context (`@SpringBootTest`) for unit tests.

### Integration Tests (`src/integrationTest/kotlin`)
- Use `@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)`.
- Use `TestContainers` for real DB interactions.
- Test Controller -> Service -> DB flow.

## 5. Security & Auth
- Spring Security + JWT.
- **Current User**: Use `SecurityUtils` component.
  ```kotlin
  val currentUser = securityUtils.getCurrentUser() // Returns Usuario?
  val currentUserId = securityUtils.getCurrentUserId()
  ```
- **Passwords**: MUST be hashed (BCrypt) before saving.
- **Roles**: Defined in `Usuario.RolUsuario` enum (ADMIN_SISTEMA, CAJA, etc.).

## 6. Common Workflow for Agents
When adding a new feature (e.g., "Manage Suppliers"):
1.  **Entity**: Create `Supplier` entity in `entity` package.
2.  **Repository**: Create `SupplierRepository`.
3.  **DTOs**: Create `CreateSupplierRequest` and `SupplierResponse`.
4.  **Mapper**: Create `SupplierMapper`.
5.  **Service**: Create `SupplierService` with CRUD logic.
6.  **Controller**: Create `SupplierController` with endpoints.
7.  **Migration**: Add Flyway script for `suppliers` table.
8.  **Tests**: Write unit tests for Service and integration tests for Controller.

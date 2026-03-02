# 🧪 Tests de Integración - Implementación

## ✅ Estado Actual

### Configuración Base (Funcionando)

| Componente | Estado | Descripción |
|------------|--------|-------------|
| `IntegrationTestBase` | ✅ | Clase base para tests de integración |
| `TestDatabaseConfig` | ✅ | Configuración de BD H2 para tests |
| `HealthIntegrationTest` | ✅ | Test básico funcionando |
| `AuthIntegrationTest` | ⚠️ | Estructura creada (necesita ajustes) |

### Estructura de Tests de Integración

```
src/test/kotlin/com/example/quantifygourmet/integration/
├── IntegrationTestBase.kt          # Clase base
├── config/
│   ├── TestDatabaseConfig.kt       # Config BD H2
│   └── TestContainersConfig.kt     # Config PostgreSQL (para Docker)
└── controller/
    ├── HealthIntegrationTest.kt    # ✅ Funcionando
    └── AuthIntegrationTest.kt      # ⚠️ Estructura creada
```

---

## 🎯 Tests Disponibles

### HealthIntegrationTest ✅
```kotlin
@Test
fun `health endpoint debe retornar 200`() {
    mockMvc.perform(get("/actuator/health"))
        .andExpect(status().isOk)
}
```
**Resultado:** PASANDO

---

## 🔧 Configuración

### application-integration-test.yml
- Perfil: `integration-test`
- BD: H2 en memoria (modo PostgreSQL)
- DDL: `create-drop` (crea al inicio, borra al final)
- Flyway: Desactivado

### Para usar PostgreSQL real (TestContainers):

1. **Tener Docker instalado y corriendo**
2. **Editar `TestDatabaseConfig.kt`:**
   ```kotlin
   // Comentar la configuración H2
   // Descomentar la configuración TestContainers
   ```
3. **Ejecutar tests:**
   ```bash
   ./gradlew test --tests "com.example.quantifygourmet.integration.*"
   ```

---

## 🚀 Cómo crear nuevos tests de integración

```kotlin
class MiIntegrationTest : IntegrationTestBase() {

    @Autowired
    private lateinit var miRepository: MiRepository

    @BeforeEach
    fun init() {
        // Limpiar y preparar datos
        miRepository.deleteAll()
    }

    @Test
    fun `flujo completo de ejemplo`() {
        // Given - Preparar datos
        val request = MiRequest(...)

        // When - Ejecutar petición HTTP
        mockMvc.perform(
            post("/api/v1/mi-endpoint")
                .contentType(MediaType.APPLICATION_JSON)
                .content(request.toJson())
        )
            // Then - Verificar resultado
            .andExpect(status().isCreated)
            .andExpect(jsonPath("$.id").exists())
    }
}
```

---

## 📋 Próximos Tests de Integración Sugeridos

1. **PedidoIntegrationTest**
   - Crear pedido completo
   - Enviar a cocina
   - Cambiar estados de items
   - Marcar entregado

2. **CajaIntegrationTest**
   - Abrir caja
   - Registrar pagos (todos los métodos)
   - Registrar movimientos
   - Cerrar caja con arqueo

3. **WebSocketIntegrationTest**
   - Conectar cliente
   - Suscribirse a canales
   - Enviar/recibir mensajes

---

## 💻 Comandos útiles

```bash
# Ejecutar todos los tests de integración
./gradlew test --tests "com.example.quantifygourmet.integration.*"

# Ejecutar test específico
./gradlew test --tests "com.example.quantifygourmet.integration.controller.HealthIntegrationTest"

# Ejecutar con reporte detallado
./gradlew test --tests "com.example.quantifygourmet.integration.*" --info

# Ver reporte HTML
open build/reports/tests/test/index.html
```

---

## ⚠️ Notas

- Los tests de integración usan **H2** por defecto (más rápido, no requiere Docker)
- Para tests más realistas con **PostgreSQL**, activar TestContainers
- Cada test limpia la BD al inicio (`@BeforeEach`)
- Los tests son independientes entre sí

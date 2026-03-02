# 📋 Product Requirements Document (PRD)
## QuantifyGourmet - Backend API

---

## 1. 🎯 Visión General

**QuantifyGourmet** es un sistema integral de gestión para cadenas de restaurantes que permite:
- **Gestión Multi-Sede**: Control centralizado de múltiples locales.
- **Flujo Operativo Completo**: Desde la toma de pedidos (Mozo) -> Cocina -> Caja.
- **Gestión de Menús**: Creación dinámica de cartas y menús del día.
- **Control de Caja**: Apertura, cierre, arqueo y control de efectivo.
- **Reportes en Tiempo Real**: Ventas, productos top y rendimiento de personal.

---

## 2. 🏗️ Arquitectura Técnica

### 2.1 Stack Tecnológico

| Capa | Tecnología | Versión |
|------|------------|---------|
| **Lenguaje** | Kotlin | 2.2.21 |
| **Framework** | Spring Boot | 3.4.2 |
| **JVM** | Java | 21 (LTS) |
| **Base de Datos** | PostgreSQL | 16+ |
| **Migraciones** | Flyway | Latest |
| **Seguridad** | Spring Security + JWT | Latest |
| **Documentación** | SpringDoc OpenAPI (Swagger) | 2.8.4 |
| **Build Tool** | Gradle (Kotlin DSL) | 8.5+ |
| **Testing** | JUnit 5 + MockK + TestContainers | Latest |

### 2.2 Arquitectura de Capas (Simplificada)

```
┌─────────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │  REST API   │  │  WebSocket  │  │  Swagger/OpenAPI    │  │
│  │ (Controllers)│  │ (Stomp)     │  │  (Docs)             │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
├─────────────────────────────────────────────────────────────┤
│                    BUSINESS LAYER                           │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │   Services  │  │   DTOs      │  │   Security Utils    │  │
│  │ (Kotlin Cls)│  │ (Data Cls)  │  │                     │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
├─────────────────────────────────────────────────────────────┤
│                     DATA LAYER                              │
│  ┌─────────────┐  ┌─────────────┐                           │
│  │ Repositories│  │  Entities   │                           │
│  │ (JPA/Spring)│  │ (JPA)       │                           │
│  └─────────────┘  └─────────────┘                           │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. 📦 Módulos Principales

### 3.1 Gestión de Usuarios y Seguridad
- **Roles**: ADMIN_SISTEMA, ADMIN_SEDE, CAJA, MOZO, COCINERO.
- **Auth**: Login con DNI/Password, JWT (Access + Refresh Token).
- **Alcance**: Usuarios asignados a una Sede específica (excepto Admin Sistema).

### 3.2 Gestión de Sedes y Mesas
- **Sedes**: Locales físicos (ej. "Miraflores", "Centro").
- **Mesas**: Configuración de mesas por sede (Capacidad, Ubicación).
- **Setup**: Wizard inicial para crear admin y primera sede.

### 3.3 Catálogo y Menús
- **Productos**: Platos base (ej. "Lomo Saltado").
- **Menús/Cartas**: Agrupación de productos para venta (ej. "Menú Ejecutivo Lunes").
    - **Items**: Precios especiales por menú, disponibilidad diaria.
    - **Estado**: BORRADOR -> ACTIVO.

### 3.4 Pedidos y Cocina
- **Ciclo de Vida**: CREADO -> EN_COCINA -> LISTO -> ENTREGADO -> PAGADO.
- **Cocina**: Visualización de comandas en tiempo real (KDS - Kitchen Display System).
- **Mozos**: Toma de pedidos desde móvil/tablet.

### 3.5 Caja y Pagos
- **Sesiones**: Apertura y Cierre de caja por turno.
- **Movimientos**: Entradas/Salidas de efectivo (ej. "Compra hielo").
- **Pagos**: Múltiples métodos (Efectivo, Tarjeta, Yape/Plin).
- **Arqueo**: Conteo de billetes y monedas al cierre.

### 3.6 Reportes
- **Ventas**: Totalizados por día, método de pago.
- **Top Productos**: Ranking de platos más vendidos.
- **Rendimiento**: Ventas por Mozo.

---

## 4. 📚 Endpoints API (Resumen)

### Autenticación (`/api/v1/auth`)
- `POST /login` - Ingreso al sistema
- `POST /refresh` - Renovar token
- `GET /me` - Perfil del usuario

### Menús (`/api/v1/menus`)
- `GET /sede/{id}/activo` - Menú vigente hoy
- `POST /` - Crear nueva carta
- `POST /{id}/items` - Agregar platos
- `POST /{id}/publicar` - Activar menú

### Pedidos (`/api/v1/pedidos`)
- `POST /` - Crear pedido (Mozo)
- `POST /{id}/enviar-cocina` - Comandar
- `GET /cocina/{sedeId}/pendientes` - KDS (Cocina)

### Caja (`/api/v1/caja`)
- `POST /sede/{id}/abrir` - Iniciar turno
- `POST /{id}/movimiento` - Registrar gasto/ingreso
- `POST /{id}/cerrar` - Fin de turno y arqueo
- `POST /{id}/pago` - Cobrar cuenta

### Reportes (`/api/v1/reportes`)
- `GET /ventas` - Reporte financiero
- `GET /top-productos` - Ranking de platos

---

## 5. 🐳 Configuración Docker

### 5.1 Servicios
- **App**: Spring Boot (Puerto 8080)
- **DB**: PostgreSQL 16 (Puerto 5432)

### 5.2 Comandos
```bash
# Levantar todo
docker-compose up -d

# Ver logs
docker-compose logs -f app
```

---

## 6. 🧪 Testing Strategy

### 6.1 Unit Tests (JUnit 5 + MockK)
- Foco en **Services**.
- Mockear Repositories.
- Validar lógica de negocio (cálculos, cambios de estado).

### 6.2 Integration Tests (TestContainers)
- Foco en **Controllers -> Service -> DB**.
- Levanta un PostgreSQL real en contenedor.
- Valida queries, constraints de BD y flujo HTTP.

### 6.3 Ejecución
```bash
# Unitarios
./gradlew test

# Integración (requiere Docker)
./gradlew integrationTest
```

---

## 7. ✅ Estado del Proyecto

- [x] **Core**: Autenticación y Usuarios
- [x] **Configuración**: Setup de Sedes y Mesas
- [x] **Catálogo**: Productos y Categorías
- [x] **Menús**: Gestión de Cartas Dinámicas
- [x] **Operación**: Pedidos y Cocina
- [x] **Finanzas**: Caja y Pagos
- [x] **BI**: Reportes Básicos
- [ ] **Avanzado**: WebSockets (Notificaciones tiempo real) - *En Progreso*
- [ ] **Frontend**: Cliente Web/Móvil - *Pendiente*

---

**Documento versión:** 2.0  
**Última actualización:** Enero 2026  
**Autor:** Equipo QuantifyGourmet

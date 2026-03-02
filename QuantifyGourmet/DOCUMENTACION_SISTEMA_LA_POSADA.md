# DOCUMENTACIÓN MAESTRA - SISTEMA LA POSADA
## QuantifyGourmet POS v2.0

> **ADVERTENCIA**: Este documento contiene información factual extraída directamente del código fuente. 
> Última actualización: 2026-02-17
> Propósito: Base para crear documentos legales (ToS, SLA, Privacidad) y manuales operativos.

---

## 1. IDENTIDAD DEL SOFTWARE

| Campo | Valor |
|-------|-------|
| **Nombre Comercial** | La Posada - Sistema de Gestión Multi-Sede v2.0 |
| **Nombre Técnico** | my-v0-project |
| **Versión** | 0.1.0 |
| **Tipo** | Aplicación Web POS (Punto de Venta) |
| **Stack** | Next.js 15.2.4 + React 18 + TypeScript 5 + Tailwind CSS 4.1.9 |
| **Estado de datos** | Conectado a backend real (API REST) |

### 1.1 URLs y Acceso
- **URL de Producción Backend**: `https://apigourmet.enricer.me/api/v1`
- **URL de Desarrollo Backend**: `http://localhost:8080/api/v1`
- **Variable de entorno**: `NEXT_PUBLIC_API_URL`
- **Persistencia local**: localStorage (solo datos de sesión de usuario)

---

## 2. ROLES DEL SISTEMA (AUTENTICACIÓN)

### 2.1 Roles del Backend (API)
| Rol | Descripción |
|-----|-------------|
| `ADMIN_SISTEMA` | Acceso total. Puede crear/gestionar sedes y usuarios de cualquier nivel. Ver caja de cualquier sede. |
| `ADMIN_SEDE` | Administrador limitado a su sede asignada. Gestiona personal y configuración local. |
| `CAJA` / `CAJERO` | Encargado de gestión de pagos, apertura y cierre de caja. |
| `MOZO` | Responsable de toma de pedidos y atención en mesas. |
| `COCINERO` / `COCINA` | Encargado de preparación de platos y gestión de comandas. |
| `DELIVERY_COORD` | Coordinador de pedidos externos y repartidores. |

### 2.2 Roles del Frontend (Mapeo interno)
| Rol Interno | Roles Backend mapeados |
|-------------|------------------------|
| `admin` | ADMIN_SISTEMA, ADMIN_SEDE, ADMINISTRADOR |
| `waiter` | MOZO |
| `cashier` | CAJERO, CAJA |
| `kitchen` | COCINERO, COCINA |

### 2.3 Rutas por Rol
| Ruta | Roles Permitidos |
|------|------------------|
| `/` (Login) | Público |
| `/dashboard` | admin |
| `/tables` | admin, waiter |
| `/kitchen` | kitchen |
| `/cashier` | admin, cashier, waiter |
| `/cashier/history` | admin |
| `/admin/dishes` | admin |
| `/admin/menus` | admin |
| `/admin/waiter-sales` | admin |
| `/admin` | admin |
| `/reports` | admin |
| `/history` | admin, cashier |

---

## 3. ESTRUCTURA DE DATOS (BASE DE DATOS)

### 3.1 Sedes (Unidades de Negocio)
```
- id: UUID
- nombre: varchar(50) - Ej: "Pollería Principal", "Restaurante Sala"
- tipo: Enum (POLLERIA | RESTAURANTE | BAR | DELIVERY_HUB)
- direccion: varchar(255) - Dirección física
- telefono: varchar(20)
- config_impresoras: JSON - Configuración de impresoras (cocina/bar/caja)
- activo: boolean
- created_at, updated_at: timestamp
```

### 3.2 Usuarios (Personal)
```
- id: UUID
- dni: varchar(8) - Único, 8 dígitos exactos
- username: varchar(50) - Único
- password_hash: varchar(255) - Almacenado hasheado
- nombre_completo: varchar(100)
- rol: Enum (ADMIN_SISTEMA | ADMIN_SEDE | CAJA | MOZO | COCINERO | DELIVERY_COORD)
- sede_id: UUID (FK) - null para ADMIN_SISTEMA
- permisos_extra: JSON - Lista de strings (ej: ANULAR_PEDIDOS)
- ultimo_acceso: timestamp
- activo: boolean
```

### 3.3 Productos (Catálogo)
```
- id: UUID
- nombre: varchar(100) - Único
- descripcion: text
- codigo: varchar(20) - Único, código corto para botones
- sede_cocina_id: UUID (FK) - Sede que prepara (null = sede local)
- categoria: Enum (SEGUNDOS | SOPAS | LICORES | REFRESCOS | COMBOS | POLLOS | PARRILLAS | CHAUFAS | GASEOSAS | MATES)
- tipo: Enum (ELABORADO | BEBIDA | COMBO)
- precio_venta: numeric(10,2)
- imagen_url: varchar(500)
- activo: boolean
```

**Categorías mapeadas en Frontend:**
- POLLOS → 'Pollos a la brasa'
- PARRILLAS → 'Parrillas'
- CHAUFAS → 'Chaufas'
- SEGUNDOS → 'Segundos'
- SOPAS → 'Sopas'
- LICORES → 'Licores'
- GASEOSAS → 'Gaseosas'
- REFRESCOS → 'Bebidas'
- COMBOS → 'Combos'
- MATES → 'Bebidas'

### 3.4 Mesas
```
- id: UUID
- sede_id: UUID (FK)
- numero: varchar(10) - Ej: "M1", "VIP-1"
- capacidad: int (default 4)
- ubicacion: varchar(50)
- estado: Enum (LIBRE | OCUPADA | RESERVADA | INACTIVA)
- pedido_actual_id: UUID (FK) - Pedido activo 1:1
- qr_code: varchar(255)
- x, y: Posición en el plano (frontend)
- seats: int - Número de sillas visuales
```

### 3.5 Pedidos (Órdenes)
```
- id: UUID
- codigo: varchar(20) - Único, Ej: "P-001", "D-A3F2"
- tipo: Enum (MESA | LLEVAR | DELIVERY)
- sede_origen_id: UUID (FK) - Dónde se tomó
- sede_cocina_id: UUID (FK) - Puede diferir (null = local)
- estado: Enum (PENDIENTE | ENTREGADO | PAGADO | ANULADO)
- mesa_id: UUID (FK) - null para llevar/delivery
- mozo_id: UUID (FK) - Mesero que atendió
- cliente_nombre: varchar(100) - Para llevar/delivery
- cliente_telefono: varchar(20)
- cliente_direccion: text
- subtotal, descuento, impuestos, total: numeric(10,2)
- notas: text
- hora_creacion, hora_envio_cocina, hora_listo, hora_entrega, hora_cierre: timestamp
- anulado_por: UUID (FK)
- anulado_en: timestamp
- motivo_anulacion: text
```

### 3.6 Detalle de Pedido (Items)
```
- id: UUID
- pedido_id: UUID (FK)
- producto_id: UUID (FK)
- producto_nombre: varchar(100) - SNAPSHOT del nombre
- producto_precio: numeric(10,2) - SNAPSHOT del precio
- cantidad: int
- subtotal: numeric(10,2)
- notas: text - Ej: "pollo sin sal"
- estado_cocina: Enum (PENDIENTE | LISTO | ENTREGADO)
- tipo: Enum (MESA | LLEVAR | DELIVERY)
- sede_cocina_id: UUID (FK)
- hora_envio_cocina, hora_listo, hora_entrega: timestamp
- impreso_cocina: boolean
- hora_impresion: timestamp
- anulado: boolean
- anulado_por: UUID (FK)
- anulado_en: timestamp
- motivo_anulacion: text
```

### 3.7 Sesiones de Caja
```
- id: UUID
- sede_id: UUID (FK)
- usuario_id: UUID (FK) - Cajero
- monto_apertura: numeric(10,2)
- monto_cierre: numeric(10,2)
- monto_sistema: numeric(10,2)
- diferencia: numeric(10,2)
- fecha_apertura, fecha_cierre: timestamp
- estado: Enum (ABIERTA | CERRADA | ARQUEADA)
- arqueo_efectivo: JSON - Detalle billetes/monedas
- arqueo_notas: text
- modo: Enum (LIBRE | RESERVADO) - Modo de operación
```

### 3.8 Pagos
```
- id: UUID
- pedido_id: UUID (FK)
- caja_sesion_id: UUID (FK)
- monto: numeric(10,2)
- propina: numeric(10,2)
- metodo_pago: Enum (EFECTIVO | YAPE | PLIN | PAGO_CONTRA_ENTREGA | TARJETA_CREDITO | TARJETA_DEBITO | TRANSFERENCIA)
- referencia: varchar(50) - Número de referencia/transacción
- estado: Enum (PENDIENTE | COMPLETADO | RECHAZADO | DEVUELTO)
- monto_recibido: numeric(10,2)
- vuelto: numeric(10,2)
- registrado_por: UUID (FK)
- fecha_pago: timestamp
```

### 3.9 Movimientos de Caja
```
- id: UUID
- caja_sesion_id: UUID (FK)
- tipo: Enum (ENTRADA | SALIDA)
- concepto: varchar(100)
- monto: numeric(10,2)
- categoria: Enum (RETIRO_PROVEEDOR | GASTO_OPERATIVO | COMPRA_URGENTE | DEPOSITO_BANCO | AJUSTE | OTRO)
- realizado_por: UUID (FK)
- autorizado_por: UUID (FK) - null si no requiere autorización
- notas: text
```

### 3.10 Auditoría
```
- id: UUID
- tabla: varchar(50) - Ej: pedidos, productos
- registro_id: UUID - ID del registro afectado
- accion: Enum (INSERT | UPDATE | DELETE)
- datos_anteriores: JSON
- datos_nuevos: JSON
- usuario_id: UUID (FK)
- ip_address: inet/varchar
- user_agent: text
- created_at: timestamp
```

### 3.11 Histórico de Precios
```
- id: UUID
- producto_id: UUID (FK)
- precio: numeric(10,2)
- fecha_inicio: date
- fecha_fin: date (null = vigente)
- motivo_cambio: varchar(255)
- usuario_id: UUID (FK) - Quién cambió
```

### 3.12 Menús (Configuración temporal)
```
- id: UUID
- sede_id: UUID (FK)
- plantilla_id: UUID (FK) - Opcional
- nombre: varchar(100)
- fecha_inicio: date
- fecha_fin: date
- hora_inicio: time
- hora_fin: time
- tipo: Enum (DIARIO | ESPECIAL)
- estado: Enum (BORRADOR | ACTIVO | FINALIZADO)
- es_default: boolean
- creado_por: UUID (FK)
```

---

## 4. FLUJOS DE TRABAJO

### 4.1 Flujo de Autenticación
1. Usuario ingresa DNI (8 dígitos) y contraseña en `/`
2. POST a `/auth/login`
3. Backend devuelve: token, refreshToken, userId, rol, sedeNombre, etc.
4. Frontend mapea roles y determina sede (polleria/restaurante)
5. Almacena en localStorage: auth_token, refresh_token
6. Almacena en cookies: auth_token, refresh_token (para middleware)
7. Redirección según rol:
   - kitchen → `/kitchen`
   - cashier → `/cashier`
   - admin → `/dashboard`
   - waiter → `/tables`

### 4.2 Flujo de Mesero (Toma de Pedidos)
1. Accede a `/tables` (Mapa de Mesas)
2. Selecciona sede (tabs superiores)
3. Visualiza plano interactivo con mesas:
   - Verde = Libre
   - Rojo = Ocupada
   - Amarillo = Reservada
   - Gris = Inactiva
4. Atajos de teclado: Teclas 1-9 seleccionan mesas libres
5. Click en mesa → Popup de acciones:
   - Tomar pedido (si libre)
   - Ver pedido actual (si ocupada)
   - Reservar
   - Liberar
6. Al tomar pedido:
   - Se abre catálogo de productos del menú activo
   - Selecciona productos, cantidad, notas (ej: "sin sal")
   - Confirma → Envía a cocina automáticamente
   - Genera ticket/comanda en cocina

### 4.3 Flujo de Cocina
1. Accede a `/kitchen` (Pedidos en Cocina)
2. Visualiza comandas agrupadas por mesa:
   - Items pendientes
   - Items en preparación
   - Items listos
3. Por cada item puede marcar:
   - "En preparación" (cuando empieza)
   - "Listo" (cuando termina) → Notifica a mesero
   - "Entregado" (cuando el mesero lo recoge)
4. Sonido de notificación cuando llega nuevo pedido
5. Título de página cambia: "(N) Pedidos - Quantify Gourmet"

### 4.4 Flujo de Cajero

#### Apertura de Caja
1. Accede a `/cashier`
2. Si no hay caja abierta, muestra formulario de apertura:
   - Monto inicial (efectivo)
   - Modo: LIBRE o RESERVADO
     - LIBRE: Cualquier cajero puede operar
     - RESERVADO: Solo el cajero que abrió (o admin) puede operar
3. Admin puede abrir/ver caja de cualquier sede (selector de sede)

#### Operación de Caja (Tab "Operar")
1. Visualiza pedidos pendientes de pago:
   - Mesas ocupadas
   - Pedidos Llevar/Delivery pendientes
2. Selecciona pedido → Procesa pago:
   - Muestra total
   - Selecciona método de pago:
     - EFECTIVO (calcula vuelto automáticamente)
     - TARJETA_CREDITO
     - TARJETA_DEBITO
     - YAPE
     - PLIN
     - TRANSFERENCIA
     - PAGO_CONTRA_ENTREGA (solo delivery)
   - Ingresa monto recibido
   - Confirma → Marca pedido como PAGADO
3. Puede imprimir ticket de venta

#### Movimientos de Caja
- Puede registrar:
  - ENTRADA: Depósitos, ajustes positivos
  - SALIDA: Retiros a proveedor, gastos operativos, compras urgentes, depósito a banco, ajustes
- Requiere: concepto, monto, categoría, notas opcionales
- Algunos movimientos requieren autorización (autorizado_por)

#### Cierre de Caja (Tab "Resumen")
1. Muestra resumen:
   - Monto apertura
   - Total ventas
   - Total esperado (apertura + ventas)
   - Movimientos registrados
   - Ventas por hora
   - Resumen por método de pago
2. Cierra caja:
   - Ingresa monto real en caja
   - Sistema calcula diferencia (sobrante/faltante)
   - Notas de cierre
   - Confirma → Estado pasa a CERRADA

### 4.5 Flujo de Administrador

#### Gestión de Sedes (`/admin`)
- Crear/editar/eliminar sedes
- Tipos: POLLERIA, RESTAURANTE, BAR, DELIVERY_HUB
- Configurar dirección, teléfono, impresoras

#### Gestión de Personal (`/admin`)
- Crear usuarios: DNI, nombres, apellidos, rol, sede, contraseña
- Editar datos (contraseña opcional)
- Activar/desactivar usuarios
- Ver último acceso

#### Gestión de Platos (`/admin/dishes`)
- CRUD de productos
- Actualizar precios (genera histórico)
- Asignar sede de cocina
- Categorizar
- Subir imagen
- Activar/desactivar

#### Gestión de Menús (`/admin/menus`)
- Crear menús diarios o especiales
- Asignar productos disponibles por período
- Definir horarios de vigencia
- Plantillas reutilizables

#### Reportes (`/admin/waiter-sales`)
- Ventas por mesero
- Estadísticas de desempeño

---

## 5. DATOS DE CLIENTES (PRIVACIDAD)

### 5.1 Datos Recolectados de Clientes Finales
El sistema almacena información de clientes SOLO para pedidos LLEVAR y DELIVERY:

```
- cliente_nombre: varchar(100) - Opcional
- cliente_telefono: varchar(20) - Opcional
- cliente_direccion: text - Solo para DELIVERY
```

**IMPORTANTE**: Los pedidos en MESA no requieren datos de cliente.

### 5.2 Datos de Personal (Usuarios del Sistema)
```
- DNI (8 dígitos) - Identificación única
- Nombre completo
- Rol laboral
- Sede asignada
- Historial de accesos (ultimo_acceso)
- Permisos especiales
```

### 5.3 Métodos de Pago Soportados
- **EFECTIVO**: Sin datos sensibles
- **TARJETA_CREDITO/DEBITO**: Referencia de transacción (no almacena datos de tarjeta)
- **YAPE/PLIN**: Referencia de transacción
- **TRANSFERENCIA**: Referencia de transacción
- **PAGO_CONTRA_ENTREGA**: Solo para delivery

**NOTA**: El sistema NO almacena números de tarjeta, CVV, ni datos sensibles de pago. Solo referencias de transacciones proporcionadas por pasarelas externas.

### 5.4 Seguridad de Datos
- Autenticación JWT (token + refresh token)
- Tokens almacenados en localStorage y cookies seguras
- Middleware protege rutas privadas
- Todas las peticiones API incluyen Bearer Token
- Contraseñas hasheadas en backend
- Auditoría de cambios (tabla auditoria_cambios)

---

## 6. INFRAESTRUCTURA TÉCNICA

### 6.1 Stack Tecnológico
| Capa | Tecnología |
|------|------------|
| Frontend | Next.js 15.2.4, React 18, TypeScript 5 |
| Estilos | Tailwind CSS 4.1.9, PostCSS 8.5 |
| UI Components | shadcn/ui (Radix UI) |
| Estado | Zustand (persistencia localStorage) |
| Formularios | React Hook Form + Zod |
| Animaciones | Framer Motion |
| Iconos | Lucide React |
| Gráficos | Recharts |
| Fechas | date-fns |
| Notificaciones | react-hot-toast, sonner |
| Drag & Drop | @dnd-kit |
| Sonido | use-sound |
| Impresión | react-to-print |
| WebSockets | @stomp/stompjs, sockjs-client |

### 6.2 Almacenamiento Local
- **localStorage**:
  - `pos-storage`: Solo datos de currentUser (sesión)
  - `auth_token`: Token JWT
  - `refresh_token`: Refresh Token
- **Cookies**:
  - `auth_token`: Para middleware
  - `refresh_token`: Para renovación

### 6.3 Comunicación Backend
- Protocolo: HTTPS (producción), HTTP (desarrollo)
- Formato: JSON
- Autenticación: Bearer Token JWT
- Endpoints documentados en `/docs/*.md`:
  - api-auth.md
  - api-productos.md
  - api-sedes.md
  - api-usuarios.md

### 6.4 Compatibilidad
- Navegadores modernos (Chrome, Firefox, Safari, Edge)
- Responsive: Desktop, Tablet, Mobile
- Optimizaciones de performance disponibles (modo rendimiento)

---

## 7. FUNCIONALIDADES ESPECÍFICAS

### 7.1 Plano de Mesas (Floor Plan)
- Canvas interactivo con zoom (0.5x - 2x)
- Mesas arrastrables (drag & drop)
- Formas: REDONDA, CUADRADA, RECTANGULAR, BAR
- Sillas visuales generadas dinámicamente
- Estados visuales: libre, ocupada, reservada, inactiva
- Modo edición (solo admin):
  - Agregar/eliminar mesas
  - Mover mesas
  - Cambiar forma
  - Auto-corrección de números duplicados
- Mesas inactivas se ocultan pero persisten en BD
- Responsive con vista adaptada para tablets

### 7.2 Gestión de Pedidos
- **Tipos**: MESA, LLEVAR, DELIVERY
- **Estados**: PENDIENTE, ENTREGADO, PAGADO, ANULADO
- **Estados de cocina**: PENDIENTE, LISTO, ENTREGADO
- Notas por item (personalización)
- Anulación por item o total:
  - Requiere motivo
  - Registra usuario que anuló
  - Registra fecha/hora
- Improvisación: Permitir agregar items no en menú

### 7.3 Notificaciones
- Sistema de notificaciones toast (esquina superior derecha)
- Notificación sonora en cocina al recibir pedido
- Título de pestaña cambia con conteo de pedidos pendientes

### 7.4 Menús Multi-Sede
- Cada sede tiene su propio menú activo
- Menús diarios con horario de vigencia
- Menús especiales para eventos
- Plantillas reutilizables
- Productos pueden estar disponibles en una o ambas sedes

### 7.5 Caja Multi-Modo
- **Modo LIBRE**: Cualquier cajero puede operar la caja
- **Modo RESERVADO**: Solo el cajero propietario (o admin) puede operar
- Admin puede acceder a cajas de cualquier sede
- Historial de cierres accesible

---

## 8. LÍMITES Y RESTRICCIONES

### 8.1 Validaciones de Datos
- DNI: Exactamente 8 dígitos
- Contraseña: Mínimo 4 caracteres
- Precios: numeric(10,2) - Máximo 99,999,999.99
- Cantidades: Enteros positivos
- Nombres: Máximo 100 caracteres

### 8.2 Restricciones de Negocio
- Solo puede haber UNA caja abierta por sede a la vez
- No se puede eliminar físicamente: usuarios, sedes, productos (solo lógico)
- Pedido en mesa debe cerrarse (pagar) antes de liberar mesa
- Items anulados no se eliminan, se marcan como cancelados

### 8.3 Requisitos para Operar
- Caja debe estar abierta para registrar pedidos
- Usuario debe tener rol apropiado para cada acción
- Sede debe estar activa
- Producto debe estar activo para aparecer en menú

---

## 9. AUDITORÍA Y LOGS

### 9.1 Eventos Auditados (tabla auditoria_cambios)
- INSERT, UPDATE, DELETE en tablas críticas
- Datos anteriores y nuevos (JSON)
- Usuario que realizó la acción
- IP address
- User agent
- Timestamp

### 9.2 Logs del Sistema
- Login/logout (exitosos y fallidos)
- Cambios de precios (con motivo)
- Apertura/cierre de caja
- Anulaciones (con motivo)
- Movimientos de caja

---

## 10. PROPIEDAD DE DATOS

### 10.1 Datos del Cliente (Restaurante/Dueño)
- **Propietario**: El restaurante/dueño del negocio
- **Datos incluidos**:
  - Información de sedes
  - Catálogo de productos
  - Histórico de ventas
  - Datos de personal
  - Configuraciones
- **Exportación**: Disponible vía API o solicitud al proveedor

### 10.2 Datos de Clientes Finales (Consumidores)
- **Propietario**: El restaurante (responsable del tratamiento)
- **Datos incluidos**: Nombre, teléfono, dirección (solo delivery)
- **Retención**: Asociados a pedidos (no se eliminan para integridad fiscal)
- **Derechos**: Acceso, rectificación según ley local (LGPD/GDPR si aplica)

### 10.3 Datos de Acceso
- **Propietario**: El proveedor del software (para mantenimiento)
- **Uso**: Logs técnicos, debugging, mejoras
- **No compartidos** con terceros

---

## 11. RECUPERACIÓN Y EXPORTACIÓN DE DATOS

### 11.1 Exportación Disponible
| Entidad | Método | Formato |
|---------|--------|---------|
| Ventas | API / Reportes | JSON/PDF |
| Productos | API | JSON |
| Usuarios | API | JSON |
| Pedidos | API | JSON |
| Sesiones de Caja | API | JSON |

### 11.2 Proceso de Exportación
1. Acceder como ADMIN_SISTEMA o ADMIN_SEDE
2. Usar endpoints de API documentados
3. O solicitar al proveedor copia completa de BD

### 11.3 Cancelación de Suscripción
- Notificación requerida: 30 días de anticipación
- Datos entregados: Exportación completa en formato estándar (SQL o JSON)
- Plazo de eliminación: 90 días después de cancelación (respaldo legal)

---

## 12. SOPORTE Y CONTACTO

### 12.1 Canales de Soporte
*(NOTA: Completar con información real del proveedor)*

| Canal | Horario | Urgencia |
|-------|---------|----------|
| WhatsApp | Por definir | Alta (caída del sistema) |
| Email | Por definir | Media/Baja |
| Teléfono | Por definir | Alta |

### 12.2 Niveles de Urgencia
- **CRÍTICA**: Sistema caído en horario de operación → Respuesta < 1 hora
- **ALTA**: Funcionalidad core no disponible → Respuesta < 4 horas
- **MEDIA**: Bug no crítico → Respuesta < 24 horas
- **BAJA**: Mejora o consulta → Respuesta < 72 horas

### 12.3 Datos de Acceso de Emergencia
*(NOTA: Completar con información real)*
- URL de acceso: [Por definir]
- Credenciales admin de emergencia: [Por definir]
- Contacto proveedor: [Por definir]

---

## 13. REQUISITOS LEGALES

### 13.1 Cumplimientos Necesarios
- **LGPD (Brasil)**: Si opera en Brasil
- **GDPR (UE)**: Si atiende turistas europeos
- **Ley de Protección de Datos Personales (Perú)**: Si opera en Perú
- **Facturación electrónica**: Según requisitos locales

### 13.2 Medidas Implementadas
- Auditoría de acceso a datos
- Contraseñas hasheadas
- Tokens con expiración
- Logs de cambios
- Posibilidad de exportar datos personales

---

## 14. GLOSARIO

| Término | Definición |
|---------|------------|
| **Mesa** | Espacio físico del restaurante donde se atienden comensales |
| **Pedido** | Conjunto de items solicitados por un cliente |
| **Comanda/Ticket** | Orden enviada a cocina para preparación |
| **Caja** | Sesión de control de efectivo y pagos |
| **Sede** | Ubicación física del negocio (pollería/restaurante) |
| **Mozo** | Mesero/afanador que atiende mesas |
| **Adenda** | Agregar items a un pedido existente |
| **Anulación** | Cancelación de pedido o item (con registro) |
| **Arqueo** | Conteo físico de dinero en caja |
| **SNAPSHOT** | Copia de datos en momento de creación (para histórico) |

---

## 15. HISTÓRICO DE CAMBIOS DEL DOCUMENTO

| Fecha | Versión | Cambios |
|-------|---------|---------|
| 2026-02-17 | 1.0 | Creación inicial basada en análisis de código fuente |

---

*Documento generado automáticamente a partir del análisis del código fuente.*
*Para actualizaciones, modificar y regenerar desde la fuente.*

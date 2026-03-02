# 🧪 Test Data - QuantifyGourmet

Este directorio contiene archivos `.http` para cargar datos de prueba completos en el sistema.

## 📁 Estructura de Archivos

| Archivo | Descripción | Tiempo Est. |
|---------|-------------|-------------|
| `01-setup-inicial.http` | Admin, 2 sedes, 9 usuarios, 16 mesas | ~2 min |
| `02-productos.http` | ~90 productos (platos y bebidas) | ~3 min |
| `03-plantillas-menus.http` | 5 plantillas de menú reutilizables | ~1 min |
| `04-dia-1.http` | Día 1: Menús, cajas, 5 pedidos | ~1 min |
| `05-dia-2.http` | Día 2: Menús, cajas, 5 pedidos | ~1 min |
| `06-dia-3.http` | Día 3: Menús, cajas, 5 pedidos | ~1 min |
| `07-dia-4.http` | Día 4: Menús, cajas, 5 pedidos | ~1 min |
| `08-resumen-reportes.http` | Reportes y validación final | ~30 seg |
| `09-dia-5-hoy.http` | Día HOY - Datos variados (MESA/LLEVAR/DELIVERY, mesas dinámicas) | ~3 min |

## 🚀 Instrucciones de Uso

### Paso 1: Configurar el entorno

Asegúrate de que tu archivo `http-client.env.json` tenga configurado:

```json
{
  "dev": {
    "host": "http://localhost:8080",
    "username": "admin_sistema",
    "password": "123456"
  }
}
```

### Paso 2: Iniciar el backend

```bash
cd BackendQuantifyGourmet
npm run start:dev
```

### Paso 3: Ejecutar los archivos en orden

⚠️ **IMPORTANTE**: Debes ejecutar todos los archivos en la **misma sesión** de VS Code/IntelliJ porque los IDs se comparten entre archivos mediante variables globales.

⚠️ **IMPORTANTE 2**: Los pedidos deben crearse con usuarios MOZO, no con Admin. Por eso existe el archivo `00-login-mozos.http`.

#### Orden de ejecución:

```
00-login-mozos.http      → Opcional: Solo si vas a ejecutar archivos de días (04-07, 09)
01-setup-inicial.http    → Admin, sedes, usuarios, mesas
02-productos.http        → Productos
03-plantillas-menus.http → Plantillas de menú
04-dia-1.http            → Día 1 (requiere 00-login-mozos.http)
05-dia-2.http            → Día 2 (requiere 00-login-mozos.http)
06-dia-3.http            → Día 3 (requiere 00-login-mozos.http)
07-dia-4.http            → Día 4 (requiere 00-login-mozos.http)
08-resumen-reportes.http → Verificación
09-dia-5-hoy.http        → Día HOY - fecha actual (requiere 00-login-mozos.http)
```

#### Flujo recomendado:

1. **Ejecuta `01-setup-inicial.http` completo**
2. **Ejecuta `02-productos.http` completo**
3. **Ejecuta `03-plantillas-menus.http` completo**
4. **Ejecuta `00-login-mozos.http` completo** (obtiene tokens de mozos)
5. **Ejecuta `04-dia-1.http` completo**
6. Continúa con los demás días...

**No cierres VS Code/IntelliJ** entre archivos o las variables se perderán.

### Paso 4: Ejecutar en orden

**OBLIGATORIO** ejecutar en este orden:

```
01-setup-inicial.http → 02-productos.http → 03-plantillas-menus.http → 
04-dia-1.http → 05-dia-2.http → 06-dia-3.http → 07-dia-4.http → 
08-resumen-reportes.http
```

## 📊 Data Creada

### Sedes (2)
- **Pollería Principal** - Av. Principal 123
- **Restaurante Sala** - Av. Principal 125

### Usuarios (9)

| DNI | Nombre | Rol | Sede |
|-----|--------|-----|------|
| 12345678 | Admin Sistema | ADMIN | - |
| 11111111 | Juan Pérez | MOZO | Pollería |
| 22222222 | Pedro López | MOZO | Pollería |
| 33333333 | María Rodríguez | CAJA | Pollería |
| 44444444 | Carlos Mendoza | COCINERO | Pollería |
| 55555555 | Ana Castro | MOZO | Restaurante |
| 66666666 | Luis Hernández | MOZO | Restaurante |
| 77777777 | Carmen Vargas | CAJA | Restaurante |
| 88888888 | Roberto Silva | COCINERO | Restaurante |

**Contraseñas:**
- Admin: `123456` (del env.json)
- Mozos: `mozo123`
- Cajas: `caja123`
- Cocineros: `cocina123`

### Productos (90+)

**Pollería:**
- Pollos: 1/8, 1/4, 1/2, Entero
- Combos: Mostrito, Mostraso, Menú Chaufa
- Chaufas: Económico, Intermedio, Especial, Aeropuerto
- Parrillas: Normal y Junior
- Bebidas: Cervezas, Cocktails, Refrescos, Mates

**Restaurante:**
- Segundos: Lomo saltado, Ají de gallina, Seco, Pachamanca, etc.
- Pollos: 15+ preparaciones diferentes
- Chaufas y Tallarines
- Mariscos: Ceviche, Trucha, Pescado

### Pedidos (20 totales)

| Día | Fecha | Pollería | Restaurante | Total |
|-----|-------|----------|-------------|-------|
| 1 | 2026-01-27 | 3 pedidos | 2 pedidos | 5 |
| 2 | 2026-01-28 | 2 pedidos | 3 pedidos | 5 |
| 3 | 2026-01-29 | 3 pedidos | 2 pedidos | 5 |
| 4 | 2026-01-30 | 2 pedidos | 3 pedidos | 5 |

### Métodos de Pago Usados
- ✅ Efectivo (con vuelto)
- ✅ YAPE
- ✅ PLIN
- ✅ Tarjeta

## 🎯 Variables Guardadas

Cada archivo guarda variables en `client.global` que son usadas por los siguientes archivos:

```
sede_polleria_id, sede_restaurante_id
mozo_polleria_1_id, mozo_polleria_2_id, etc.
caja_polleria_d1_id, caja_restaurante_d1_id, etc.
menu_polleria_d1_id, menu_restaurante_d1_id, etc.
pedido_pol_d1_1_id, etc.
```

## 🔄 Flujo de Datos por Día

```
Abrir Caja (ambas sedes)
    ↓
Crear Menú desde Plantilla
    ↓
Publicar Menú
    ↓
Crear Pedidos (5 totales)
    ↓
Enviar a Cocina
    ↓
Registrar Pagos
    ↓
Cerrar Caja
    ↓
Finalizar Menú
```

## 🧪 Casos de Prueba Incluidos

### Casos de Éxito
- ✅ Pedido simple con un producto
- ✅ Pedido familiar con múltiples items
- ✅ Pedido VIP con mesa grande
- ✅ Pago exacto en efectivo
- ✅ Pago con vuelto
- ✅ Pago con Yape/Plin (con referencia)
- ✅ Pago con tarjeta

### Casos de Negocio
- ✅ Apertura y cierre de caja con arqueo
- ✅ Movimientos de caja (salidas por compras)
- ✅ Cambio de estado de mesas
- ✅ Menús publicados y finalizados
- ✅ Pedidos enviados a cocina

## 📈 Reportes Disponibles

Ejecutar `08-resumen-reportes.http` para ver:

- Ventas por sede (4 días)
- Ventas globales
- Top productos más vendidos
- Historial de menús
- Estado de todas las cajas
- Pedidos activos/pendientes

## 💡 Tips

### Si necesitas reiniciar todo:
1. Limpia la base de datos
2. Ejecuta nuevamente desde `01-setup-inicial.http`

### Si un request falla:
1. Verifica que el backend esté corriendo
2. Revisa que las variables globales estén seteadas
3. Asegúrate de ejecutar en el orden correcto

### Para agregar más días:
1. Copia `07-dia-4.http` como `09-dia-5.http`
2. Cambia las fechas y nombres de variables
3. Varía las combinaciones de productos

## 🐛 Troubleshooting

| Problema | Solución |
|----------|----------|
| "Variable no definida" | Ejecuta los archivos previos para setear variables |
| "401 Unauthorized" | El token expiró, ejecuta login nuevamente |
| "Sede no encontrada" | Ejecuta `01-setup-inicial.http` primero |
| "Producto no existe" | Ejecuta `02-productos.http` primero |
| "Plantilla no existe" | Ejecuta `03-plantillas-menus.http` primero |
| **400 Bad Request - "El cuerpo de la solicitud es invalido"** | Este error ocurre si las variables de IDs de productos no están definidas. Asegúrate de ejecutar **02-productos.http** completamente antes de 03, y hacerlo todo en la misma sesión de VS Code/IntelliJ. |

### Si las variables se pierden (cerraste el IDE)

Si cierras VS Code/IntelliJ entre archivos, las variables globales se pierden. Tienes dos opciones:

1. **Re-ejecutar todo desde el inicio** (recomendado)
2. **O ejecutar solo el archivo anterior** para recuperar las variables necesarias

Por ejemplo, si estás en 03-plantillas-menus.http y da error, ejecuta primero 02-productos.http completo.

### 🎯 Día 5 - "HOY" (Fecha Actual) - DATOS VARIADOS

El archivo `09-dia-5-hoy.http` es especial porque usa la **fecha actual del sistema** (`2026-02-02`). Incluye datos **muy variados** para simular una operación real completa.

#### Características del Día 5:

| Característica | Valor |
|----------------|-------|
| **Fecha** | 2026-02-02 (Hoy) |
| **Pedidos Pollería** | 5 pedidos (mixtos) |
| **Pedidos Restaurante** | 5 pedidos (mixtos) |
| **Ventas totales** | ~S/ 1,152.00 |
| **Tipos de pedido** | MESA, LLEVAR, DELIVERY, MIXTO |
| **Estados de mesas** | LIBRE, OCUPADA, RESERVADA |
| **Horarios** | Simulados durante todo el día |

#### Tipos de Pedidos Incluidos:

| Tipo | Descripción | Ejemplo |
|------|-------------|---------|
| **MESA** | Clientes comen en el local | Familia en mesa P-03 |
| **LLEVAR** | Para llevar (recogen) | Cena familiar para casa |
| **DELIVERY** | Delivery a domicilio | Pedido a casa con delivery |
| **MIXTO** | Mesa + items para llevar | Comen + llevan ceviche de postre |

#### Estados de Mesas:

- **RESERVADA**: Mesas P-01 y R-05 (reservadas para eventos)
- **OCUPADA**: Mesas que se ocupan durante pedidos MESA
- **LIBRE**: Mesas liberadas después del pago
- **Rotación**: LIBRE → OCUPADA → LIBRE durante el día

#### Uso rápido (solo el día de hoy):

Si ya tienes todo el setup anterior (sedes, usuarios, productos, plantillas) y solo quieres datos de hoy:

```
00-login-mozos.http → 09-dia-5-hoy.http
```

Esto creará un día completo de operación con la fecha actual, ideal para:
- **Dashboard principal**: Ver pedidos MESA/LLEVAR/DELIVERY en tiempo real
- **Mapa de mesas**: Ver estados LIBRE/OCUPADA/RESERVADA dinámicos
- **Reportes**: Filtrar por tipo de pedido y hora del día
- **Menú del día**: Validar funcionamiento con datos actuales
- **Cierre de caja**: Testear arqueo con múltiples métodos de pago
- **Panel de cocina**: Ver items pendientes de diferentes tipos

## 📞 Variables Importantes entre Archivos

Los archivos comparten estas variables:

```javascript
// De 01-setup-inicial.http:
- auth_token           // Token de autenticación
- sede_polleria_id     // ID sede pollería
- sede_restaurante_id  // ID sede restaurante
- mesa_pol_01_id ... mesa_pol_08_id    // IDs mesas pollería
- mesa_rest_01_id ... mesa_rest_08_id  // IDs mesas restaurante
- mozo_polleria_1_id, mozo_polleria_2_id
- mozo_restaurante_1_id, mozo_restaurante_2_id
- caja_polleria_id, caja_restaurante_id

// De 03-plantillas-menus.http:
- plantilla_rest_ejecutivo_id
- plantilla_rest_carta_id
- plantilla_rest_mariscos_id
- plantilla_pol_clasica_id
- plantilla_pol_parrilla_id

// De cada día (04-07):
- caja_polleria_dX_id, caja_restaurante_dX_id
- menu_polleria_dX_id, menu_restaurante_dX_id
```

---

**¡Listo!** Ahora tienes data completa para probar tu frontend 🎉

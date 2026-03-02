# Update Logo - Microservicio de impresion (solo cambios necesarios)

Este backend ahora envia un campo nuevo `logoKey` en eventos de caja **solo para `TICKET_VENTA`**.

Adicional:
- En comanda de cocina, backend envia en `lineas` el `TIPO PEDIDO` y por item el formato `[TIPO_PRODUCTO][TIPO_CONSUMO]`.
- Si el pedido tiene nota general (`pedido.notas`), se imprime como `NOTA PEDIDO: ...` en comanda cocina.
- En todos los tickets (`comanda`, `precuenta`, `ticket venta`) ahora se envia `FECHA` con formato `dd/MM/yyyy HH:mm` (sin microsegundos).
- En `precuenta` y `ticket venta` ya **no** se incluyen notas de items.

## 1) Cambios que ya hizo backend

Evento `ImpresionCajaEvent` incluye campo opcional:

```json
{
  "jobId": "uuid",
  "tipoDocumento": "TICKET_VENTA",
  "pedidoId": "uuid",
  "sedeOrigenId": "uuid",
  "lineas": ["..."],
  "logoKey": "POLLERIA"
}
```

`logoKey` posible:
- `POLLERIA`
- `RESTAURANTE`
- `null` (sin logo)

Regla backend:
- `TICKET_VENTA`: envia `logoKey` segun sede (`POLLERIA`/`RESTAURANTE`), `BAR` y `DELIVERY_HUB` van con `null`.
- `PRECUENTA`: envia `logoKey = null`.

## 2) Cambio minimo en microservicio

### A. Extender modelo del payload de caja

- Agregar campo opcional `logoKey`.
- No romper compatibilidad: si no llega o llega `null`, continuar flujo actual.

Ejemplo (Python/Pydantic):

```python
from typing import Optional, Literal
from pydantic import BaseModel

class CajaPrintEvent(BaseModel):
    jobId: str
    tipoDocumento: Literal["PRECUENTA", "TICKET_VENTA"]
    pedidoId: str
    sedeOrigenId: str
    lineas: list[str]
    logoKey: Optional[Literal["POLLERIA", "RESTAURANTE"]] = None
```

### B. Imprimir logo solo en ticket final

Antes de imprimir `lineas`, ejecutar:

- Si `tipoDocumento != "TICKET_VENTA"` -> no imprimir logo.
- Si `logoKey is None` -> no imprimir logo.
- Si `logoKey` tiene valor -> cargar SVG y rasterizar a ESC/POS.

Mapa de archivos recomendado:

- `POLLERIA` -> `assets/polleria.svg`
- `RESTAURANTE` -> `assets/restaurante.svg`

### C. No tocar flujo actual de texto

- El microservicio no necesita cambios para notas/fecha/tipo de cocina: todo eso ya viene en `lineas` desde backend.
- Mantener impresión de `lineas` tal como llega.

### D. Fallback obligatorio

- Si falla conversion o envio del logo: log warning y continuar con texto.
- No cambiar ACK ni logica de reintentos que ya funciona.

## 3) Dependencias adicionales (si no las tienen)

- `cairosvg`
- `Pillow`

Instalacion tipica:

```bash
pip install cairosvg Pillow
```

## 4) Parametros de render sugeridos

- Impresora 80mm: ancho 576 px
- Impresora 58mm: ancho 384 px
- Convertir a monocromo (1-bit)
- Centrar imagen

## 5) Lista corta de verificacion

1. Copiar `polleria.svg` y `restaurante.svg` a `assets/` del microservicio.
2. Deploy del cambio de parser (`logoKey` opcional).
3. Deploy de impresion de logo solo para `TICKET_VENTA`.
4. Probar:
   - Ticket venta en sede POLLERIA -> imprime logo.
   - Ticket venta en sede RESTAURANTE -> imprime logo.
   - Precuenta -> no imprime logo y no imprime notas.
   - Ticket venta -> no imprime notas.
   - Comanda cocina -> imprime `TIPO PEDIDO`, `[TIPO_PRODUCTO][TIPO_CONSUMO]`, `NOTA PEDIDO` (si existe) y `FECHA` sin microsegundos.
   - Ticket de sede BAR/DELIVERY_HUB -> no imprime logo.

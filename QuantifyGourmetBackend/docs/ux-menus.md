# Guía de Implementación: Menús y Plantillas 🍽️

Esta guía describe los flujos de trabajo recomendados para integrar el backend de menús en el Frontend, optimizando la experiencia del usuario (UX) en la operación diaria del restaurante.

---

## Conceptos Clave
*   **Plantilla (Template):** Es un "molde" reutilizable (ej: "Menú Ejecutivo Martes"). No tiene fecha de caducidad y sirve para crear menús reales rápidamente.
*   **Menú:** Es la instancia real que se vende en una sede específica en una fecha determinada. Tiene estados (`BORRADOR`, `ACTIVO`, `FINALIZADO`).

---

## Flujo 1: Creación de la "Biblioteca de Menús" (Admins) 📋
Este flujo ocurre generalmente en la oficina o antes de abrir el local. El objetivo es preparar las plantillas para la semana.

1.  **Crear la Plantilla:**
    - `POST /api/v1/menu-plantillas`
    - *Body:* `{ "nombre": "Menú Ejecutivo - Invierno", "descripcion": "Platos calientes para temporada" }`
2.  **Poblar la Plantilla:**
    - `POST /api/v1/menu-plantillas/{id}/items`
    - *UX Tip:* Mostrar un buscador de productos global y permitir al admin agregarlos a la plantilla con un solo click.
3.  **Visualización:** El admin puede ver sus plantillas guardadas en `GET /api/v1/menu-plantillas`.

---

## Flujo 2: El Lanzamiento Diario (Admins de Sede) 🚀
Este es el flujo crítico que se realiza todas las mañanas antes de empezar el servicio.

1.  **Selección:** El admin elige una **Sede** y una **Plantilla** de su biblioteca.
2.  **Instanciación:**
    - `POST /api/v1/menus/desde-plantilla`
    - *Parámetro clave:* `publicarInmediatamente: false`.
    - **Resultado:** Se crea un menú en estado `BORRADOR`.

---

## Flujo 2.1: El Reciclaje Inteligente (Clonación) ♻️
Ideal para días donde el menú es casi idéntico al anterior.

1.  **Historial:** El admin busca el menú de ayer usando `GET /api/v1/menus/sede/{sedeId}/historial`.
2.  **Clonación:**
    - `POST /api/v1/menus/{id}/clonar`
    - *Parámetro opcional:* `nuevaFecha` (si no se envía, usa la fecha de hoy).
    - **Resultado:** Se crea un nuevo menú idéntico al base en estado `BORRADOR`.
3.  **Ajuste Veloz:** El admin solo cambia el plato que no habrá hoy y listo.
4.  **Publicación:** Igual que en el Flujo 2.

---


## Flujo 3: El Día a Día del Mozo 👨‍🍳
1.  **Consulta:** Al entrar a una mesa, el front llama a:
    - `GET /api/v1/menus/sede/{sedeId}/activo`
2.  **Display:** El front pinta los productos organizados por secciones (Entradas, Segundos, Bebidas).
3.  **Stock Rápido:** Si un plato se acaba a mitad del servicio, el Admin puede usar:
    - `POST /api/v1/menus/{id}/items` (para actualizar la disponibilidad `disponible: false`).

---

## Ciclo de Vida del Menú (Máquina de Estados)
El front debe manejar la visibilidad de controles según el estado:

| Estado | Significado | UX Recomendada |
| :--- | :--- | :--- |
| **`BORRADOR`** | Se está preparando. | Mostrar botón "Publicar" y permitir edición total. |
| **`ACTIVO`** | Es el menú que ven los mozos. | Mostrar indicador "EN VIVO". Bloquear cambios drásticos, permitir solo "Agotar Plato". |
| **`FINALIZADO`** | El servicio terminó. | Solo lectura. Sirve para reportes e historial. |

---

## Flujo 4: Programación Anticipada (Planner) 📅
El sistema permite al administrador planificar la carta de toda la semana en un solo día.

1.  **Creación:** El admin crea menús asignando fechas futuras (ej: mañana o pasado mañana).
2.  **Publicación en cola:** El admin puede darle a **Publicar** inmediatamente.
3.  **Activación Automática:** Gracias al filtrado por fecha del backend, el mozo solo verá el menú correspondiente cuando el reloj marque la fecha de inicio programada.
    - *Endpoint del mozo:* `GET /api/v1/menus/sede/{sedeId}/activo` (Filtra automáticamente por la fecha actual del servidor).

---
1.  **Cero Fricción:** Al crear desde plantilla, ofrece la opción "Publicar ahora" para saltarse el estado borrador si el admin tiene prisa.
2.  **Feedback Visual:** Si un mozo intenta ver el menú y no hay uno `ACTIVO`, mostrar un mensaje amigable: *"Parece que aún no se ha publicado el menú de hoy en esta sede"*.
3.  **Buscador Inteligente:** En la creación de plantillas, filtra los productos por la categoría seleccionada para que el admin no busque entre 500 items.

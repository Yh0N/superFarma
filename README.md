# SuperFarma

Sistema de gestión para farmacia / droguería: punto de venta, inventario, vencimientos, contabilidad y una **vista 3D del local** para saber exactamente dónde está cada producto.

> **Proyecto real, pero personal.**
> SuperFarma no es un producto comercial ni un ejercicio de demostración: nació para **ayudar a un familiar mío que tiene una farmacia**. Por eso una de sus partes más trabajadas es la **modelación 3D**: los estantes, vitrinas, mostrador y bodega se modelaron a partir de las fotos reales del local (carpeta [`img/`](img/)) para que el inventario refleje dónde está guardado cada medicamento. Cuando alguien busca un producto, la vista 3D muestra el mueble y el espacio exactos donde se encuentra.

---

## Índice

- [Módulos y funcionalidades](#módulos-y-funcionalidades)
- [Tecnologías](#tecnologías)
- [Estructura del repositorio](#estructura-del-repositorio)
- [Puesta en marcha](#puesta-en-marcha)
- [API REST](#api-rest)
- [Vista 3D](#vista-3d)
- [Base de datos](#base-de-datos)
- [Diseño y paleta](#diseño-y-paleta)
- [Estado del proyecto y limitaciones](#estado-del-proyecto-y-limitaciones)
- [Ideas a futuro](#ideas-a-futuro)
- [Créditos](#créditos)

---

## Módulos y funcionalidades

### Punto de Venta
- Búsqueda instantánea de productos por nombre, código de barras o categoría, con sugerencias y coincidencia exacta de código.
- Navegación rápida por categorías y grilla de productos disponibles con precio y stock.
- Carrito de venta con cantidades, control de stock máximo, subtotales y total.
- Registro de la venta: descuenta inventario y genera el movimiento correspondiente.
- Escáner de códigos con la cámara del dispositivo (usa la API `BarcodeDetector`) y entrada manual del código como alternativa.
- En cada producto, botón **Buscar** que abre la **vista 3D** del estante/cajón donde está guardado.
- En móvil el carrito se convierte en una hoja inferior con su barra resumen.

### Dashboard
- Tarjetas con total de productos, stock bajo, sin stock, vencidos / próximos a vencer, unidades totales y valor del inventario.
- Gráficos de productos por categoría, estado del inventario, salud del inventario, valor en stock por categoría y top 10 de productos por valor.
- Historial de entradas y salidas en el tiempo.

### Inventario
- Alta, edición y eliminación de productos: código, nombre, categoría, laboratorio, precio de costo, precio de venta, stock, stock mínimo, proveedor y ubicación (mueble + sección).
- Ajustes de stock con motivo (compra, ajuste, merma, etc.).
- Gestión de **lotes** y fechas de vencimiento por producto.
- Badges de estado (disponible, stock bajo, agotado, vencido) y búsqueda / filtros.

### Vencimientos
- Listado de productos y lotes próximos a vencer o ya vencidos, ordenado por fecha.

### Reabastecimiento
- Sugerencias de compra según stock mínimo y movimiento reciente.

### Movimientos
- Historial de entradas, salidas, ventas y ajustes con producto, cantidad, motivo y fecha.
- Resumen para el dashboard.

### Contabilidad
- Valor del inventario a costo y a precio de venta, ganancia potencial y margen promedio.
- Márgenes por categoría y por producto, ranking de rentabilidad y pérdidas.

### Estantes y Vitrinas
- Administración de los muebles del local: estantes, estantes abiertos, vitrinas y bodega.
- Secciones / espacios por mueble y asignación de productos a cada ubicación.
- La misma estructura alimenta la vista 3D.

### Proveedores
- Alta, edición, eliminación y consulta de proveedores, con los productos asociados a cada uno.

### Importar / Exportar Excel
- Importación masiva de productos desde Excel con vista previa, validación y resumen de creados / actualizados / errores.
- Exportación de productos, lotes y movimientos.

### Vista 3D
- Interior de la farmacia renderizado con Three.js: estantes, vitrinas, mostrador, pasillo y bodega.
- Se abre como overlay desde la app (botón **Buscar** en la ubicación de un producto) o directamente en su propio servidor.
- Resalta el producto / espacio buscado y la vista de bodega muestra las cajas almacenadas.

### Sesión y seguridad
- Login con JWT, contraseñas cifradas con bcrypt y rutas protegidas por middleware.
- Usuario administrador inicial: `admin` / `admin123` (se crea solo en el primer arranque; **cambiar la contraseña**).

### Diseño
- Tema propio en marfil, negro piano y turquesa, responsive con prioridad móvil.
- Sidebar marfil con texto turquesa y elemento activo en negro.
- Iconos Material Symbols, notificaciones toast y modales accesibles.

---

## Tecnologías

| Capa | Tecnología |
|---|---|
| **Backend** | Node.js, Express 4, PostgreSQL (`pg`), JWT (`jsonwebtoken`), bcryptjs, dotenv, CORS |
| **Frontend** | React 18, Vite 5, Recharts, Lucide React, CSS propio |
| **Vista 3D** | Three.js, React Three Fiber (`@react-three/fiber`), `@react-three/drei` |
| **Base de datos** | PostgreSQL |

---

## Estructura del repositorio

```
superfarma/
├── backend/          API REST (Express + PostgreSQL)
│   ├── server.js     Arranque, creación automática de tablas y usuario admin
│   └── src/
│       ├── config/       Conexión a PostgreSQL
│       ├── controllers/  Lógica de productos, muebles, proveedores, movimientos, contabilidad...
│       ├── middleware/   Autenticación JWT
│       └── routes/       Rutas de la API
├── frontend/         Aplicación principal (React + Vite, puerto 5173)
│   └── src/
│       ├── pages/        Dashboard, Punto de Venta, Vencimientos, Contabilidad...
│       ├── components/   Productos, Muebles, Escáner, Importar/Exportar, Auth, Layout...
│       ├── hooks/        useProducts, useMuebles, useProveedores...
│       ├── contexts/     Autenticación
│       ├── utils/        Formato, búsqueda, etiquetas de muebles
│       ├── api/          Cliente HTTP
│       └── styles/       Tema global
├── superfarma-3d/    Escena 3D del local (React Three Fiber, puerto 5175)
│   └── src/
│       ├── components/   Estantes, vitrinas, mostrador, bodega, cajas, rótulos...
│       ├── config/       Colores, layout y unidades
│       └── lib/          Cálculo de espacios
└── img/              Fotos reales del local usadas como referencia para el modelado 3D
```

---

## Puesta en marcha

### Requisitos
- Node.js 18 o superior
- PostgreSQL 14 o superior
- Chrome o Edge actualizado (para el escáner con cámara)

### 1. Base de datos
Crear una base vacía:

```sql
CREATE DATABASE superfarma;
```

Las tablas se crean automáticamente al arrancar el backend.

### 2. Backend

```bash
cd backend
npm install
```

Crear `backend/.env`:

```env
PORT=3000

DB_HOST=localhost
DB_PORT=5432
DB_NAME=superfarma
DB_USER=postgres
DB_PASSWORD=tu_contraseña

JWT_SECRET=cambia_esto_por_un_secreto_largo
```

```bash
npm run dev     # con recarga automática (nodemon)
# o
npm start
```

El API queda en `http://localhost:3000`. En el primer arranque se crea el usuario `admin` / `admin123`.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Disponible en `http://localhost:5173`. Vite redirige `/api` a `http://localhost:3000`.

### 4. Vista 3D

```bash
cd superfarma-3d
npm install
npm run dev
```

Disponible en `http://localhost:5175`. La app la embebe con un iframe; si el backend/frontend corre en otra máquina o puerto, ajustar la URL en `frontend/src/App.jsx` (función `goToProduct`).

### Build de producción

```bash
npm run build     # en frontend/ y en superfarma-3d/
```

---

## API REST

Todas las rutas (excepto `/api/health` y `/api/auth`) requieren el header `Authorization: Bearer <token>`.

| Recurso | Endpoints |
|---|---|
| `GET /api/health` | Estado del servidor |
| `/api/auth` | `POST /login`, `POST /register`, `GET /me` |
| `/api/products` | `GET /`, `GET /stats`, `GET /codigo/:codigo`, `POST /`, `PUT /:id`, `DELETE /:id`, `POST /:id/stock`, `GET /:id/lotes`, `POST /:id/lotes`, `PUT /lotes/:loteId`, `DELETE /lotes/:loteId` |
| `/api/muebles` | `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id` |
| `/api/proveedores` | `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id` |
| `/api/movimientos` | `GET /`, `GET /resumen` |
| `/api/contabilidad` | `GET /` (resumen, por categoría, top productos, pérdidas) |

---

## Vista 3D

- Modela el local a partir de las fotos de `img/`: estantes, estantes abiertos, vitrinas, mostrador y bodega.
- Colores tomados del tema (marfil, negro piano y turquesa) e iluminación cálida.
- Parámetros de URL:
  - `?bodega=1` muestra la bodega.
  - `?unit=<nombre del mueble>&slot=<sección>` abre la escena con ese mueble y espacio resaltados.
- En el Punto de Venta, el enlace **Buscar** de cada producto abre la vista 3D correspondiente dentro de un overlay con botón **OK** para volver.
- Los muebles y secciones se administran desde **Estantes y Vitrinas** en la app.

---

## Base de datos

Tablas creadas automáticamente en `backend/server.js`:

| Tabla | Contenido |
|---|---|
| `users` | Usuarios, contraseña cifrada y rol |
| `products` | Productos: código, nombre, categoría, laboratorio, precios, stock, stock mínimo, ubicación y proveedor |
| `lotes` | Lotes por producto con fecha de vencimiento y cantidad |
| `proveedores` | Proveedores |
| `muebles` | Estantes, vitrinas, bodega y sus secciones |
| `stock_movements` | Movimientos de inventario (ventas, entradas, ajustes) |

---

## Diseño y paleta

| Color | HEX | Uso |
|---|---|---|
| **Marfil Antiguo** | `#EEE3CC` | Superficies principales, sidebar, fondo |
| **Negro Piano** | `#151515` | Textos, elementos activos, botones primarios |
| **Turquesa Surf** | `#00C2B5` | Acento: turquesa en iconos, focos, gráficos y resaltados |

Los colores se definen como variables en `frontend/src/styles/global.css` y en `superfarma-3d/src/config/colors.js`.

---

## Estado del proyecto y limitaciones

- Es una herramienta **personal** para un local y una base de datos; no es un ERP certificado ni está endurecida para producción.
- No incluye facturación electrónica (DIAN), impresión de recibos, multimoneda ni auditoría avanzada.
- Cada producto maneja **un** código de barras (campo `codigo`).
- La vista 3D es una referencia visual del mobiliario; no calcula rutas ni inventario automáticamente.
- No hay suite de tests automatizada.

---

## Ideas a futuro

- Catálogo de **múltiples códigos de barras por producto** (unidad, caja, código interno).
- Autocompletar datos de medicamentos con los datos abiertos de INVIMA (datos.gov.co).
- Lectura de GS1 DataMatrix para obtener lote y vencimiento al escanear.
- Validación de GTIN con GS1 Colombia.
- Facturación / recibos y respaldo automático de la base.

---

## Créditos

Proyecto personal hecho para uso real en una farmacia familiar. Construido con React, Vite, Three.js / React Three Fiber, Recharts, Express y PostgreSQL. Iconos: Material Symbols (Google). Las fotografías de `img/` son del local real y se usaron como referencia para el modelado 3D.

Si te sirve como referencia, úsalo con cariño. 💊

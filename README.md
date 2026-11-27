# Nickely POS — Inventario y Punto de Venta

Sistema web de inventario y punto de venta (POS) para la **Papelería Nickely**.
Funciona en una laptop con Windows, completamente en `localhost`, sin
depender de internet una vez instalado.

| Capa          | Tecnología                                   | Puerto |
|---------------|----------------------------------------------|--------|
| Frontend      | React 18 + Vite 5 + React Router             | `3000` |
| Backend (API) | Spring Boot 3.5 (Java 17+), Spring Data JPA  | `8080` |
| Base de datos | PostgreSQL 14 o superior                     | `5432` |

---

## Índice

1. [Arquitectura](#1-arquitectura)
2. [Estructura de carpetas](#2-estructura-de-carpetas)
3. [Modelo de datos](#3-modelo-de-datos)
4. [Módulos del sistema](#4-módulos-del-sistema)
5. [API REST](#5-api-rest)
6. [Instalación en Windows](#6-instalación-en-windows)
7. [Configurar la base de datos](#7-configurar-la-base-de-datos)
8. [Primer arranque](#8-primer-arranque)
9. [Auto-arranque al encender Windows](#9-auto-arranque-al-encender-windows)
10. [Configuración](#10-configuración)
11. [Impresión de tickets](#11-impresión-de-tickets)
12. [Desarrollo](#12-desarrollo)
13. [Respaldos](#13-respaldos)
14. [Solución de problemas](#14-solución-de-problemas)
15. [Seguridad y limitaciones](#15-seguridad-y-limitaciones)

---

## 1. Arquitectura

Arquitectura cliente-servidor de tres capas. El navegador nunca habla con la
base de datos: todo pasa por la API REST, que aplica las reglas de negocio.

```
┌──────────────────────────────┐
│  Navegador (Chrome / Edge)   │
│  React SPA  ·  localhost:3000│
│  Inventario | POS | Ventas   │
└──────────────┬───────────────┘
               │ HTTP + JSON  (fetch)
               ▼
┌──────────────────────────────┐
│  Spring Boot · localhost:8080│
│  Controller → Service → Repo │
│  Validación · Transacciones  │
└──────────────┬───────────────┘
               │ JDBC (Hibernate / JPA)
               ▼
┌──────────────────────────────┐
│  PostgreSQL · localhost:5432 │
│  BD nickely_db               │
└──────────────────────────────┘
```

### Backend (Spring Boot)

Organizado **por módulo** (no por tipo de clase). Cada módulo sigue el patrón
`Controller → Service → Repository → Entity`:

- **Controller** (`@RestController`): recibe la petición HTTP, valida el cuerpo
  con Bean Validation (`@Valid`) y delega en el servicio.
- **Service** (`@Service`): reglas de negocio y límites de transacción
  (`@Transactional`).
- **Repository** (`JpaRepository`): acceso a datos con Spring Data JPA.
- **Entity** (`@Entity`): mapeo de tablas.

Piezas transversales:

- `common/GlobalExceptionHandler`: convierte excepciones en respuestas JSON
  uniformes `{ "mensaje": "...", "errores": { "campo": "detalle" } }`.
  - `NotFoundException` → **404**
  - `BusinessException` (p. ej. stock insuficiente) → **409**
  - Validación fallida → **400** con el detalle por campo
- `config/CorsConfig`: permite que el frontend (puerto 3000) llame a la API.
- `config/HealthController`: `GET /api/health`, usado por el script de
  arranque para saber cuándo el backend ya está listo.

El esquema de la base **lo crean los scripts SQL**; Hibernate está en modo
`ddl-auto=validate`, es decir, solo comprueba al arrancar que las tablas
coincidan con las entidades y nunca modifica la base de datos.

### Frontend (React)

Aplicación de una sola página (SPA) creada con Vite.

- `src/api.js`: único punto de contacto con la API; traduce errores HTTP a
  mensajes legibles.
- `src/pages/`: una pantalla por módulo (Punto de venta, Inventario, Ventas,
  Ticket).
- `src/components/`: formularios modales y el componente del ticket.
- `src/config.js`: datos del negocio, moneda y umbral de stock bajo.

En el uso diario el frontend se sirve **ya compilado** (`npm run preview`
sobre la carpeta `dist/`), lo que arranca en un par de segundos y consume
menos memoria que el servidor de desarrollo.

---

## 2. Estructura de carpetas

```
nickely-pos/
├── backend/                       Spring Boot (API REST)
│   ├── mvnw, mvnw.cmd, .mvn/      Maven Wrapper (no hace falta instalar Maven)
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/nickely/pos/
│       │   ├── NickelyPosApplication.java
│       │   ├── common/            Excepciones y manejador global de errores
│       │   ├── config/            CORS y health check
│       │   ├── producto/          Módulo Inventario
│       │   └── venta/             Módulo Punto de venta
│       ├── main/resources/application.properties
│       └── test/                  Pruebas unitarias
├── frontend/                      React (Vite)
│   ├── .env                       URL de la API
│   ├── package.json, vite.config.js, index.html
│   └── src/
│       ├── api.js, config.js, format.js, styles.css
│       ├── components/            Modal, ProductoForm, StockForm, TicketView
│       └── pages/                 PuntoVenta, Inventario, Ventas, Ticket
├── database/
│   ├── 01_create_db.sql           Usuario y base de datos
│   ├── 02_schema.sql              Tablas e índices
│   ├── 03_datos_ejemplo.sql       Productos de ejemplo (opcional)
│   └── setup-db.bat               Ejecuta los tres anteriores
├── scripts/
│   ├── run-backend.bat            Compila (si hace falta) y ejecuta el backend
│   ├── run-frontend.bat           Instala/compila (si hace falta) y sirve el frontend
│   └── recompilar.bat             Recompila todo tras un cambio
├── iniciar-nickely.bat            ▶ Inicia backend + frontend y abre el navegador
├── detener-nickely.bat            ■ Detiene ambos servidores
├── instalar-autoarranque.bat      Agrega el sistema al inicio de Windows
├── quitar-autoarranque.bat        Lo quita del inicio de Windows
└── logs/                          (se crea solo) backend.log, frontend.log
```

---

## 3. Modelo de datos

```
productos                         ventas
─────────────────────────         ──────────────────────────
id             BIGSERIAL PK       id           BIGSERIAL PK
codigo_barras  VARCHAR(50) UNIQUE fecha        TIMESTAMP
nombre         VARCHAR(150)       total        NUMERIC(12,2)
precio         NUMERIC(10,2) ≥0   metodo_pago  EFECTIVO|TARJETA|TRANSFERENCIA
stock          INTEGER ≥0         pago_con     NUMERIC(12,2)
categoria      VARCHAR(80)        cambio       NUMERIC(12,2)
        ▲                                 ▲
        │ ON DELETE SET NULL              │ ON DELETE CASCADE
        │                                 │
        └──────────── venta_detalle ──────┘
                      id               BIGSERIAL PK
                      venta_id         FK → ventas
                      producto_id      FK → productos (puede ser NULL)
                      codigo_barras    copia al momento de vender
                      nombre_producto  copia al momento de vender
                      precio_unitario  copia al momento de vender
                      cantidad         > 0
                      importe          precio_unitario × cantidad
```

Decisiones importantes:

- **`stock >= 0` está garantizado por la base** (`CHECK`), además de la
  validación en el servicio.
- **`venta_detalle` guarda una copia** del código, nombre y precio. Así un
  ticket antiguo se reimprime exactamente igual aunque el producto cambie de
  precio o se elimine del inventario.
- Los importes usan `NUMERIC` en la base y `BigDecimal` en Java: nunca hay
  errores de redondeo por punto flotante.
- El **folio** del ticket se deriva del id: venta 42 → `V-000042`.

---

## 4. Módulos del sistema

### 4.1 Inventario (`/inventario`)

CRUD completo de productos: **id, código de barras, nombre, precio, stock y
categoría**.

- **Listado** con búsqueda por nombre o código, filtro por categoría y casilla
  "Solo stock bajo".
- **Indicadores**: número de productos, valor total del inventario
  (precio × stock) y cuántos productos tienen stock bajo (≤ 5 por defecto).
- **Nuevo / Editar**: formulario con validación. El campo de código acepta
  un lector de códigos de barras (se ignora el Enter que envía el lector).
  La categoría sugiere las existentes pero permite escribir una nueva.
- **± Stock**: registra entrada de mercancía (número positivo) o merma/ajuste
  (número negativo). No permite dejar el stock en negativo.
- **Eliminar**: pide confirmación. Las ventas pasadas conservan sus datos.
- El código de barras es **único**; intentar repetirlo muestra un error claro.

### 4.2 Punto de venta (`/venta`, pantalla inicial)

1. **Agregar productos**: el cursor siempre está en el buscador.
   - Con **lector de código de barras**: escanear agrega el producto al
     carrito (el lector "escribe" el código y envía Enter).
   - **Por nombre**: al escribir aparecen sugerencias; clic para agregar.
   - Escanear el mismo producto otra vez aumenta su cantidad.
2. **Carrito**: cambiar cantidades con `−` / `+` o escribiéndolas, quitar
   renglones con `×`. No deja pedir más de lo que hay en stock.
3. **Cobro**: elegir método de pago (Efectivo, Tarjeta, Transferencia). En
   efectivo se captura "Paga con" y se muestra el cambio (o lo que falta).
   Si "Paga con" se deja vacío se asume pago exacto.
4. **Registrar** con el botón **Cobrar** o la tecla **F2**.

Al registrar, el backend, **en una sola transacción**:

1. Agrupa renglones repetidos del mismo producto.
2. Bloquea cada producto (`SELECT … FOR UPDATE`, en orden de id para evitar
   bloqueos mutuos) para que dos ventas simultáneas no vendan la misma pieza.
3. Verifica stock suficiente y **descuenta el stock automáticamente**.
4. Toma el precio **de la base de datos** (no el que envía el navegador).
5. Calcula total y cambio, y guarda la venta con sus renglones.

Si cualquier producto no tiene stock suficiente o el pago no alcanza, **no se
guarda nada** y se muestra el motivo.

### 4.3 Ticket de venta

Después de cada venta aparece una ventana con el **cambio** en grande y la
**vista previa del ticket**, con los botones **Imprimir ticket** y **Nueva
venta** (Enter).

El ticket incluye: nombre, dirección, teléfono y RFC (opcional) del negocio;
folio y fecha; cantidad, descripción, precio unitario e importe de cada
producto; total, método de pago, monto recibido, cambio, número de artículos
y mensaje de agradecimiento.

Está diseñado para **impresoras térmicas de 80 mm** (ancho útil 72 mm) y
también se imprime bien en hoja carta. Se imprime solo el ticket (sin menús
ni botones) mediante un iframe oculto. Ver
[Impresión de tickets](#11-impresión-de-tickets).

### 4.4 Historial de ventas (`/ventas`)

- Ventas de un rango de fechas (por defecto, hoy).
- Totales: número de ventas, total vendido y desglose por método de pago
  (útil para el corte de caja).
- **Ver ticket** abre `/ticket/{id}` para **reimprimirlo**.

---

## 5. API REST

Base: `http://localhost:8080/api`. Todas las respuestas son JSON.

### Productos

| Método | Ruta                               | Descripción |
|--------|------------------------------------|-------------|
| GET    | `/productos?q=&categoria=`         | Lista/busca productos (ambos parámetros opcionales) |
| GET    | `/productos/{id}`                  | Un producto |
| GET    | `/productos/codigo/{codigo}`       | Busca por código de barras (lector) |
| GET    | `/productos/categorias`            | Categorías existentes |
| GET    | `/productos/stock-bajo?limite=5`   | Productos con stock ≤ límite |
| POST   | `/productos`                       | Crea un producto |
| PUT    | `/productos/{id}`                  | Actualiza un producto |
| POST   | `/productos/{id}/stock`            | Ajusta stock: `{ "cantidad": 10 }` o `{ "cantidad": -2 }` |
| DELETE | `/productos/{id}`                  | Elimina un producto |

Cuerpo de `POST`/`PUT /productos`:

```json
{
  "codigoBarras": "7501000000011",
  "nombre": "Cuaderno profesional raya 100 hojas",
  "precio": 45.50,
  "stock": 40,
  "categoria": "Cuadernos"
}
```

### Ventas

| Método | Ruta                                       | Descripción |
|--------|--------------------------------------------|-------------|
| POST   | `/ventas`                                  | Registra una venta y descuenta stock |
| GET    | `/ventas/{id}`                             | Venta completa (datos del ticket) |
| GET    | `/ventas?desde=2026-11-01&hasta=2026-11-30`| Historial (sin parámetros: hoy) |

Cuerpo de `POST /ventas` (`metodoPago` por defecto `EFECTIVO`; `pagoCon`
opcional, si falta se asume pago exacto):

```json
{
  "items": [
    { "productoId": 1, "cantidad": 2 },
    { "productoId": 4, "cantidad": 3 }
  ],
  "metodoPago": "EFECTIVO",
  "pagoCon": 200
}
```

Respuesta `201 Created`:

```json
{
  "id": 42, "folio": "V-000042", "fecha": "2026-11-27T10:15:30.123",
  "metodoPago": "EFECTIVO", "total": 113.50, "pagoCon": 200, "cambio": 86.50,
  "articulos": 5,
  "detalles": [
    { "productoId": 1, "codigoBarras": "7501000000011", "nombre": "Cuaderno…",
      "precioUnitario": 45.50, "cantidad": 2, "importe": 91.00 }
  ]
}
```

Errores: `400` datos inválidos, `404` no encontrado, `409` regla de negocio
(stock insuficiente, código duplicado, pago menor al total).

---

## 6. Instalación en Windows

Se hace una sola vez. Requiere permisos de administrador para instalar
programas.

### 6.1 Java (JDK 17 o superior)

1. Descarga **Eclipse Temurin JDK 21 (LTS)** desde <https://adoptium.net>
   (instalador `.msi` para Windows x64).
2. En el instalador activa **"Set JAVA_HOME variable"** y
   **"Add to PATH"**.
3. Comprueba en una terminal nueva (`Win + R` → `cmd`):
   ```bat
   java -version
   ```

> No es necesario instalar Maven: el proyecto incluye **Maven Wrapper**
> (`backend\mvnw.cmd`), que descarga la versión correcta la primera vez.

### 6.2 Node.js (20 LTS o superior)

1. Descarga el instalador **LTS** desde <https://nodejs.org>.
2. Instala con las opciones por defecto (incluye `npm` y lo agrega al PATH).
3. Comprueba:
   ```bat
   node -v
   npm -v
   ```

### 6.3 PostgreSQL (14 o superior)

1. Descarga el instalador desde <https://www.postgresql.org/download/windows/>
   (EDB).
2. Durante la instalación:
   - Anota la **contraseña del usuario `postgres`**; se pedirá después.
   - Deja el puerto **5432**.
   - Stack Builder no es necesario.
3. El instalador registra PostgreSQL como **servicio de Windows con inicio
   automático**, así que arrancará solo al encender la laptop. Para
   verificarlo: `Win + R` → `services.msc` → busca `postgresql-x64-NN` →
   "Tipo de inicio: Automático".
4. (Opcional) Agrega `C:\Program Files\PostgreSQL\NN\bin` al PATH para usar
   `psql` desde cualquier terminal. `setup-db.bat` lo encuentra aunque no lo
   agregues.

### 6.4 Copiar el proyecto

Copia la carpeta `nickely-pos` a una ruta fija, por ejemplo
`C:\NickelyPOS\`. Si después la mueves, vuelve a ejecutar
`instalar-autoarranque.bat`.

> Evita rutas dentro de OneDrive: la sincronización puede bloquear archivos
> mientras se compila.

---

## 7. Configurar la base de datos

### Opción A — automática (recomendada)

Doble clic en **`database\setup-db.bat`**. El script:

1. Pide la contraseña de `postgres` y crea el usuario `nickely`
   (contraseña `nickely123`) y la base `nickely_db`.
2. Crea las tablas e índices con el usuario `nickely` (queda como dueño).
3. Pregunta si quieres cargar 20 productos de ejemplo.

Es seguro ejecutarlo más de una vez: no borra ni duplica nada.

### Opción B — manual

```bat
cd C:\NickelyPOS\database
set PGCLIENTENCODING=UTF8
psql -h localhost -U postgres -f 01_create_db.sql
psql -h localhost -U nickely -d nickely_db -f 02_schema.sql
psql -h localhost -U nickely -d nickely_db -f 03_datos_ejemplo.sql
```

También puedes abrir los archivos en **pgAdmin** (Query Tool) y ejecutarlos
en ese orden: `01` conectado a la base `postgres` como `postgres`; `02` y `03`
conectado a `nickely_db`. Nota: `01_create_db.sql` usa el comando `\gexec` de
psql; en pgAdmin ejecuta en su lugar
`CREATE DATABASE nickely_db OWNER nickely;`.

> **Cambiar la contraseña** (recomendado): edita la contraseña en
> `01_create_db.sql` *y* en `backend\src\main\resources\application.properties`
> (o define la variable de entorno `DB_PASSWORD`; ver
> [Configuración](#10-configuración)).

---

## 8. Primer arranque

Doble clic en **`iniciar-nickely.bat`**.

La **primera vez** tarda varios minutos porque:

- Maven Wrapper descarga Maven y las dependencias de Java y compila el
  backend → `backend\target\nickely-pos.jar`.
- npm descarga las dependencias de React y compila el frontend →
  `frontend\dist\`.

Necesita internet solo esa primera vez. Las siguientes veces arranca en unos
15–30 segundos. Cuando todo está listo se abre el navegador en
**<http://localhost:3000>**.

El script abre dos ventanas minimizadas, **"Nickely Backend"** y
**"Nickely Frontend"**. **No las cierres**: son los servidores. Para apagar
el sistema usa **`detener-nickely.bat`**.

Los mensajes de cada servidor se guardan en `logs\backend.log` y
`logs\frontend.log` (se reinician en cada arranque).

---

## 9. Auto-arranque al encender Windows

Asegúrate primero de que PostgreSQL inicia como servicio automático
(sección 6.3) y de que `iniciar-nickely.bat` funciona al ejecutarlo a mano.

### Opción A — script (recomendada)

Doble clic en **`instalar-autoarranque.bat`**. Crea el acceso directo
`Nickely POS.lnk` (ventana minimizada) en la carpeta de Inicio del usuario:

```
%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup
```

Para quitarlo: **`quitar-autoarranque.bat`**.

### Opción B — manual (carpeta de Inicio)

1. `Win + R` → escribe **`shell:startup`** → Enter. Se abre la carpeta de
   Inicio.
2. En otra ventana del Explorador, clic derecho sobre
   `iniciar-nickely.bat` → **Mostrar más opciones** → **Crear acceso
   directo**.
3. Mueve el acceso directo a la carpeta de Inicio.
4. (Opcional) Clic derecho en el acceso directo → **Propiedades** →
   **Ejecutar: Minimizada**.

> Usa un **acceso directo**, no una copia del `.bat`: el script localiza las
> carpetas `backend` y `frontend` a partir de su propia ubicación.

### Opción C — Programador de tareas (avanzada)

Útil si quieres un retraso al iniciar sesión:

1. `Win + R` → `taskschd.msc` → **Crear tarea básica…**
2. Desencadenador: **Al iniciar sesión**.
3. Acción: **Iniciar un programa** → `C:\NickelyPOS\iniciar-nickely.bat`,
   "Iniciar en": `C:\NickelyPOS\`.
4. En las propiedades de la tarea → Desencadenadores → Editar →
   **Retrasar la tarea durante: 30 segundos**.

### Qué pasa al encender la laptop

1. Windows inicia el servicio de PostgreSQL.
2. Al iniciar sesión se ejecuta `iniciar-nickely.bat`.
3. Si PostgreSQL aún no está listo, el backend falla y **se reintenta solo**
   (hasta 6 veces, cada 10 s).
4. Cuando la API responde en `/api/health` y el frontend en el puerto 3000,
   se abre el navegador en el punto de venta.

Si el sistema ya estaba corriendo, el script solo abre el navegador.

---

## 10. Configuración

### Backend — `backend\src\main\resources\application.properties`

| Propiedad / variable de entorno | Valor por defecto | Uso |
|---|---|---|
| `SERVER_PORT` | `8080` | Puerto de la API |
| `DB_URL` | `jdbc:postgresql://localhost:5432/nickely_db` | Conexión JDBC |
| `DB_USER` | `nickely` | Usuario de PostgreSQL |
| `DB_PASSWORD` | `nickely123` | Contraseña |
| `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Orígenes permitidos |

Puedes cambiar los valores en el archivo (y recompilar) o, sin recompilar,
definir **variables de entorno de usuario** en Windows:
*Configuración → Sistema → Información → Configuración avanzada del sistema →
Variables de entorno*.

### Frontend

- **`frontend\src\config.js`**: nombre, dirección, teléfono, RFC y mensaje
  del ticket; moneda (`MXN` por defecto) y formato regional (`es-MX`);
  umbral de stock bajo.
- **`frontend\.env`**: `VITE_API_URL`, URL de la API.

Estos valores se integran al compilar. Tras modificarlos ejecuta
**`scripts\recompilar.bat`** (o borra la carpeta `frontend\dist`) y vuelve a
iniciar.

---

## 11. Impresión de tickets

1. Instala el driver de la impresora térmica y márcala como
   **impresora predeterminada** de Windows.
2. En el diálogo de impresión de Chrome/Edge elige: tamaño de papel **80 mm**
   (o el "roll paper" del driver), **Márgenes: Ninguno** y desactiva
   **Encabezados y pies de página**. El navegador recuerda estas opciones.
3. **Impresión sin diálogo** (opcional): crea un acceso directo a Chrome con
   ```
   "C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk-printing http://localhost:3000
   ```
   y en `iniciar-nickely.bat` reemplaza `start "" http://localhost:3000` por
   ese comando. Con `--kiosk-printing`, "Imprimir ticket" va directo a la
   impresora predeterminada.

---

## 12. Desarrollo

Para modificar el código con recarga automática, detén el sistema
(`detener-nickely.bat`) y usa dos terminales:

```bat
:: Terminal 1 - backend
cd backend
mvnw.cmd spring-boot:run

:: Terminal 2 - frontend (recarga en caliente)
cd frontend
npm install
npm run dev
```

Pruebas unitarias del backend (no requieren PostgreSQL):

```bat
cd backend
mvnw.cmd test
```

Al terminar, ejecuta `scripts\recompilar.bat` para que el auto-arranque use
la nueva versión.

---

## 13. Respaldos

Toda la información está en PostgreSQL. Respaldo con fecha:

```bat
set PGPASSWORD=nickely123
"C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" -h localhost -U nickely -F c -f "C:\Respaldos\nickely_%date:~-4%%date:~3,2%%date:~0,2%.backup" nickely_db
```

Restaurar (sobre una base vacía):

```bat
"C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" -h localhost -U nickely -d nickely_db --clean "C:\Respaldos\nickely_20261127.backup"
```

Ajusta `17` a tu versión. Se recomienda copiar los respaldos a una USB o a la
nube con regularidad. Puedes automatizarlo con el Programador de tareas.

---

## 14. Solución de problemas

| Síntoma | Causa probable / solución |
|---|---|
| "No se pudo conectar con el servidor" en la página | El backend no está corriendo. Revisa `logs\backend.log`. |
| `Connection refused … 5432` en `backend.log` | PostgreSQL no está iniciado: `services.msc` → iniciar `postgresql-x64-NN`. |
| `password authentication failed for user "nickely"` | La contraseña no coincide entre la base y `application.properties`/`DB_PASSWORD`. |
| `Schema-validation: missing table [productos]` | No se ejecutó `02_schema.sql`. Ejecuta `database\setup-db.bat`. |
| `Port 8080 was already in use` / puerto 3000 ocupado | Ya hay una instancia corriendo u otro programa usa el puerto. Ejecuta `detener-nickely.bat`. |
| `'java' no se reconoce como un comando` | Reinstala el JDK marcando "Add to PATH" o agrega `%JAVA_HOME%\bin` al PATH. |
| `'npm' no se reconoce…` | Reinstala Node.js; cierra y abre la terminal. |
| `'curl' no se reconoce…` | Windows anterior a 10 (1803). Actualiza Windows. |
| Acentos raros al cargar datos de ejemplo | Ejecuta los SQL con `set PGCLIENTENCODING=UTF8` (ya lo hace `setup-db.bat`). |
| Los cambios en `config.js` no se ven | Ejecuta `scripts\recompilar.bat`. |
| El ticket sale con márgenes o encabezados | Ver sección 11: márgenes "Ninguno" y sin encabezados. |
| El lector de código no agrega productos | Verifica que el lector envíe **Enter** al final (sufijo CR) y que el cursor esté en el buscador. |

---

## 15. Seguridad y limitaciones

- El sistema está pensado para **un solo equipo en `localhost`**. Los
  servidores escuchan en la propia laptop; no lo expongas a internet.
- **No hay inicio de sesión ni roles**: cualquiera con acceso a la laptop
  puede vender, modificar el inventario o eliminar productos.
- Cambia la contraseña por defecto `nickely123` (sección 7).
- Los precios se manejan **con impuestos incluidos**; el ticket no desglosa
  IVA y no es un comprobante fiscal (CFDI).
- No hay cancelación/devolución de ventas desde la interfaz.

Posibles mejoras: usuarios y roles, corte de caja formal, devoluciones,
desglose de IVA, reportes de productos más vendidos y exportación a Excel.

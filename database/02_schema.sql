-- =====================================================================
--  Nickely POS - Paso 2: tablas
--  Ejecutar conectado como el usuario de la aplicación para que sea
--  dueño de las tablas:
--     psql -U nickely -d nickely_db -f 02_schema.sql
--  Es seguro volver a ejecutarlo (IF NOT EXISTS).
-- =====================================================================

-- ---------- Inventario ----------
CREATE TABLE IF NOT EXISTS productos (
    id             BIGSERIAL     PRIMARY KEY,
    codigo_barras  VARCHAR(50)   NOT NULL UNIQUE,
    nombre         VARCHAR(150)  NOT NULL,
    precio         NUMERIC(10,2) NOT NULL CHECK (precio >= 0),
    stock          INTEGER       NOT NULL DEFAULT 0 CHECK (stock >= 0),
    categoria      VARCHAR(80)   NOT NULL DEFAULT 'General'
);

CREATE INDEX IF NOT EXISTS idx_productos_nombre    ON productos (LOWER(nombre));
CREATE INDEX IF NOT EXISTS idx_productos_categoria ON productos (categoria);

-- ---------- Ventas (encabezado) ----------
CREATE TABLE IF NOT EXISTS ventas (
    id           BIGSERIAL     PRIMARY KEY,
    fecha        TIMESTAMP     NOT NULL DEFAULT NOW(),
    total        NUMERIC(12,2) NOT NULL CHECK (total >= 0),
    metodo_pago  VARCHAR(20)   NOT NULL DEFAULT 'EFECTIVO'
                 CHECK (metodo_pago IN ('EFECTIVO', 'TARJETA', 'TRANSFERENCIA')),
    pago_con     NUMERIC(12,2) NOT NULL,
    cambio       NUMERIC(12,2) NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_ventas_fecha ON ventas (fecha);

-- ---------- Ventas (renglones) ----------
-- Se guarda copia de código/nombre/precio para reimprimir tickets aunque
-- el producto cambie de precio o se elimine (producto_id queda en NULL).
CREATE TABLE IF NOT EXISTS venta_detalle (
    id               BIGSERIAL     PRIMARY KEY,
    venta_id         BIGINT        NOT NULL REFERENCES ventas(id) ON DELETE CASCADE,
    producto_id      BIGINT        REFERENCES productos(id) ON DELETE SET NULL,
    codigo_barras    VARCHAR(50)   NOT NULL,
    nombre_producto  VARCHAR(150)  NOT NULL,
    precio_unitario  NUMERIC(10,2) NOT NULL,
    cantidad         INTEGER       NOT NULL CHECK (cantidad > 0),
    importe          NUMERIC(12,2) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_detalle_venta    ON venta_detalle (venta_id);
CREATE INDEX IF NOT EXISTS idx_detalle_producto ON venta_detalle (producto_id);

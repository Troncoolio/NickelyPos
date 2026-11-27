-- =====================================================================
--  Nickely POS - Paso 3 (opcional): productos de ejemplo
--     psql -U nickely -d nickely_db -f 03_datos_ejemplo.sql
--  Si un código ya existe, se omite.
-- =====================================================================
INSERT INTO productos (codigo_barras, nombre, precio, stock, categoria) VALUES
    ('7501000000011', 'Cuaderno profesional raya 100 hojas', 45.50, 40, 'Cuadernos'),
    ('7501000000028', 'Cuaderno forma francesa cuadro chico', 28.00, 35, 'Cuadernos'),
    ('7501000000035', 'Libreta de taquigrafía', 18.00, 25, 'Cuadernos'),
    ('7501000000042', 'Bolígrafo tinta azul punto mediano', 7.50, 120, 'Escritura'),
    ('7501000000059', 'Bolígrafo tinta negra punto mediano', 7.50, 110, 'Escritura'),
    ('7501000000066', 'Lápiz grafito No. 2', 5.00, 150, 'Escritura'),
    ('7501000000073', 'Marcatextos amarillo', 14.00, 60, 'Escritura'),
    ('7501000000080', 'Goma blanca migajón', 6.00, 80, 'Escritura'),
    ('7501000000097', 'Sacapuntas metálico', 8.00, 50, 'Escritura'),
    ('7501000000103', 'Colores de madera caja 12 piezas', 65.00, 20, 'Arte'),
    ('7501000000110', 'Plumones lavables 10 piezas', 72.00, 15, 'Arte'),
    ('7501000000127', 'Pegamento en barra 21 g', 22.00, 45, 'Adhesivos'),
    ('7501000000134', 'Cinta adhesiva transparente 18 mm', 15.00, 40, 'Adhesivos'),
    ('7501000000141', 'Tijeras escolares punta roma', 25.00, 30, 'Oficina'),
    ('7501000000158', 'Regla de plástico 30 cm', 12.00, 35, 'Oficina'),
    ('7501000000165', 'Paquete hojas blancas carta 500', 125.00, 12, 'Papel'),
    ('7501000000172', 'Cartulina blanca', 6.50, 100, 'Papel'),
    ('7501000000189', 'Papel crepé colores surtidos', 5.50, 4, 'Papel'),
    ('7501000000196', 'Folder tamaño carta', 3.50, 200, 'Oficina'),
    ('7501000000202', 'Calculadora básica 8 dígitos', 85.00, 3, 'Oficina')
ON CONFLICT (codigo_barras) DO NOTHING;

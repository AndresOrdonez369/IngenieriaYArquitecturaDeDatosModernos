// Laboratorio SQL · Semana 2. Spark no corre en el navegador: aquí se ven las MISMAS ideas con SQL
// (plan perezoso, particiones, shuffle, sesgo, capas y modelo estrella). Cada ejemplo se puede ejecutar solo.
window.LAB = {
  semana: 2,
  titulo: '¿Aguantaría cien veces más datos?',
  setup: `
CREATE OR REPLACE TABLE dim_fecha AS
SELECT DISTINCT fecha::DATE AS fecha, year(fecha) AS anio, quarter(fecha) AS trimestre, month(fecha) AS mes,
       ['lunes','martes','miércoles','jueves','viernes','sábado','domingo'][isodow(fecha)] AS dia_semana
FROM pedidos;
CREATE OR REPLACE TABLE dim_producto AS SELECT producto_id, producto, categoria, precio FROM productos;
CREATE OR REPLACE TABLE dim_cliente AS SELECT cliente_id, ciudad FROM clientes;
CREATE OR REPLACE TABLE fact_ventas AS
SELECT pedido_id, fecha::DATE AS fecha, cliente_id, producto_id, canal, cantidad, total FROM pedidos;`,
  tablas: [
    { nombre: 'pedidos', filas: '60 000', desc: 'Un pedido por fila (2024–2025).', cols: 'pedido_id, cliente_id, producto_id, fecha, canal, cantidad, total' },
    { nombre: 'clientes', filas: '2 000', desc: 'Cada cliente y su ciudad.', cols: 'cliente_id, ciudad, fecha_registro' },
    { nombre: 'productos', filas: '60', desc: 'Catálogo con categoría y precio.', cols: 'producto_id, categoria, producto, precio' },
    { nombre: 'fact_ventas', filas: '60 000', desc: 'Hechos del modelo estrella: un pedido por fila.', cols: 'pedido_id, fecha, cliente_id, producto_id, canal, cantidad, total' },
    { nombre: 'dim_fecha · dim_producto · dim_cliente', filas: '731 · 60 · 2 000', desc: 'Dimensiones: el contexto con el que se mide.', cols: 'fecha, anio, trimestre, mes, dia_semana · producto, categoria, precio · ciudad' },
  ],
  grupos: [
    {
      titulo: 'Tema 1 · Procesamiento distribuido',
      ejemplos: [
        {
          id: 'plan', titulo: 'Escribes una cosa, el optimizador ejecuta otra',
          nota: 'La consulta une todo y filtra al final. En el plan, el filtro de fecha aparece junto a la lectura de pedidos (Filters), antes de la unión. Spark hace lo mismo con su optimizador Catalyst: por eso es «perezoso», primero mira el plan completo.',
          sql: `-- ¿Dónde aplica el motor el filtro de fecha?
EXPLAIN
SELECT c.ciudad, round(sum(p.total), 2) AS ventas
FROM pedidos p
JOIN clientes c USING (cliente_id)       -- 1. unir todo
WHERE p.fecha >= TIMESTAMP '2025-12-01'  -- 2. luego filtrar
GROUP BY c.ciudad;`,
        },
        {
          id: 'particiones', titulo: 'Particiones: el trabajo se reparte en trozos',
          nota: 'Si la tabla estuviera particionada por mes, cada fila de este resultado sería un trozo que un ejecutor procesa por separado. Una consulta de diciembre solo tendría que leer dos trozos de veinticuatro.',
          sql: `-- Si se parte por mes, ¿cuántas filas tiene cada trozo?
SELECT strftime(fecha, '%Y-%m') AS particion_mes,
       count(*)             AS filas,
       round(sum(total), 2) AS ventas
FROM pedidos
GROUP BY particion_mes
ORDER BY particion_mes;`,
        },
        {
          id: 'shuffle', titulo: 'Un shuffle reparte las filas por la clave',
          nota: 'Para agrupar por cliente, Spark manda todas las filas de un mismo cliente a la misma partición: partición = hash(clave) % número de particiones. Cambia el 4 por 8 y mira cómo se reparten.',
          sql: `-- ¿Cómo reparte un shuffle las filas en 4 particiones?
-- partición = hash(clave) % número de particiones
SELECT hash(cliente_id) % 4       AS particion,
       count(*)                   AS filas,
       count(DISTINCT cliente_id) AS clientes
FROM pedidos
GROUP BY particion
ORDER BY particion;`,
        },
        {
          id: 'sesgo', titulo: 'Sesgo: una clave que pesa demasiado',
          nota: 'Unos pocos productos concentran muchas ventas. Al repartir por producto, la partición que recibe a los más vendidos tarda más y todo el trabajo la espera.',
          sql: `-- ¿Alguna partición recibe mucho más que las demás?
WITH por_particion AS (  -- paso 1: filas por partición
  SELECT hash(producto_id) % 8 AS particion,
         count(*) AS filas
  FROM pedidos
  GROUP BY particion
)
-- paso 2: comparar con el promedio (1 = equilibrado)
SELECT particion, filas,
       round(filas / avg(filas) OVER (), 2)
         AS veces_el_promedio
FROM por_particion
ORDER BY filas DESC;`,
        },
        {
          id: 'broadcast', titulo: '¿Qué tabla conviene enviar entera? (broadcast)',
          nota: 'Spark envía a cada ejecutor las tablas pequeñas (por defecto, menos de 10 MB) para unirlas sin barajar la grande. Las dimensiones casi siempre caben; los hechos, no.',
          sql: `-- ¿Qué tablas son lo bastante pequeñas para copiarlas?
SELECT table_name     AS tabla,
       estimated_size AS filas_estimadas,
       column_count   AS columnas
FROM duckdb_tables()
WHERE table_name IN ('pedidos', 'clientes', 'productos',
                     'fact_ventas', 'dim_fecha')
ORDER BY estimated_size DESC;`,
        },
      ],
    },
    {
      titulo: 'Tema 2 · Lagos, almacenes y modelado',
      ejemplos: [
        {
          id: 'capas', titulo: 'Capas bronce, plata y oro',
          nota: 'Bronce guarda lo que llegó, plata lo deja limpio y consistente, oro lo resume para un uso concreto. Las capas dicen qué tan limpio está el dato, no cómo se modela.',
          sql: `-- ¿Cómo pasa un dato de bronce a plata y a oro?
-- bronce: tal cual llegó
CREATE OR REPLACE VIEW bronce_pedidos AS
SELECT * FROM pedidos;

-- plata: limpio y consistente
CREATE OR REPLACE VIEW plata_pedidos AS
SELECT pedido_id, cliente_id, producto_id, fecha,
       lower(trim(canal)) AS canal,
       cantidad, total
FROM bronce_pedidos
WHERE total >= 0;

-- oro: resumido para un tablero
CREATE OR REPLACE TABLE oro_ventas_mes AS
SELECT date_trunc('month', fecha)::DATE AS mes,
       canal,
       round(sum(total), 2) AS ventas
FROM plata_pedidos
GROUP BY mes, canal;

SELECT *
FROM oro_ventas_mes
ORDER BY mes, canal
LIMIT 12;`,
        },
        {
          id: 'estrella', titulo: 'Construir el modelo estrella',
          nota: 'Hechos (lo que se mide, con sus claves) y dimensiones (el contexto). La granularidad de fact_ventas es un pedido por fila: decláralo antes de construir nada.',
          sql: `-- ¿Cómo se arma un modelo estrella?
-- dimensión fecha: una fila por día, con sus atributos
CREATE OR REPLACE TABLE dim_fecha AS
SELECT DISTINCT fecha::DATE AS fecha,
       year(fecha)          AS anio,
       quarter(fecha)       AS trimestre,
       month(fecha)         AS mes,
       ['lunes', 'martes', 'miércoles', 'jueves', 'viernes',
        'sábado', 'domingo'][isodow(fecha)] AS dia_semana
FROM pedidos;

-- dimensiones producto y cliente
CREATE OR REPLACE TABLE dim_producto AS
SELECT producto_id, producto, categoria, precio
FROM productos;
CREATE OR REPLACE TABLE dim_cliente AS
SELECT cliente_id, ciudad
FROM clientes;

-- hechos: un pedido por fila (la granularidad)
CREATE OR REPLACE TABLE fact_ventas AS
SELECT pedido_id, fecha::DATE AS fecha, cliente_id,
       producto_id, canal, cantidad, total
FROM pedidos;

-- cuántas filas tiene cada tabla
SELECT 'fact_ventas' AS tabla, count(*) AS filas
FROM fact_ventas
UNION ALL
SELECT 'dim_fecha', count(*) FROM dim_fecha
UNION ALL
SELECT 'dim_producto', count(*) FROM dim_producto
UNION ALL
SELECT 'dim_cliente', count(*) FROM dim_cliente;`,
        },
        {
          id: 'consulta', titulo: 'Consultar la estrella',
          nota: 'Cada pregunta de negocio es la misma forma: hechos en el centro, unidos a las dimensiones que dan el contexto, agrupados por los atributos que se quieren ver.',
          sql: `-- ¿Cuánto vendió cada categoría por trimestre?
SELECT f.anio, f.trimestre, p.categoria,
       round(sum(v.total), 2) AS ventas
FROM fact_ventas v                   -- los hechos
JOIN dim_fecha f USING (fecha)       -- + la fecha
JOIN dim_producto p USING (producto_id)  -- + el producto
GROUP BY f.anio, f.trimestre, p.categoria
ORDER BY f.anio, f.trimestre, ventas DESC
LIMIT 18;`,
        },
        {
          id: 'grano', titulo: 'Cambiar la granularidad',
          nota: 'Una tabla diaria por producto tiene muchas menos filas y suma lo mismo. Pierdes el detalle de cada pedido: ya no puedes preguntar por canal ni por cliente.',
          sql: `-- ¿Qué se gana y qué se pierde al resumir por día?
CREATE OR REPLACE TABLE fact_ventas_diaria AS
SELECT fecha, producto_id,
       sum(cantidad) AS unidades,
       sum(total)    AS ventas,
       count(*)      AS pedidos
FROM fact_ventas
GROUP BY ALL;     -- agrupa por fecha y producto_id

-- menos filas, las mismas ventas
SELECT
  (SELECT count(*) FROM fact_ventas) AS filas_por_pedido,
  (SELECT count(*) FROM fact_ventas_diaria)
    AS filas_por_dia_y_producto,
  (SELECT round(sum(total), 2) FROM fact_ventas)
    AS ventas_detalle,
  (SELECT round(sum(ventas), 2) FROM fact_ventas_diaria)
    AS ventas_resumen;`,
        },
        {
          id: 'trampa', titulo: 'La trampa: una dimensión con claves repetidas',
          nota: 'Sin ningún error, las ventas crecen: cada pedido de un cliente repetido se cuenta dos veces. Los motores de lakehouse permiten declarar la clave pero no la hacen cumplir: compruébalo tú.',
          sql: `-- ¿Qué pasa si la dimensión repite claves?
CREATE OR REPLACE TABLE dim_cliente_mala AS
SELECT * FROM dim_cliente
UNION ALL
SELECT cliente_id, 'Quito'         -- 50 clientes repetidos
FROM dim_cliente
WHERE cliente_id <= 50;

SELECT 'dimensión correcta' AS caso,
       count(*) AS filas,
       round(sum(total), 2) AS ventas
FROM fact_ventas
JOIN dim_cliente USING (cliente_id)
UNION ALL
SELECT 'claves repetidas', count(*), round(sum(total), 2)
FROM fact_ventas
JOIN dim_cliente_mala USING (cliente_id);`,
        },
        {
          id: 'unicidad', titulo: 'Comprobar que la clave sea única',
          nota: 'La prueba que habría evitado la trampa anterior. Cualquier fila en el resultado es un problema.',
          sql: `-- ¿Hay claves repetidas en la dimensión?
CREATE OR REPLACE TABLE dim_cliente_mala AS
SELECT * FROM dim_cliente
UNION ALL
SELECT cliente_id, 'Quito'
FROM dim_cliente
WHERE cliente_id <= 50;

-- cualquier fila en el resultado es un problema
SELECT cliente_id, count(*) AS veces
FROM dim_cliente_mala
GROUP BY cliente_id
HAVING count(*) > 1
ORDER BY cliente_id
LIMIT 10;`,
        },
        {
          id: 'scd2', titulo: 'Un cliente se muda: tipo 1 contra tipo 2',
          nota: 'Tipo 1 sobrescribe la ciudad: toda la historia del cliente pasa a Cuenca. Tipo 2 guarda versiones con fechas: cada venta queda con la ciudad que tenía ese día.',
          sql: `-- El cliente 7 se muda a Cuenca el 1 de julio de 2025:
-- ¿de qué ciudad son sus ventas pasadas?
CREATE OR REPLACE TABLE dim_cliente_t2 AS
-- los demás clientes: una sola versión
SELECT cliente_id, ciudad,
       DATE '2023-01-01' AS desde,
       DATE '9999-12-31' AS hasta
FROM dim_cliente
WHERE cliente_id <> 7
UNION ALL
-- cliente 7, versión vieja: hasta el 30 de junio
SELECT 7, ciudad, DATE '2023-01-01', DATE '2025-06-30'
FROM dim_cliente
WHERE cliente_id = 7
UNION ALL
-- cliente 7, versión nueva: desde el 1 de julio
SELECT 7, 'Cuenca', DATE '2025-07-01', DATE '9999-12-31';

-- tipo 1 (sobrescribir): toda su historia queda en Cuenca
SELECT 'tipo 1 (sobrescribir)' AS version,
       'Cuenca' AS ciudad,
       count(*) AS pedidos,
       round(sum(total), 2) AS ventas
FROM fact_ventas
WHERE cliente_id = 7
UNION ALL
-- tipo 2: cada venta con la versión vigente ese día
SELECT 'tipo 2 (historia)', d.ciudad,
       count(*), round(sum(v.total), 2)
FROM fact_ventas v
JOIN dim_cliente_t2 d
  ON v.cliente_id = d.cliente_id
 AND v.fecha BETWEEN d.desde AND d.hasta
WHERE v.cliente_id = 7
GROUP BY d.ciudad;`,
        },
      ],
    },
  ],
};

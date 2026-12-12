// Laboratorio SQL · Semana 1. Cada ejemplo se puede ejecutar solo y en cualquier orden.
// "setup" crea las tablas extra de la semana sobre los datos base (clientes, productos, pedidos).
window.LAB = {
  semana: 1,
  titulo: '¿De dónde sale el número?',
  setup: `
-- Un lote crudo con los problemas típicos: filas repetidas, campos vacíos y valores imposibles
CREATE OR REPLACE TABLE crudo_pedidos AS
SELECT pedido_id, cliente_id, producto_id, fecha::VARCHAR AS fecha, canal, cantidad, total
FROM pedidos WHERE pedido_id <= 5000
UNION ALL SELECT pedido_id, cliente_id, producto_id, fecha::VARCHAR, canal, cantidad, total
FROM pedidos WHERE pedido_id <= 300
UNION ALL SELECT pedido_id + 100000, NULL, producto_id, fecha::VARCHAR, canal, cantidad, total
FROM pedidos WHERE pedido_id BETWEEN 301 AND 400
UNION ALL SELECT pedido_id + 200000, cliente_id, producto_id, fecha::VARCHAR, ' WEB', cantidad, total
FROM pedidos WHERE pedido_id BETWEEN 401 AND 500
UNION ALL SELECT pedido_id + 300000, cliente_id, producto_id, fecha::VARCHAR, canal, cantidad, -total
FROM pedidos WHERE pedido_id BETWEEN 501 AND 550;
CREATE OR REPLACE TABLE etapa AS
WITH sin_repetir AS (
  SELECT * FROM crudo_pedidos
  QUALIFY row_number() OVER (PARTITION BY pedido_id ORDER BY fecha) = 1
)
SELECT pedido_id, cliente_id, producto_id, CAST(fecha AS TIMESTAMP) AS fecha,
       lower(trim(canal)) AS canal, cantidad, total,
       CASE WHEN cliente_id IS NULL THEN 'sin cliente'
            WHEN total < 0 THEN 'total negativo' END AS motivo_rechazo
FROM sin_repetir;`,
  tablas: [
    { nombre: 'pedidos', filas: '60 000', desc: 'Un pedido por fila (2024–2025).', cols: 'pedido_id, cliente_id, producto_id, fecha, canal, cantidad, total' },
    { nombre: 'clientes', filas: '2 000', desc: 'Cada cliente y su ciudad.', cols: 'cliente_id, ciudad, fecha_registro' },
    { nombre: 'productos', filas: '60', desc: 'Catálogo con categoría y precio.', cols: 'producto_id, categoria, producto, precio' },
    { nombre: 'crudo_pedidos', filas: '5 550', desc: 'Un lote tal como llega: con repetidas, vacíos y valores imposibles.', cols: 'las de pedidos, con fecha como texto' },
    { nombre: 'etapa', filas: '5 250', desc: 'El lote sin repetidas, limpio y con el motivo de rechazo de cada fila.', cols: 'las de pedidos + motivo_rechazo' },
  ],
  grupos: [
    {
      titulo: 'Tema 1 · SQL avanzado',
      ejemplos: [
        {
          id: 'vistazo', titulo: 'Primer vistazo a los datos',
          nota: 'Antes de analizar, mira el tamaño y el rango de fechas. Si alguno te sorprende, para y pregunta. Prueba: cambia pedidos por clientes y count(*) te dirá cuántos clientes hay.',
          sql: `-- ¿Cuántos pedidos hay, entre qué fechas y cuánto suman?
SELECT count(*)             AS pedidos,
       min(fecha)::DATE     AS desde,   -- ::DATE: sin hora
       max(fecha)::DATE     AS hasta,
       round(sum(total), 2) AS ventas
FROM pedidos;`,
        },
        {
          id: 'repaso', titulo: 'Repaso: una consulta, cinco pasos',
          nota: 'Se escribe empezando por SELECT, pero el motor empieza por FROM. Quita el WHERE y mira cómo cambian las ventas.',
          sql: `-- ¿Cuánto vendió la web en cada ciudad?
-- El número dice en qué orden ejecuta el motor cada parte.
SELECT c.ciudad,                     -- 4. mostrar
       round(sum(p.total), 2) AS ventas
FROM pedidos p                       -- 1. tablas
JOIN clientes c USING (cliente_id)
WHERE p.canal = 'web'                -- 2. filtrar filas
GROUP BY c.ciudad                    -- 3. agrupar
ORDER BY ventas DESC;                -- 5. ordenar`,
        },
        {
          id: 'groupby', titulo: 'GROUP BY resume: una fila por grupo',
          nota: 'Seis ciudades, seis filas. El detalle de cada pedido desaparece: eso es lo que hace GROUP BY. Prueba: agrupa por p.canal en lugar de c.ciudad.',
          sql: `-- ¿Cuántos pedidos y cuántas ventas tiene cada ciudad?
SELECT c.ciudad,
       count(*)               AS pedidos,
       round(sum(p.total), 2) AS ventas
FROM pedidos p           -- p y c: alias, nombres cortos
JOIN clientes c USING (cliente_id)  -- ciudad del cliente
GROUP BY c.ciudad        -- una fila por ciudad
ORDER BY ventas DESC;`,
        },
        {
          id: 'ventana', titulo: 'La ventana calcula sin colapsar filas',
          nota: 'Cada cliente conserva su fila y, al lado, el promedio de SU ciudad. Cambia OVER (PARTITION BY ciudad) por OVER () y mira qué pasa con el promedio.',
          sql: `-- ¿Cuánto gasta cada cliente frente a su ciudad?
WITH gasto_cliente AS (  -- paso 1: gasto de cada cliente
  SELECT cliente_id, ciudad, round(sum(total), 2) AS gasto
  FROM pedidos
  JOIN clientes USING (cliente_id)
  GROUP BY cliente_id, ciudad
)
-- paso 2: avg() OVER no agrupa: calcula el promedio
-- de la ciudad y lo pega al lado de cada cliente
SELECT cliente_id, ciudad, gasto,
       round(avg(gasto) OVER (PARTITION BY ciudad), 2)
         AS promedio_ciudad
FROM gasto_cliente
ORDER BY ciudad, gasto DESC
LIMIT 20;`,
        },
        {
          id: 'cte', titulo: 'Una CTE es una consulta por pasos con nombre',
          nota: 'La consulta de las slides, con el porcentaje. Pocos clientes muy activos suben la media: por eso supera el promedio mucho menos de la mitad. Prueba: ejecuta solo el paso 1 (borra desde la coma que sigue a su paréntesis).',
          sql: `-- ¿Qué % de clientes supera el promedio de su ciudad?
WITH gasto_cliente AS (  -- paso 1: gasto de cada cliente
  SELECT cliente_id, ciudad, sum(total) AS gasto
  FROM pedidos
  JOIN clientes USING (cliente_id)
  GROUP BY cliente_id, ciudad
),
promedio_ciudad AS (     -- paso 2: promedio de cada ciudad
  SELECT ciudad, avg(gasto) AS promedio
  FROM gasto_cliente
  GROUP BY ciudad
)
-- paso 3: comparar cada cliente con su ciudad
SELECT count(*) FILTER (WHERE g.gasto > p.promedio)
         AS sobre_promedio,
       count(*) AS clientes,
       round(100.0
             * count(*) FILTER (WHERE g.gasto > p.promedio)
             / count(*), 1) AS porcentaje
FROM gasto_cliente g     -- g y p: alias de los dos pasos
JOIN promedio_ciudad p USING (ciudad);`,
        },
        {
          id: 'top3', titulo: 'Top 3 por grupo con row_number()',
          nota: 'row_number() vuelve a empezar en 1 en cada ciudad porque la ventana está particionada por ciudad. Prueba rank() en lugar de row_number(): ¿cambia algo si hay empates?',
          sql: `-- ¿Cuáles son los 3 productos más vendidos en cada ciudad?
WITH ventas_producto AS (  -- paso 1: ciudad × producto
  SELECT c.ciudad, pr.producto,
         round(sum(p.total), 2) AS ventas
  FROM pedidos p
  JOIN clientes  c  USING (cliente_id)
  JOIN productos pr USING (producto_id)
  GROUP BY c.ciudad, pr.producto
),
ordenadas AS (             -- paso 2: su puesto en la ciudad
  SELECT *,
         row_number() OVER (PARTITION BY ciudad
                            ORDER BY ventas DESC) AS puesto
  FROM ventas_producto
)
-- paso 3: el filtro va afuera (WHERE no acepta ventanas)
SELECT *
FROM ordenadas
WHERE puesto <= 3
ORDER BY ciudad, puesto;`,
        },
        {
          id: 'lag', titulo: 'Variación contra el mes anterior con lag()',
          nota: 'lag() trae el valor de la fila anterior según ORDER BY. Fíjate en diciembre: ¿cuánto sube contra noviembre? Prueba lag(ventas, 12) para comparar con el mismo mes del año anterior.',
          sql: `-- ¿Cuánto cambian las ventas contra el mes anterior?
WITH ventas_mes AS (   -- paso 1: ventas de cada mes
  SELECT date_trunc('month', fecha)::DATE AS mes,
         round(sum(total), 2) AS ventas
  FROM pedidos
  GROUP BY mes
),
con_anterior AS (      -- paso 2: lag() trae la fila previa
  SELECT mes, ventas,
         lag(ventas) OVER (ORDER BY mes) AS mes_anterior
  FROM ventas_mes
)
SELECT mes, ventas, mes_anterior,  -- paso 3: la variación
       round(100 * (ventas / mes_anterior - 1), 1)
         AS variacion_pct
FROM con_anterior
ORDER BY mes;`,
        },
        {
          id: 'marco', titulo: 'El marco de la ventana: acumulado y media móvil',
          nota: 'ROWS BETWEEN 2 PRECEDING AND CURRENT ROW mira la fila actual y las dos anteriores. El acumulado se reinicia cada año porque la ventana está particionada por año. Prueba 5 PRECEDING: la media se vuelve más suave.',
          sql: `-- ¿Cómo van las ventas del año, mes a mes?
WITH ventas_mes AS (
  SELECT date_trunc('month', fecha)::DATE AS mes,
         round(sum(total), 2) AS ventas
  FROM pedidos
  GROUP BY mes
)
SELECT mes, ventas,
       -- acumulado: se reinicia cada año (PARTITION BY)
       round(sum(ventas) OVER (PARTITION BY year(mes)
                               ORDER BY mes), 2)
         AS acumulado_anio,
       -- media móvil: este mes y los dos anteriores
       round(avg(ventas) OVER (ORDER BY mes
               ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2)
         AS media_movil_3m
FROM ventas_mes
ORDER BY mes;`,
        },
        {
          id: 'qualify', titulo: 'El último pedido de cada cliente (QUALIFY)',
          nota: 'QUALIFY filtra por el resultado de una ventana sin necesidad de una CTE. Es el patrón para deduplicar o quedarse con el estado más reciente. Prueba ORDER BY fecha (sin DESC): ahora sale el primer pedido.',
          sql: `-- ¿Cuál fue el último pedido de cada cliente?
SELECT cliente_id, pedido_id, fecha, total
FROM pedidos
-- QUALIFY filtra por el resultado de una ventana
QUALIFY row_number() OVER (PARTITION BY cliente_id
                           ORDER BY fecha DESC) = 1
ORDER BY cliente_id
LIMIT 15;`,
        },
        {
          id: 'recurrencia', titulo: '¿Cada cuánto vuelve un cliente?',
          nota: 'La diferencia entre cada pedido y el anterior del mismo cliente. Compara el promedio con la mediana: si difieren mucho, unos pocos valores extremos mueven el promedio.',
          sql: `-- ¿Cuántos días pasan entre dos pedidos de un cliente?
WITH con_anterior AS (  -- paso 1: fecha del pedido previo
  SELECT cliente_id, fecha,
         lag(fecha) OVER (PARTITION BY cliente_id
                          ORDER BY fecha) AS fecha_anterior
  FROM pedidos
),
intervalos AS (         -- paso 2: los días entre los dos
  SELECT date_diff('day', fecha_anterior, fecha) AS dias
  FROM con_anterior
  WHERE fecha_anterior IS NOT NULL  -- el 1.º no tiene
)
SELECT round(avg(dias), 1) AS dias_promedio,
       median(dias)        AS dias_mediana,
       count(*)            AS intervalos
FROM intervalos;`,
        },
        {
          id: 'explain', titulo: 'Optimizar es leer menos: el plan',
          nota: 'Busca en el plan las columnas que se leen (Projections) y dónde se aplica el filtro (Filters). Leer menos columnas y menos filas es la optimización más importante.',
          sql: `-- ¿Qué columnas y qué filas lee el motor para responder?
EXPLAIN
SELECT canal, sum(total) AS ventas
FROM pedidos
WHERE fecha >= TIMESTAMP '2025-12-01'
GROUP BY canal;`,
        },
      ],
    },
    {
      titulo: 'Tema 2 · ETL, ELT y pipelines',
      ejemplos: [
        {
          id: 'crudo', titulo: 'El crudo, tal como llegó',
          nota: 'En ELT primero se carga el crudo y después se transforma dentro del motor. Lo primero es medir qué tan sucio llegó.',
          sql: `-- ¿Qué tan sucio llegó el lote?
SELECT count(*) AS filas,
       count(*) - count(DISTINCT pedido_id) AS repetidas,
       count(*) FILTER (WHERE cliente_id IS NULL)
         AS sin_cliente,
       count(*) FILTER (WHERE total < 0) AS total_negativo,
       count(*) FILTER (
         WHERE canal NOT IN ('tienda', 'app', 'web')
       ) AS canal_raro
FROM crudo_pedidos;`,
        },
        {
          id: 'transformar', titulo: 'Transformar: quitar repetidas, limpiar y explicar cada rechazo',
          nota: 'Ninguna fila desaparece sin motivo: o se acepta, o se rechaza con una razón escrita. « WEB» con espacio se corrige; un total negativo se rechaza.',
          sql: `-- ¿Cuántas filas se aceptan y por qué se rechazan?
CREATE OR REPLACE TABLE etapa AS
WITH sin_repetir AS (    -- paso 1: una fila por pedido
  SELECT *
  FROM crudo_pedidos
  QUALIFY row_number() OVER (PARTITION BY pedido_id
                             ORDER BY fecha) = 1
)
-- paso 2: limpiar y escribir el motivo de cada rechazo
SELECT pedido_id, cliente_id, producto_id,
       CAST(fecha AS TIMESTAMP) AS fecha,  -- texto → fecha
       lower(trim(canal))       AS canal,  -- ' WEB' → 'web'
       cantidad, total,
       CASE WHEN cliente_id IS NULL THEN 'sin cliente'
            WHEN total < 0 THEN 'total negativo'
       END AS motivo_rechazo              -- NULL = aceptada
FROM sin_repetir;

-- paso 3: contar cada resultado
SELECT coalesce(motivo_rechazo, 'aceptada') AS resultado,
       count(*) AS filas
FROM etapa
GROUP BY resultado
ORDER BY filas DESC;`,
        },
        {
          id: 'cuadre', titulo: '¿Cuadran las cuentas?',
          nota: 'La prueba más simple y la más importante de un pipeline: cada fila que entró está explicada. La columna cuadra debe decir true.',
          sql: `-- ¿Cada fila que entró está explicada?
WITH conteos AS (
  SELECT
    (SELECT count(*) FROM crudo_pedidos) AS entran,
    (SELECT count(*) - count(DISTINCT pedido_id)
     FROM crudo_pedidos) AS repetidas,
    (SELECT count(*) FROM etapa
     WHERE motivo_rechazo IS NOT NULL) AS rechazadas,
    (SELECT count(*) FROM etapa
     WHERE motivo_rechazo IS NULL) AS aceptadas
)
SELECT *,
       entran = aceptadas + repetidas + rechazadas AS cuadra
FROM conteos;`,
        },
        {
          id: 'calidad', titulo: 'Pruebas de calidad, una por fila',
          nota: 'Así se ven las pruebas de dbt por dentro: cada prueba cuenta las filas que la incumplen. Cero fallas = pasa. Prueba: cambia FROM etapa por FROM crudo_pedidos en el paso limpio y mira qué pruebas fallan.',
          sql: `-- ¿La tabla limpia pasa las cuatro pruebas de calidad?
WITH limpio AS (
  SELECT * FROM etapa WHERE motivo_rechazo IS NULL
)
-- cada prueba cuenta las filas que la incumplen
SELECT 'pedido_id es único' AS prueba,
       count(*) - count(DISTINCT pedido_id) AS fallas
FROM limpio
UNION ALL
SELECT 'pedido_id no es nulo',
       count(*) FILTER (WHERE pedido_id IS NULL)
FROM limpio
UNION ALL
SELECT 'canal en (tienda, app, web)',
       count(*) FILTER (
         WHERE canal NOT IN ('tienda', 'app', 'web'))
FROM limpio
UNION ALL
SELECT 'total no negativo',
       count(*) FILTER (WHERE total < 0)
FROM limpio;`,
        },
        {
          id: 'ingenua', titulo: 'Carga ingenua: correrla dos veces duplica',
          nota: 'Nada falla, no hay ningún error… y las ventas se duplicaron. Por eso no basta con que el pipeline «corra».',
          sql: `-- ¿Qué pasa si la carga se ejecuta dos veces?
CREATE OR REPLACE TABLE ventas_ingenua AS
SELECT * EXCLUDE (motivo_rechazo)
FROM etapa
WHERE false;            -- vacía, con las mismas columnas

-- corrida 1
INSERT INTO ventas_ingenua
SELECT * EXCLUDE (motivo_rechazo)
FROM etapa
WHERE motivo_rechazo IS NULL;

-- corrida 2: alguien la repitió
INSERT INTO ventas_ingenua
SELECT * EXCLUDE (motivo_rechazo)
FROM etapa
WHERE motivo_rechazo IS NULL;

SELECT count(*) AS filas, round(sum(total), 2) AS ventas
FROM ventas_ingenua;`,
        },
        {
          id: 'idempotente', titulo: 'Carga idempotente: insertar o actualizar por clave',
          nota: 'Con clave primaria y ON CONFLICT, la segunda corrida actualiza en lugar de duplicar. Idempotente: correrlo una o diez veces deja lo mismo.',
          sql: `-- ¿Y si la carga inserta o actualiza según la clave?
CREATE OR REPLACE TABLE ventas (
  pedido_id BIGINT PRIMARY KEY,  -- la clave de cada pedido
  cliente_id BIGINT, producto_id BIGINT, fecha TIMESTAMP,
  canal VARCHAR, cantidad INTEGER, total DOUBLE
);

-- corrida 1
INSERT INTO ventas
SELECT * EXCLUDE (motivo_rechazo)
FROM etapa
WHERE motivo_rechazo IS NULL
ON CONFLICT (pedido_id) DO UPDATE     -- si ya existe,
  SET total = excluded.total,         -- se actualiza
      canal = excluded.canal;

-- corrida 2: la misma sentencia
INSERT INTO ventas
SELECT * EXCLUDE (motivo_rechazo)
FROM etapa
WHERE motivo_rechazo IS NULL
ON CONFLICT (pedido_id) DO UPDATE
  SET total = excluded.total,
      canal = excluded.canal;

SELECT count(*) AS filas, round(sum(total), 2) AS ventas
FROM ventas;`,
        },
        {
          id: 'merge', titulo: 'Un lote que llega tarde: MERGE',
          nota: 'MERGE decide fila por fila: si la clave existe, actualiza; si no, inserta. 5 correcciones y 5 pedidos nuevos: la tabla crece en 5, no en 10.',
          sql: `-- Llega un lote tarde: ¿cuánto crece la tabla con MERGE?
CREATE OR REPLACE TABLE ventas AS
SELECT * EXCLUDE (motivo_rechazo)
FROM etapa
WHERE motivo_rechazo IS NULL;

-- el lote tarde: 5 pedidos corregidos y 5 pedidos nuevos
CREATE OR REPLACE TABLE lote_tarde AS
SELECT pedido_id, cliente_id, producto_id, fecha, canal,
       cantidad, round(total * 1.10, 2) AS total
FROM ventas
WHERE pedido_id <= 5                  -- 5 corregidos
UNION ALL
SELECT pedido_id + 900000, cliente_id, producto_id, fecha,
       canal, cantidad, total
FROM ventas
WHERE pedido_id BETWEEN 6 AND 10;     -- 5 nuevos

-- si la clave existe, actualiza; si no, inserta
MERGE INTO ventas v
USING lote_tarde l ON v.pedido_id = l.pedido_id
WHEN MATCHED THEN UPDATE SET total = l.total
WHEN NOT MATCHED THEN INSERT VALUES (
  l.pedido_id, l.cliente_id, l.producto_id, l.fecha,
  l.canal, l.cantidad, l.total);

SELECT (SELECT count(*) FROM etapa
        WHERE motivo_rechazo IS NULL) AS antes,
       count(*) AS despues
FROM ventas;`,
        },
      ],
    },
  ],
};

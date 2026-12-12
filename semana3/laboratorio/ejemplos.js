// Laboratorio SQL · Semana 3. Catálogo, clasificación, linaje, contratos y tablas correctas a la fecha.
// Los datos personales de clientes_contacto son inventados: nombres, correos y cédulas ficticios.
window.LAB = {
  semana: 3,
  titulo: '¿Quién responde por este dato?',
  setup: `
CREATE OR REPLACE TABLE clientes_contacto AS
SELECT c.cliente_id,
       ['Ana','Luis','María','Carlos','Lucía','Jorge','Sofía','Diego','Paola','Andrés','Gabriela','Pedro'][1 + (hash(c.cliente_id * 59) % 12)::INTEGER]
       || ' ' || ['Mora','Vera','Paredes','Cevallos','Torres','Andrade','Pazmiño','Salazar','Ortiz','Chávez'][1 + (hash(c.cliente_id * 61) % 10)::INTEGER] AS nombre,
       'cliente' || c.cliente_id || '@correo-ficticio.ec' AS correo,
       '09' || lpad((hash(c.cliente_id * 67) % 100000000)::VARCHAR, 8, '0') AS telefono,
       lpad((hash(c.cliente_id * 71) % 10000000000)::VARCHAR, 10, '0') AS cedula,
       DATE '1960-01-01' + (hash(c.cliente_id * 73) % 16000)::INTEGER AS fecha_nacimiento,
       ['F','M'][1 + (hash(c.cliente_id * 79) % 2)::INTEGER] AS sexo,
       c.ciudad
FROM clientes c;
CREATE OR REPLACE TABLE linaje (origen VARCHAR, destino VARCHAR, proceso VARCHAR);
INSERT INTO linaje VALUES
  ('pos_tiendas.csv',    'crudo_pedidos',  'ingesta diaria'),
  ('app_eventos.json',   'crudo_pedidos',  'ingesta diaria'),
  ('crm_clientes',       'crudo_clientes', 'ingesta diaria'),
  ('crudo_pedidos',      'plata_pedidos',  'limpieza y deduplicación'),
  ('crudo_clientes',     'plata_clientes', 'limpieza'),
  ('plata_pedidos',      'fact_ventas',    'modelado'),
  ('plata_clientes',     'dim_cliente',    'modelado'),
  ('catalogo_productos', 'dim_producto',   'modelado'),
  ('fact_ventas',        'oro_ventas_mes', 'agregación'),
  ('dim_cliente',        'oro_ventas_mes', 'agregación'),
  ('dim_producto',       'oro_ventas_mes', 'agregación'),
  ('oro_ventas_mes',     'tablero_ventas', 'publicación');
CREATE OR REPLACE TABLE historial_precios AS
SELECT producto_id, DATE '2024-01-01' AS desde, round(precio * 0.90, 2) AS precio FROM productos
UNION ALL SELECT producto_id, DATE '2025-01-01', round(precio * 0.95, 2) FROM productos
UNION ALL SELECT producto_id, DATE '2025-07-01', precio FROM productos;`,
  tablas: [
    { nombre: 'pedidos · clientes · productos', filas: '60 000 · 2 000 · 60', desc: 'Los datos base de Tiendas Killa.', cols: 'pedido_id, cliente_id, producto_id, fecha, canal, cantidad, total · ciudad · categoria, precio' },
    { nombre: 'clientes_contacto', filas: '2 000', desc: 'Datos personales ficticios: hay que clasificarlos y protegerlos.', cols: 'cliente_id, nombre, correo, telefono, cedula, fecha_nacimiento, sexo, ciudad' },
    { nombre: 'linaje', filas: '12', desc: 'De qué tabla sale cada tabla, y con qué proceso.', cols: 'origen, destino, proceso' },
    { nombre: 'historial_precios', filas: '180', desc: 'Precio de cada producto y desde cuándo rige.', cols: 'producto_id, desde, precio' },
  ],
  grupos: [
    {
      titulo: 'Tema 1 · Catálogo, clasificación y linaje',
      ejemplos: [
        {
          id: 'catalogo', titulo: 'El catálogo: qué tablas y columnas existen',
          nota: 'Todo motor guarda metadatos sobre sí mismo. Un catálogo empieza aquí: nombres, tipos y dónde está cada columna.',
          sql: `-- ¿Qué tablas y columnas hay en la base?
SELECT table_name  AS tabla,
       column_name AS columna,
       data_type   AS tipo
FROM information_schema.columns
WHERE table_schema = 'main'
ORDER BY table_name, ordinal_position;`,
        },
        {
          id: 'perfil', titulo: 'Perfilar una tabla en una línea',
          nota: 'SUMMARIZE calcula mínimos, máximos, nulos y valores distintos de cada columna. Es lo primero que se mira antes de escribir un contrato.',
          sql: `-- ¿Cómo es cada columna de pedidos?
-- (mínimo, máximo, nulos, valores distintos…)
SUMMARIZE pedidos;`,
        },
        {
          id: 'clasificar', titulo: 'Clasificar columnas sensibles mirando los valores',
          nota: 'No basta con el nombre de la columna: se revisan los valores. Un correo, un teléfono o una cédula se reconocen por su forma. ¿Qué columna falta marcar como sensible aunque no tenga una forma especial?',
          sql: `-- ¿Qué columnas tienen datos personales?
-- Se mira la forma de los VALORES, no el nombre.

-- paso 1: una muestra de 300 filas, todo como texto
WITH muestra AS (
  SELECT COLUMNS(*)::VARCHAR
  FROM clientes_contacto
  LIMIT 300
),
-- paso 2: una fila por cada (columna, valor)
largo AS (
  UNPIVOT muestra
  ON COLUMNS(*) INTO NAME columna VALUE valor
),
-- paso 3: ¿qué forma tiene cada valor?
formas AS (
  SELECT columna,
    regexp_matches(valor,
      '^[a-z0-9._-]+@[a-z0-9.-]+[.][a-z]+$') AS es_correo,
    regexp_matches(valor, '^09[0-9]{8}$') AS es_celular,
    regexp_matches(valor, '^[0-9]{10}$') AS es_10_digitos
  FROM largo
),
-- paso 4: qué porcentaje de valores tiene cada forma
porcentajes AS (
  SELECT columna,
    round(100.0 * avg(es_correo::INTEGER)) AS pct_correo,
    round(100.0 * avg(es_celular::INTEGER)) AS pct_celular,
    round(100.0 * avg(es_10_digitos::INTEGER))
      AS pct_10_digitos
  FROM formas
  GROUP BY columna
)
-- paso 5: más del 80 % con una forma → SENSIBLE
SELECT *,
  CASE WHEN pct_correo > 80 OR pct_celular > 80
         OR pct_10_digitos > 80 THEN 'SENSIBLE'
       ELSE 'revisar' END AS clasificacion
FROM porcentajes
ORDER BY clasificacion, columna;`,
        },
        {
          id: 'proteger', titulo: 'Seudonimizar y enmascarar',
          nota: 'El seudónimo permite unir tablas sin mostrar la cédula, pero quien tenga la «sal» puede rehacerlo: según la LOPDP sigue siendo dato personal. Enmascarar sirve para mostrar, no para proteger del todo.',
          sql: `-- ¿Cómo mostrar clientes sin exponer sus datos?
CREATE OR REPLACE VIEW clientes_publico AS
SELECT
  -- seudónimo: el mismo cliente, siempre el mismo código
  md5(cedula || 'sal-secreta-del-equipo')
    AS cliente_seudonimo,
  -- enmascarar: solo la primera letra del correo
  regexp_replace(correo, '^(.).*@', '\\1***@')
    AS correo_enmascarado,
  -- enmascarar: solo los dos últimos dígitos
  '09******' || right(telefono, 2) AS telefono_enmascarado,
  -- generalizar: el año en vez de la fecha exacta
  year(fecha_nacimiento) AS anio_nacimiento,
  ciudad
FROM clientes_contacto;

SELECT * FROM clientes_publico LIMIT 8;`,
        },
        {
          id: 'unicos', titulo: '¿Quitar el nombre basta? Personas únicas',
          nota: 'Sin nombre ni cédula, ¿cuántas personas siguen siendo únicas por ciudad, fecha de nacimiento y sexo? Con la fecha exacta, casi todas. Con solo el año, muchas menos: generalizar protege.',
          sql: `-- Sin nombre ni cédula, ¿quién sigue siendo único?
WITH grupos AS (
  -- cuántas personas comparten ciudad, nacimiento y sexo
  SELECT
    count(*) OVER (
      PARTITION BY ciudad, fecha_nacimiento, sexo
    ) AS con_fecha_exacta,
    count(*) OVER (
      PARTITION BY ciudad, year(fecha_nacimiento), sexo
    ) AS con_solo_anio
  FROM clientes_contacto
)
-- % de personas que están solas en su grupo (únicas)
SELECT
  round(100.0 * avg((con_fecha_exacta = 1)::INTEGER), 1)
    AS pct_unicos_fecha_exacta,
  round(100.0 * avg((con_solo_anio = 1)::INTEGER), 1)
    AS pct_unicos_solo_anio
FROM grupos;`,
        },
        {
          id: 'linaje', titulo: '¿De dónde salió el número del tablero? (linaje)',
          nota: 'Una CTE recursiva recorre el linaje hacia atrás, nivel por nivel, desde el tablero hasta los archivos de origen.',
          sql: `-- ¿De qué tablas y archivos sale el tablero?
WITH RECURSIVE hacia_atras AS (
  -- punto de partida: lo que alimenta al tablero
  SELECT origen, destino, proceso, 1 AS nivel
  FROM linaje
  WHERE destino = 'tablero_ventas'
  UNION ALL
  -- un paso más atrás: lo que alimenta a lo ya encontrado
  SELECT l.origen, l.destino, l.proceso, h.nivel + 1
  FROM linaje l
  JOIN hacia_atras h ON l.destino = h.origen
)
SELECT nivel, origen, destino, proceso
FROM hacia_atras
ORDER BY nivel, origen;`,
        },
        {
          id: 'impacto', titulo: 'Si cambia la fuente, ¿qué se rompe? (impacto)',
          nota: 'El mismo linaje, recorrido hacia adelante: todo lo que depende de crudo_pedidos. Es la lista de tablas que hay que revisar antes de cambiar una columna.',
          sql: `-- Si cambia crudo_pedidos, ¿qué hay que revisar?
WITH RECURSIVE hacia_adelante AS (
  -- punto de partida: lo que se construye con ella
  SELECT destino AS afectada, 1 AS nivel
  FROM linaje
  WHERE origen = 'crudo_pedidos'
  UNION ALL
  -- un paso más adelante
  SELECT l.destino, h.nivel + 1
  FROM linaje l
  JOIN hacia_adelante h ON l.origen = h.afectada
)
SELECT DISTINCT nivel, afectada
FROM hacia_adelante
ORDER BY nivel;`,
        },
      ],
    },
    {
      titulo: 'Tema 2 · Contratos y datos correctos a la fecha',
      ejemplos: [
        {
          id: 'contrato', titulo: 'Un contrato de datos, verificado con SQL',
          nota: 'Las mismas promesas del contrato de las slides: clave única, valores permitidos, rango, volumen y frescura. La frescura se mide contra un «ahora» fijo (1 de enero de 2026, 12:00) para que todos vean lo mismo.',
          sql: `-- ¿Cumple pedidos las promesas de su contrato?
-- Una fila por promesa; cada una es un conteo.
SELECT 'pedido_id es único' AS regla,
       (SELECT count(*) - count(DISTINCT pedido_id)
        FROM pedidos) = 0 AS cumple
UNION ALL
SELECT 'canal en (tienda, app, web)',
       (SELECT count(*) FROM pedidos
        WHERE canal NOT IN ('tienda', 'app', 'web')) = 0
UNION ALL
SELECT 'total entre 0 y 1 000',
       (SELECT count(*) FROM pedidos
        WHERE total NOT BETWEEN 0 AND 1000) = 0
UNION ALL
SELECT 'al menos 40 000 filas',
       (SELECT count(*) FROM pedidos) >= 40000
UNION ALL
-- frescura, medida contra un «ahora» fijo
SELECT 'último dato hace menos de 36 h',
       (SELECT TIMESTAMP '2026-01-01 12:00' - max(fecha)
        FROM pedidos) <= INTERVAL 36 HOUR;`,
        },
        {
          id: 'romper', titulo: 'Romper el contrato: la fuente cambia en silencio',
          nota: 'Desde el 15 de diciembre la fuente manda el total en centavos. Nada falla al cargar, pero el número de diciembre se dispara. El contrato lo detecta en la regla de rango.',
          sql: `-- Si la fuente manda centavos, ¿lo detecta el contrato?
-- Desde el 15 de diciembre, el total llega × 100
CREATE OR REPLACE TABLE pedidos_v2 AS
SELECT * REPLACE (
  CASE WHEN fecha >= TIMESTAMP '2025-12-15'
       THEN total * 100
       ELSE total END AS total
)
FROM pedidos;

-- diciembre, antes y después del cambio
SELECT 'antes del cambio' AS version,
       round(sum(total), 2) AS ventas_dic_2025,
       count(*) FILTER (WHERE total NOT BETWEEN 0 AND 1000)
         AS fuera_de_rango
FROM pedidos
WHERE fecha >= TIMESTAMP '2025-12-01'
UNION ALL
SELECT 'después del cambio',
       round(sum(total), 2),
       count(*) FILTER (WHERE total NOT BETWEEN 0 AND 1000)
FROM pedidos_v2
WHERE fecha >= TIMESTAMP '2025-12-01';`,
        },
        {
          id: 'fuga', titulo: 'Fuga temporal: usar lo que todavía no había pasado',
          nota: 'Una tabla para decidir el 1 de diciembre solo puede usar lo ocurrido antes. Si el gasto se calcula con todos los datos, el de muchos clientes incluye compras que todavía no habían pasado: la tabla se ve mejor en la revisión de lo que será en el uso real.',
          sql: `-- Para decidir el 1 de diciembre: ¿cuántos clientes
-- tienen un gasto con compras que aún no ocurrían?
WITH con_fuga AS (      -- usa TODO, también diciembre
  SELECT cliente_id, sum(total) AS gasto
  FROM pedidos
  GROUP BY cliente_id
),
sin_fuga AS (           -- solo lo ocurrido antes del corte
  SELECT cliente_id, sum(total) AS gasto
  FROM pedidos
  WHERE fecha < TIMESTAMP '2025-12-01'
  GROUP BY cliente_id
)
SELECT
  count(*) FILTER (WHERE c.gasto > coalesce(s.gasto, 0))
    AS clientes_con_gasto_inflado,
  count(*) AS clientes,
  round(sum(c.gasto) - sum(coalesce(s.gasto, 0)), 2)
    AS gasto_que_aun_no_habia_ocurrido
FROM con_fuga c
LEFT JOIN sin_fuga s USING (cliente_id);`,
        },
        {
          id: 'asof', titulo: 'El precio vigente ese día (ASOF JOIN)',
          nota: 'ASOF JOIN une cada pedido con la versión del precio más reciente que ya regía en su fecha. Es la forma correcta de unir con una historia: nunca con el valor de hoy.',
          sql: `-- ¿Qué precio regía el día de cada pedido?
SELECT p.pedido_id,
       p.fecha::DATE AS fecha,
       p.producto_id,
       h.desde  AS precio_rige_desde,
       h.precio AS precio_vigente
FROM pedidos p
-- la versión del precio más reciente que ya regía
ASOF JOIN historial_precios h
  ON p.producto_id = h.producto_id
 AND p.fecha >= h.desde
WHERE p.producto_id = 1         -- un solo producto
  AND p.pedido_id % 400 = 0     -- y una muestra de pedidos
ORDER BY p.fecha;`,
        },
      ],
    },
  ],
};

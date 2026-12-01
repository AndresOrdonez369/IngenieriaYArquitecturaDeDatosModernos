# Test Semana 1 · Ingeniería y automatización de datos

Banco de 18 preguntas, 2 puntos cada una. El test toma 10 al azar (20 puntos). Solo para el docente.

**1. ¿Cuál es la diferencia esencial entre `GROUP BY` y una función ventana?**
- La ventana solo funciona con columnas de fecha u hora
- `GROUP BY` no admite funciones de agregación como `sum`
- **[correcta]** `GROUP BY` deja una fila por grupo; la ventana conserva todas
- La ventana ordena la tabla de forma permanente en el disco duro

_Retroalimentación:_ Idea clave 1: una ventana calcula sin colapsar filas.

**2. En `sum(total) OVER (PARTITION BY ciudad ORDER BY fecha)`, ¿qué hace `PARTITION BY ciudad`?**
- **[correcta]** Hace que el cálculo vuelva a empezar en cada ciudad
- Elimina las ciudades repetidas antes de sumar los totales
- Crea una carpeta por ciudad en el disco
- Ordena el resultado final de la consulta por ciudad

_Retroalimentación:_ La partición define los grupos dentro de los cuales se calcula la ventana. No guarda nada en disco ni ordena el resultado.

**3. Una tabla tiene las ventas mensuales de Loja: enero 50, febrero 80, marzo 60. ¿Qué devuelve `lag(ventas) OVER (ORDER BY mes)` en la fila de marzo?**
- 60
- 50
- NULL
- **[correcta]** 80

_Retroalimentación:_ `lag` trae el valor de la fila anterior según el orden: la de febrero, 80.

**4. Con los mismos datos (enero 50, febrero 80, marzo 60), ¿qué devuelve en marzo `sum(ventas) OVER (ORDER BY mes ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)`?**
- 60
- **[correcta]** 190
- 140
- 130

_Retroalimentación:_ El marco va desde el inicio hasta la fila actual: 50 + 80 + 60 = 190.

**5. Hay 4 regiones y quieres los 2 vendedores con más ventas de `cada` región. ¿Qué construcción lo resuelve?**
- `ORDER BY ventas DESC LIMIT 2` sobre toda la tabla de ventas, sin agrupar
- **[correcta]** `row_number() OVER (PARTITION BY region …)` en una CTE y filtrar afuera
- `GROUP BY region` con `max(ventas)` y después un `LIMIT 2`
- `WHERE row_number() <= 2` directamente en la consulta principal

_Retroalimentación:_ `LIMIT 2` devuelve dos filas en total; `max` devuelve una por región y sin el vendedor; el `WHERE` se evalúa antes que las ventanas.

**6. ¿Qué describe mejor a una CTE (`WITH nombre AS (…)`)?**
- Una tabla que queda guardada en la base de datos para otras consultas
- Un índice que acelera la consulta sobre la tabla original
- Una copia de seguridad de la tabla antes de modificarla
- **[correcta]** Un resultado intermedio con nombre que dura lo que dura la consulta

_Retroalimentación:_ Idea clave 2: una consulta por pasos con nombre.

**7. Reescribir una consulta con CTE en lugar de subconsultas anidadas garantiza que se ejecute más rápido.**
- Respuesta: Falso

_Retroalimentación:_ Falso. La ventaja segura es de lectura y mantenimiento. Un motor moderno suele producir un plan parecido; la velocidad hay que medirla.

**8. Una consulta usa 4 de las 60 columnas de una tabla de 500 millones de filas. ¿Por qué suele ser mucho más rápida sobre Parquet que sobre CSV?**
- **[correcta]** Porque Parquet guarda por columnas y solo se leen las 4 necesarias
- Porque Parquet guarda menos filas que el CSV al comprimir los datos
- Porque el formato CSV no admite filtros sobre las columnas
- Porque Parquet crea índices automáticamente sobre todas las columnas

_Retroalimentación:_ Idea clave 3: optimizar es leer menos. En CSV hay que recorrer las 60 columnas de cada fila.

**9. En el plan de ejecución, la caja de lectura muestra `Projections: canal, total` y `Filters: fecha >= 2025-12-01`. ¿Qué indica?**
- Que se leyó la tabla completa y el filtro se aplicó al final del plan
- Que la consulta falló al leer la columna de fecha
- **[correcta]** Que se leyeron solo esas columnas y se filtró al leer
- Que el resultado final quedó ordenado por canal y por total

_Retroalimentación:_ Proyección de columnas y filtro empujado a la lectura: las dos señales de que el motor leyó menos.

**10. Tienes tres años de pedidos y casi todas las consultas filtran por mes. ¿Qué columna conviene usar para particionar los archivos?**
- **[correcta]** El mes de la fecha
- `pedido_id`
- `total`
- `cliente_id`

_Retroalimentación:_ Se particiona por columnas con pocos valores distintos que aparecen en los filtros. Un identificador produciría millones de archivos diminutos.

**11. ¿En qué se diferencian ETL y ELT?**
- En el lenguaje de programación que usa cada una para transformar
- En que ELT carga los datos crudos y nunca los transforma
- En que ETL solo sirve para archivos CSV y ELT para bases de datos
- **[correcta]** En dónde se transforma: antes de cargar o dentro del destino

_Retroalimentación:_ Idea clave 4. El resultado puede ser el mismo; cambia dónde se trabaja y qué se conserva.

**12. Una organización maneja historias clínicas y no puede permitir que los datos identificables lleguen sin anonimizar al almacén analítico. ¿Qué enfoque encaja mejor y por qué?**
- ELT, porque es el enfoque más moderno y lo usa la industria
- **[correcta]** ETL, porque hay que anonimizar antes de cargar
- ELT, porque el crudo siempre debe guardarse en el destino
- Ninguno: los datos sensibles no se pueden analizar

_Retroalimentación:_ Cuando el dato crudo no debe llegar al destino, se transforma antes de cargar. Elegir depende de las restricciones, no de la moda.

**13. Entran 20 000 filas a un pipeline. Se detectan 500 filas repetidas y se rechazan 300 por distintos motivos. La tabla limpia tiene 19 100 filas. ¿Qué concluyes?**
- La cuenta cierra: todas las filas están explicadas
- Sobran 100 filas que el pipeline duplicó
- **[correcta]** Faltan 100 filas por explicar: se pierden datos
- No se puede saber sin abrir los datos uno por uno

_Retroalimentación:_ 20 000 − 500 − 300 = 19 200. Hay 100 filas que desaparecieron sin explicación.

**14. Un pedido tiene un `producto_id` que no aparece en la tabla `productos`. ¿Qué familia de chequeo de calidad lo detecta?**
- Unicidad de la clave
- Completitud de los campos
- Validez del formato
- **[correcta]** Integridad referencial

_Retroalimentación:_ La clave existe, pero no apunta a ninguna fila de la otra tabla.

**15. ¿Cuál de estas cargas es idempotente?**
- **[correcta]** Insertar por clave y actualizar si la clave ya existe
- `INSERT INTO ventas SELECT * FROM limpio`
- Añadir las filas al final de un archivo CSV cada noche
- Sumar el total del día al valor acumulado que ya estaba guardado

_Retroalimentación:_ Idea clave 5. Las otras tres dejan un resultado distinto cada vez que se repiten.

**16. Un pipeline con carga por `INSERT` simple falló después de cargar la mitad de las filas, y el orquestador lo reintentó con éxito. ¿Cómo queda la tabla?**
- Correcta: el reintento completa lo que faltaba
- Vacía
- **[correcta]** Con la primera mitad de las filas duplicada
- Con la mitad de las filas

_Retroalimentación:_ El reintento vuelve a insertar todo. Por eso reintentar solo es seguro si la tarea es idempotente.

**17. En un DAG, `validar` depende de `extraer`, y `cargar` depende de `validar`. Si `validar` falla definitivamente, ¿qué ocurre?**
- `cargar` se ejecuta con los datos sin validar
- **[correcta]** `cargar` se omite
- `extraer` se deshace
- El DAG vuelve a empezar indefinidamente

_Retroalimentación:_ Regla 3 de todo orquestador: lo que depende de una tarea fallida no corre.

**18. La fuente renombró una columna sin avisar y la tarea de validación falla las tres veces con el mismo mensaje. ¿Cuál es la mejor lectura?**
- **[correcta]** Fallo permanente: detenerse, avisar y dejar intacta la tabla final
- Hay que aumentar el número de reintentos hasta que pase
- Hay que desactivar la validación para que el pipeline termine
- Es un fallo pasajero de la red y se resolverá solo en la próxima corrida

_Retroalimentación:_ Los reintentos sirven para fallos pasajeros. Un error que se repite idéntico no se arregla repitiendo.

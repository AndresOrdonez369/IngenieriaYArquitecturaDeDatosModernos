# Test Semana 2 · Procesamiento distribuido y arquitecturas analíticas

Banco de 20 preguntas, 2 puntos cada una. El test toma 10 al azar (20 puntos). Solo para el docente.

**1. En una aplicación de Spark, ¿qué hace el `driver`?**
- **[correcta]** Arma el plan, reparte las tareas y junta los resultados
- Procesa las particiones más grandes del DataFrame
- Guarda los datos intermedios en el disco local
- Comprime los archivos Parquet antes de escribirlos al lago

_Retroalimentación:_ Idea clave 1. El driver planifica y coordina; los ejecutores procesan las particiones.

**2. Un DataFrame tiene 8 particiones y Spark dispone de 4 ejecutores libres. ¿Cuántas tareas crea un `filter` y cuántas corren a la vez como máximo?**
- 4 tareas; 4 a la vez
- 1 tarea; 1 a la vez
- **[correcta]** 8 tareas; 4 a la vez
- 8 tareas; 8 a la vez

_Retroalimentación:_ Una tarea por partición. Con 4 ejecutores, 4 corren en paralelo y las otras 4 esperan su turno.

**3. ¿Cuál de estas operaciones es una `acción` en Spark?**
- `filter`
- **[correcta]** `count`
- `groupBy`
- `withColumn`

_Retroalimentación:_ Idea clave 2. `count` pide un resultado y dispara la ejecución; las otras tres solo describen.

**4. Construir cuatro transformaciones sobre tres millones de filas tardó 96 ms y la acción final 1 666 ms. ¿Qué explica la diferencia?**
- Las transformaciones usan un algoritmo más rápido que la acción
- La acción tuvo que esperar a que la red se liberara
- El resultado de las transformaciones ya estaba en caché
- **[correcta]** Las transformaciones solo describen; la acción hace el trabajo

_Retroalimentación:_ Spark es perezoso: anota el pedido completo y solo trabaja cuando una acción lo pide.

**5. Si se ejecutan dos acciones seguidas sobre el mismo DataFrame sin usar `cache()`, Spark reutiliza automáticamente el resultado de la primera.**
- Respuesta: Falso

_Retroalimentación:_ Falso. Cada acción vuelve a ejecutar el plan completo. Para guardar un resultado intermedio hay que pedirlo con `cache()`.

**6. Escribes una unión y después un filtro por fecha, pero en el plan físico el `Filter` aparece debajo de la unión, junto a la lectura. ¿Qué ocurrió?**
- El plan se lee de arriba hacia abajo y el filtro va al final
- **[correcta]** El optimizador movió el filtro para unir menos filas
- Spark ignoró el filtro
- Spark ejecutó la consulta dos veces

_Retroalimentación:_ Como Spark ve el trabajo completo antes de empezar, su optimizador (Catalyst) lo reordena. El plan se lee de abajo hacia arriba.

**7. ¿Cuál de estas operaciones es una transformación `estrecha` (no necesita filas de otras particiones)?**
- `groupBy`
- `join` entre dos tablas grandes
- **[correcta]** `select`
- `orderBy`

_Retroalimentación:_ Elegir columnas se hace partición por partición. Las otras tres obligan a barajar filas.

**8. ¿Qué indica la palabra `Exchange` en un plan físico de Spark?**
- **[correcta]** Que se intercambian filas entre particiones (shuffle)
- Que se cambia el formato de los archivos de entrada
- Que se cambió el esquema de la tabla durante la lectura
- Que la tabla pequeña se copió a todos los ejecutores

_Retroalimentación:_ Idea clave 3. Cada `Exchange` es un shuffle: lo más costoso del trabajo.

**9. Un `groupBy` que produce 20 000 grupos tarda 175 ms con 8 particiones de shuffle y 6 092 ms con 2 000. ¿Por qué?**
- Con 2 000 particiones se leen más datos desde el disco
- Con 8 particiones se pierde precisión en la suma de los grupos
- El número de particiones no afecta el tiempo: fue la red
- **[correcta]** Con 2 000 hay miles de tareas diminutas y pesa coordinarlas

_Retroalimentación:_ Ni muy pocas ni demasiadas: el número de particiones debe corresponder al tamaño de los datos. La ejecución adaptativa ayuda a corregirlo.

**10. Se unen 3 000 000 de pedidos con 20 000 clientes. ¿Por qué Spark suele elegir un `BroadcastHashJoin`?**
- Porque ordena las dos tablas por la clave antes de unirlas
- Porque comprime la tabla grande para enviarla por la red
- **[correcta]** Porque envía la pequeña a cada ejecutor y no baraja la grande
- Porque Spark no admite otros tipos de unión con tablas grandes

_Retroalimentación:_ Con broadcast, cada partición de pedidos se une localmente. Sin él, Spark baraja y ordena las dos tablas (`SortMergeJoin`).

**11. Siete de las ocho tareas de un trabajo terminan en segundos y la octava tarda minutos. ¿Cuál es la causa más probable?**
- Falta de memoria en el driver al juntar los resultados
- **[correcta]** Sesgo: una clave concentra muchas filas en una partición
- Hay demasiados ejecutores compitiendo por los mismos núcleos
- El formato Parquet de los archivos es lento para leer

_Retroalimentación:_ El trabajo tarda lo que tarde la partición más grande. Conviene revisar la distribución de la clave con un `groupBy().count()` ordenado.

**12. ¿En qué se diferencian un almacén de datos y un lago de datos en el manejo del esquema?**
- El almacén no tiene esquema
- El lago lo impone al escribir; el almacén, al leer
- Ninguno de los dos usa esquema
- **[correcta]** El almacén lo impone al escribir; el lago, al leer

_Retroalimentación:_ Idea clave 4. Por eso un almacén siempre está listo para SQL y un lago acepta cualquier archivo.

**13. Un proceso que reescribía diciembre en una carpeta de archivos Parquet se cayó a la mitad. ¿Qué ve quien consulta diciembre en ese momento?**
- **[correcta]** Solo una parte de las filas, sin ningún aviso
- Un error de lectura que impide abrir la carpeta
- Los datos anteriores intactos, como si nada hubiera pasado
- Las filas duplicadas entre la versión vieja y la nueva

_Retroalimentación:_ Una carpeta de archivos no tiene transacciones: el lector toma lo que encuentre. En el NB04, la mitad de diciembre.

**14. ¿Qué añade un formato de tabla como Delta Lake a una carpeta de archivos Parquet?**
- Una compresión más fuerte que la de Parquet estándar
- La conversión automática de los datos a CSV para poder leerlos
- **[correcta]** Un registro de qué archivos forman la tabla en cada versión
- Un clúster propio para procesar la tabla en paralelo

_Retroalimentación:_ Con el registro hay escrituras completas o nulas, versiones, esquema vigilado y actualización de filas. Lago + formato de tabla = lakehouse.

**15. Un informe publicado el lunes daba un número y hoy la tabla Delta da otro porque llegó un lote tarde. ¿Cómo se reproduce el número del lunes?**
- Volviendo a cargar los archivos del lunes desde la fuente
- **[correcta]** Leyendo la versión anterior de la tabla (viaje en el tiempo)
- Borrando el lote que llegó tarde y recalculando el número
- No es posible: el número del lunes se perdió al actualizar la tabla

_Retroalimentación:_ Cada escritura crea una versión. `DeltaTable(ruta, version=0)` o `versionAsOf` en Spark.

**16. En la arquitectura medallón, ¿qué capa contiene el dato limpio, sin repetidos y con tipos, pero todavía no modelado para el negocio?**
- Bronce
- Oro
- Ninguna
- **[correcta]** Plata

_Retroalimentación:_ Bronce es el crudo tal como llegó; plata, el limpio; oro, el modelado para las preguntas del negocio.

**17. En un modelo estrella de ventas, ¿qué columnas van en la tabla de hechos?**
- **[correcta]** Las medidas (cantidad, total) y las claves de las dimensiones
- El nombre, la ciudad y el correo electrónico de cada cliente que compró
- La categoría y el precio de lista de cada producto vendido
- El día de la semana, el mes y el trimestre de cada venta

_Retroalimentación:_ Idea clave 5. Los hechos guardan lo que pasó y se mide; el contexto descriptivo va en las dimensiones.

**18. La tabla de hechos se resume por día y producto. ¿Cuál de estas preguntas deja de poder responderse?**
- Ventas por mes
- Ventas por categoría
- **[correcta]** Ventas por canal
- Ventas del año

_Retroalimentación:_ El canal no está en la tabla resumida: lo que se resume no se recupera. Por eso los hechos se guardan en la granularidad más fina disponible.

**19. Un cliente se muda de ciudad y se quiere que los informes del semestre pasado sigan atribuyendo sus compras a la ciudad anterior. ¿Qué tratamiento de la dimensión corresponde?**
- Tipo 1: sobrescribir la ciudad con el valor nuevo
- Borrar al cliente y crearlo de nuevo con otra clave
- No cambiar nada en la dimensión hasta fin de año
- **[correcta]** Tipo 2: una versión nueva con fechas de vigencia

_Retroalimentación:_ El tipo 2 conserva la historia: cada venta se une con la versión vigente ese día. El tipo 1 movería toda su historia a la ciudad nueva.

**20. Después de construir la tabla de hechos con uniones a las dimensiones, tiene más filas que la tabla de origen. ¿Qué es lo más probable?**
- Es normal: las uniones con dimensiones siempre añaden filas
- **[correcta]** Una dimensión tiene claves repetidas y cada hecho se multiplicó
- El formato Delta duplica las filas al escribir la tabla
- Faltan particiones en la tabla de hechos para repartir las filas

_Retroalimentación:_ Si la clave de una dimensión no es única, cada fila de hechos se une con varias. El número crece sin ningún error: hay que cuadrar filas después de cada unión.

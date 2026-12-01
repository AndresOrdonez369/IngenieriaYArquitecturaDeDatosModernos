# Plan del curso · Ingeniería y Arquitectura de Datos Modernas

UIDE / EIG Campus · Metodología PBL · Docente: Andrés Ordóñez-Bolaños
Sesiones: sábados 5, 12 y 19 de diciembre de 2026, 08:00–11:30 (Teams) · 3 sesiones × 3,5 h = 10,5 h
Estado: **plan para aprobar** (nada producido todavía). Elaborado el 30-nov-2026.

---

## 0. Lo que asumo y lo que falta confirmar

| # | Tema | Asumo | Confirmar con |
|---|---|---|---|
| 1 | Programa y cohorte | Maestría en Ciencia de Datos y Máquinas de Aprendizaje (mención IA), cohorte nov-2025, mismos grupos de NNDL | Tutora |
| 2 | Evaluación | Igual a NNDL: test 20 · tendencia 10 · práctico 70 por semana; final grupal 100; 26,66 % ×3 + 20 % | Coordinación |
| 3 | Calendario PBL | Clase 1: mié 2 – mar 8 dic · Clase 2: mié 9 – mar 15 dic · Clase 3: mié 16 – mar 22 dic · Cierre: 23–29 dic (cae en Navidad) | Cronograma docente |
| 4 | Horas y créditos del sílabo | No los tengo (el PDF es el de NNDL: 20 h docencia, 6 sesiones). Aquí solo hay 3 sesiones | Coordinación |
| 5 | Sesión de viernes | No hay; solo sábados | Tutora |
| 6 | Test y encuesta | Los creo yo (banco QTI + 5 preguntas por lectura) salvo que coordinación ya los tenga | Coordinación |
| 7 | Herramientas | Todo en Google Colab gratis (DuckDB, PySpark, Delta Lake). Azure/Purview y Fabric solo como demostración del docente | Tú |

**Límites del curso (columna «no debe cruzarse»):** no se entrenan modelos predictivos, ni ML, ni DL, ni despliegue de IA, ni MLOps, ni arquitecturas de LLM. La fila «Servicios cloud orientados a ciencia de datos…» pertenece a la asignatura siguiente (Cloud Computing): aquí la nube aparece solo como el lugar donde vive la arquitectura. El tema «arquitecturas orientadas a ciencia de datos e IA» se trata **desde el lado de los datos**: se llega hasta la tabla lista para analítica; no se entrena nada.

---

## 1. Arquitectura pedagógica

**Pregunta guía de todo el curso: «¿Confiarías en este número?»**
Todo informe, tablero o modelo termina en un número que alguien usa para decidir. El curso enseña a construir, escalar y gobernar el camino que produce ese número.

| Semana | La pregunta de la semana | Capa del proyecto | Entregable (70) |
|---|---|---|---|
| 1 · 5 dic | ¿De dónde sale el número? | Consultas analíticas + pipeline idempotente | «¿Confiarías en este número? Un pipeline para los datos de su proyecto» |
| 2 · 12 dic | ¿Seguiría saliendo con 100 veces más datos? | Spark + lago por capas + modelo estrella | «¿Aguantaría cien veces más datos?» |
| 3 · 19 dic | ¿Quién responde por él? | Arquitectura, catálogo, linaje, contrato de datos | «¿Quién responde por este dato?» |
| Cierre | Versión final | Las tres entregas corregidas + matriz de cambios | «¿Confiarías en este número? La versión final» (100) |

**Caso de clase (hilo de los seis notebooks):** una cadena ficticia de tiendas en Ecuador con pedidos, clientes, productos y pagos, generada para el curso con suciedad realista (duplicados, nulos, registros que llegan tarde, un cambio de esquema). Para la demostración de escala en la Semana 2 se usa además un dataset público en Parquet (candidato: viajes de taxi de NYC TLC; verificar tamaño y licencia al construir).

**Los entregables se hacen sobre el dataset del proyecto de titulación de cada grupo.** Si el dataset es pequeño, en la Semana 2 se replica con un factor de escala declarado.

**Hábitos que se repiten y se califican:**
1. Bitácora de predicciones antes de ejecutar (filas, tiempo, tamaño).
2. Correr dos veces: el resultado debe ser el mismo (idempotencia).
3. Contar filas antes y después de cada paso; toda fila que desaparece se explica.
4. Medir antes de optimizar: tiempo y plan de ejecución, antes y después.
5. Cada cifra del informe sale de una salida del Colab.
6. Describir los cambios con su tamaño real («se eliminaron 312 de 48 500 filas»).

**Herramientas (decisión revisada el 30-nov):** el laboratorio sigue en Colab porque con 3,5 h por sesión no hay tiempo para crear cuentas ni instalar nada, pero cada herramienta se presenta junto a su equivalente en la industria (tabla en la portada de la web):

| Para qué | En clase | En la industria |
|---|---|---|
| SQL analítico | DuckDB | Snowflake, BigQuery, Databricks SQL, Microsoft Fabric |
| La T de ELT | SQL por pasos con pruebas; lectura de un modelo y pruebas de dbt | dbt |
| Orquestación | Mini-orquestador en Python; lectura de un DAG de Airflow | Airflow, Dagster, Prefect |
| Procesamiento distribuido | PySpark local | Spark en Databricks, Fabric, EMR, Dataproc |
| Almacenamiento | Parquet y Delta Lake (mención de Iceberg) | Lakehouse en la nube |
| Gobierno | Catálogo, linaje y contrato hechos a mano; recorrido por Purview | Microsoft Purview, Unity Catalog, DataHub |

Demostración opcional del docente en S2: el mismo notebook en Databricks Free Edition, para que vean un clúster y la interfaz de Spark reales.

Orquestación: un mini-DAG en Python dentro del notebook y lectura comentada de un DAG de Airflow (no se instala Airflow). Demostración opcional: Databricks Free Edition y recorrido por Microsoft Purview (verificar disponibilidad y nombres actuales antes de la clase: «Azure Purview» hoy se llama Microsoft Purview; «Data Fabric» es el concepto de arquitectura y no debe confundirse con el producto Microsoft Fabric).

---

## 2. Plantilla de cada sesión (08:00–11:30)

| Hora | Min | Bloque |
|---|---|---|
| 08:00 | 15 | Verificar grabación · pre-quiz (8 preguntas) · recorderis de la semana anterior |
| 08:15 | 45 | Tema 1: necesidad → idea → ejemplo con números → código explicado |
| 09:00 | 40 | Práctica en clase: notebook del Tema 1 (predecir, ejecutar, explicar) |
| 09:40 | 15 | Descanso |
| 09:55 | 40 | Tema 2 |
| 10:35 | 35 | Práctica en clase: notebook del Tema 2 |
| 11:10 | 10 | El entregable de la semana y la lectura de tendencia · salas por grupo si alcanza |
| 11:20 | 10 | Quiz final (10 preguntas) · «lo que te llevas hoy» · cerrar reunión para todos |

Con una sola sesión por semana no hay margen: las slides deben ser cortas (máximo 30 por semana) y lo que no alcance pasa al recorderis de la semana siguiente.

---

## 3. Semana 1 · sábado 5 de diciembre — Ingeniería y automatización de datos

**Frase de la semana:** «Un número es tan confiable como el camino que lo produjo.»

**Las cinco ideas clave**
1. **Una ventana calcula sin colapsar filas.** `GROUP BY` resume; `OVER (PARTITION BY … ORDER BY …)` agrega y conserva el detalle.
2. **Una CTE convierte una consulta en pasos con nombre.** Legibilidad primero; subconsulta correlacionada vs CTE.
3. **Optimizar es leer menos.** Formato columnar, filtros tempranos, poda de particiones; el plan (`EXPLAIN`) dice qué hizo el motor.
4. **ETL y ELT se diferencian en dónde ocurre la transformación.** Almacenamiento barato y motores potentes movieron la T al destino.
5. **Un pipeline confiable es idempotente y es un grafo.** Correrlo dos veces no duplica nada; las tareas tienen dependencias, reintentos y horario.

**Tema 1 · SQL avanzado y procesamiento analítico (45 + 40 min)**
- OLTP vs OLAP: por qué la base que registra ventas no es la que las analiza (filas vs columnas).
- Subconsultas, CTE encadenadas y CTE recursiva (solo mención).
- Funciones ventana: `ROW_NUMBER`, `RANK`, `LAG/LEAD`, acumulados y medias móviles, marcos (`ROWS BETWEEN`). Usos: deduplicar, último estado, cohortes, variación mes a mes.
- Optimización: leer el plan, seleccionar columnas, filtrar antes de unir, Parquet vs CSV, estadísticas y particiones.
- **NB01 «Preguntas que un GROUP BY no responde»** (DuckDB): top-N por grupo, cliente recurrente, variación contra el mes anterior; misma consulta sobre CSV y sobre Parquet, con tiempo y plan.

**Tema 2 · ETL, ELT y pipelines de datos (40 + 35 min)**
- Extraer, transformar, cargar: ETL clásico vs ELT; cuándo sigue teniendo sentido cada uno.
- Carga completa vs incremental; marca de agua; datos que llegan tarde; `MERGE`/upsert.
- Calidad como paso del pipeline: unicidad, nulos, rangos, integridad referencial, conteo de filas.
- Automatización y orquestación básica: DAG, dependencias, reintentos, programación, registro. Lectura comentada de un DAG de Airflow.
- **NB02 «Tu primer pipeline: de crudo a confiable»**: extraer tres archivos sucios → validar → transformar → cargar; correrlo dos veces; romperlo a propósito (llega un lote duplicado) y ver qué chequeo lo detiene; el mismo flujo como mini-DAG.

**Entregable S1 (70) · «¿Confiarías en este número? Un pipeline para los datos de su proyecto»**
| Parte | Qué hacen | Pts |
|---|---|---|
| 1 | Fuentes, pregunta analítica del proyecto y el número que quieren poder defender | 8 |
| 2 | Perfilado + cinco consultas analíticas (al menos 2 CTE y 3 ventanas), cada una con su lectura | 16 |
| 3 | Optimización medida: una consulta antes y después (tiempo y plan) | 10 |
| 4 | Pipeline ETL o ELT (justificar cuál) con cuatro chequeos de calidad y conteo de filas por paso | 20 |
| 5 | Automatización: diagrama del DAG + prueba de la doble corrida | 8 |
| 6 | Veredicto: ¿confiarían hoy en el número? Qué falta | 4 |
| — | Bitácora (mínimo 3 predicciones) | 4 |

---

## 4. Semana 2 · sábado 12 de diciembre — Procesamiento distribuido y arquitecturas analíticas

**Frase de la semana:** «Cuando los datos no caben en una máquina, se reparte el trabajo; cuando no caben en una tabla, se diseña dónde viven.»

**Las cinco ideas clave**
1. **Dividir y repartir.** Un driver planifica; los ejecutores trabajan sobre particiones.
2. **Spark es perezoso.** Una transformación describe; una acción ejecuta. El plan se optimiza antes de correr.
3. **Mover datos entre máquinas es lo caro.** Transformaciones estrechas vs anchas; el *shuffle*; el sesgo de particiones.
4. **Lago, almacén y lakehouse responden distinto a «¿cuándo se impone el esquema?».** Esquema al leer vs al escribir; formato abierto con transacciones.
5. **Se modela para la pregunta.** Hechos y dimensiones; capas bronce, plata y oro; la granularidad se decide primero.

**Tema 1 · Procesamiento distribuido con Apache Spark**
- De una máquina a un clúster: por qué nació MapReduce y qué mejoró Spark (memoria, API única).
- Arquitectura: driver, ejecutores, gestor de clúster; job, stage, task.
- DataFrame API y Spark SQL; evaluación perezosa; Catalyst en una frase.
- Transformaciones (`select`, `filter`, `withColumn`, `groupBy`, `join`) y acciones (`count`, `show`, `write`); estrechas vs anchas; `repartition` vs `coalesce`; caché.
- **NB03 «Spark por dentro: perezoso y en paralelo»**: el pipeline de la S1 reescrito en PySpark; diez transformaciones que tardan 0 s y una acción que tarda todo; `explain()`; experimento con 1, 4 y 64 particiones; un join con sesgo.

**Tema 2 · Arquitecturas modernas de almacenamiento analítico**
- Data warehouse, data lake y lakehouse: qué problema resolvió cada uno y qué problema creó.
- Parquet por dentro (columnas, compresión, estadísticas) y particionado de carpetas; el problema de los archivos pequeños.
- Tablas transaccionales sobre el lago (Delta Lake): ACID, evolución de esquema, viaje en el tiempo.
- Arquitectura medallón (bronce → plata → oro).
- Modelado dimensional: tabla de hechos, dimensiones, granularidad, esquema estrella vs copo de nieve, dimensiones que cambian lentamente (tipo 1 y 2); tabla ancha desnormalizada como alternativa.
- **NB04 «Del lago al modelo estrella»**: escribir bronce/plata/oro en Parquet particionado y en Delta; un `MERGE` y un viaje en el tiempo; construir el modelo estrella de los pedidos y responder tres preguntas de negocio con y sin él.

**Entregable S2 (70) · «¿Aguantaría cien veces más datos?»**
| Parte | Qué hacen | Pts |
|---|---|---|
| 1 | Punto de partida: el pipeline de la S1 con lo corregido | 6 |
| 2 | El pipeline en PySpark: transformaciones, acciones y lectura del plan | 16 |
| 3 | Experimento controlado: una sola perilla (particiones o formato), datos ×1, ×10 y ×100, tiempos en tabla | 12 |
| 4 | Diseño del almacenamiento: capas, formato, particionado y por qué (con una alternativa descartada) | 14 |
| 5 | Modelo estrella de su proyecto: granularidad, hechos, dimensiones y tres consultas | 12 |
| 6 | Veredicto: qué se rompería primero al crecer | 4 |
| — | Bitácora | 6 |

---

## 5. Semana 3 · sábado 19 de diciembre — Arquitecturas modernas para sistemas analíticos e inteligentes

**Frase de la semana:** «Una arquitectura es un conjunto de decisiones con costo; el gobierno es saber quién responde por cada una.»

**Las cinco ideas clave**
1. **Los metadatos son el producto.** El catálogo responde qué datos hay, de quién son y si se pueden usar.
2. **El linaje permite seguir un número hasta su origen** y saber qué se rompe si cambia una columna.
3. **Data fabric teje con metadatos; data mesh reparte la responsabilidad por dominios.** No son excluyentes.
4. **Un contrato de datos es una promesa que se prueba.** Esquema, calidad y frescura verificados en cada corrida.
5. **Cada consumidor pide una arquitectura distinta.** Latencia, volumen y costo deciden entre lote y flujo; un sistema inteligente necesita además datos correctos «a la fecha».

**Tema 1 · Arquitecturas modernas de datos: fabric, integración y gobierno**
- De los silos al data fabric: metadatos activos, integración y virtualización; interoperabilidad con formatos y catálogos abiertos.
- Data mesh en diez minutos: dominios, dato como producto, plataforma de autoservicio, gobierno federado.
- Gobierno de datos distribuidos: catálogo, glosario, clasificación de datos sensibles, linaje, políticas de acceso. Recorrido guiado por Microsoft Purview (mapa de datos, clasificación, linaje).
- Marco legal breve: Ley Orgánica de Protección de Datos Personales del Ecuador (verificar estado y reglamento vigentes antes de la clase).
- **NB05 «¿De dónde salió este número?»**: construir un mini-catálogo y el grafo de linaje del pipeline del curso; clasificar columnas sensibles; escribir un contrato de datos y ver cómo falla cuando el origen cambia el esquema.

**Tema 2 · Ingeniería de datos para sistemas analíticos e inteligentes**
- Gestión y flujo de datos: lote, micro-lote y flujo continuo; arquitecturas lambda y kappa a nivel conceptual; captura de cambios (CDC).
- Quién consume: tablero, analista, científico de datos, aplicación. Requisitos de latencia, frescura y costo.
- Arquitecturas escalables orientadas a ciencia de datos e IA, **solo la parte de datos**: tablas listas para analítica, corrección a la fecha (*point-in-time*) y fuga temporal, reproducibilidad con versiones de tabla.
- Decidir y documentar: registro de decisiones de arquitectura (contexto, opciones, decisión, costo).
- **NB06 «Datos listos para ciencia de datos»**: el mismo cálculo en lote e incremental; una tabla de características con y sin fuga temporal (cuánto cambia el número); reproducir un resultado de «ayer» con viaje en el tiempo. No se entrena ningún modelo.

**Entregable S3 (70) · «¿Quién responde por este dato?»**
| Parte | Qué hacen | Pts |
|---|---|---|
| 1 | Punto de partida: lo construido en S1 y S2, corregido | 6 |
| 2 | Diagrama de la arquitectura completa del proyecto + tres decisiones, cada una con la alternativa descartada y su costo | 16 |
| 3 | Catálogo, clasificación de datos sensibles y linaje de **un** número, de la fuente al informe | 14 |
| 4 | Contrato de datos con pruebas; romperlo a propósito y mostrar qué lo detecta | 12 |
| 5 | Tabla lista para analítica o IA, sin fuga temporal (sin entrenar modelos) | 10 |
| 6 | Veredicto con cinco preguntas: ¿es correcto? ¿es repetible? ¿escala? ¿se puede rastrear? ¿quién responde? | 6 |
| — | Bitácora | 6 |

**Entrega final (100):** recopilación de las tres entregas corregidas. Matriz de cambios 20 · S1 corregida 20 · S2 corregida 20 · S3 corregida 20 · cierre (tabla del recorrido + veredicto final) 15 · forma 5.

---

## 6. Lecturas de tendencia y encuestas (lo primero que pide coordinación)

Cada lectura es propia, 1 200–1 800 palabras, APA 7, con fuentes de los últimos 6–12 meses **verificadas en la web al redactarla** (aquí no se cita ninguna cifra todavía). Estructura: por qué importa esta semana · contexto · la tendencia con datos · casos (uno de Latinoamérica si existe) · tensiones · conexión con el proyecto de titulación · para profundizar · referencias.

### Lectura 1 · «¿Murió el ETL?»
**Tesis:** el orden de las letras cambió (ELT), la transformación se volvió código versionado en SQL y, para muchos volúmenes, una sola máquina con un motor analítico moderno alcanza. Tensión: simplicidad contra control de costos y calidad.
**Fuentes a buscar:** informes del estado de la ingeniería de datos, documentación y blogs técnicos de motores analíticos embebidos y de herramientas de transformación como código, un caso regional.

**Encuesta 1**
1. En su trabajo o proyecto, ¿dónde ocurre hoy la mayor parte de la transformación de datos?
   a) En hojas de cálculo o scripts sueltos · b) Antes de cargar (ETL) · c) Dentro del almacén o lago (ELT) · d) No lo sé con certeza
2. ¿Qué lenguaje usa más para preparar datos?
   a) SQL · b) Python (pandas) · c) Herramienta visual sin código · d) Hojas de cálculo
3. Para el volumen de datos de su proyecto de titulación, ¿qué necesita en realidad?
   a) Una sola máquina basta · b) Una sola máquina con un motor analítico · c) Un clúster · d) Aún no lo he medido
4. ¿Cuál es el mayor riesgo de un pipeline que «funciona» pero nadie revisa?
   a) Duplicar datos · b) Perder filas en silencio · c) Costos que crecen · d) Depender de una sola persona
5. Después de la lectura, ¿qué haría primero en su proyecto?
   a) Versionar las transformaciones · b) Añadir chequeos de calidad · c) Automatizar la ejecución · d) Medir tiempos y costos

### Lectura 2 · «¿Lago, almacén o lakehouse? La disputa por los formatos abiertos de tabla»
**Tesis:** la frontera entre lago y almacén se borró con los formatos de tabla abiertos; hoy la competencia está en el catálogo y en la interoperabilidad. Tensión: apertura real contra dependencia de un proveedor.
**Fuentes a buscar:** el artículo original del lakehouse (Armbrust et al., CIDR 2021) como contexto, anuncios y documentación recientes sobre formatos de tabla y catálogos abiertos, comparativas independientes.

**Encuesta 2**
1. ¿Dónde viven hoy los datos de su organización o proyecto?
   a) Archivos en carpetas compartidas · b) Base de datos transaccional · c) Almacén de datos · d) Lago o lakehouse
2. Al elegir dónde guardar datos analíticos, ¿qué pesa más para usted?
   a) Costo · b) Velocidad de consulta · c) No depender de un proveedor · d) Facilidad para el equipo
3. ¿Qué característica del lakehouse le resulta más útil para su proyecto?
   a) Transacciones sobre archivos · b) Viaje en el tiempo · c) Evolución de esquema · d) Un solo lugar para BI y ciencia de datos
4. Con cien veces más datos, ¿qué cree que fallaría primero en su proyecto?
   a) El tiempo de las consultas · b) La memoria de la máquina · c) El costo · d) La organización de los archivos
5. ¿Cómo modelaría los datos de su proyecto para analizarlos?
   a) Modelo estrella · b) Una tabla ancha · c) Capas bronce, plata y oro · d) Todavía no lo he decidido

### Lectura 3 · «¿Data fabric o data mesh? Quién responde por los datos cuando la IA los consume»
**Tesis:** el cuello de botella dejó de ser el cómputo y pasó a ser la confianza: catálogo, linaje, contratos y protección de datos personales. Tensión: gobierno central contra autonomía de los equipos.
**Fuentes a buscar:** informes recientes de gobierno de datos, documentación de Microsoft Purview, textos de referencia de data mesh, y el marco ecuatoriano de protección de datos personales (verificar vigencia).

**Encuesta 3**
1. Si mañana cambia una columna en la fuente de sus datos, ¿cómo se enteraría?
   a) Me avisan antes · b) Falla el pipeline · c) Lo noto cuando el informe sale raro · d) Probablemente no me entero
2. ¿Quién responde hoy por la calidad de los datos de su proyecto?
   a) Quien los produce · b) Quien los usa · c) Un equipo de datos · d) Nadie en particular
3. ¿Qué modelo encaja mejor con su organización?
   a) Gobierno centralizado · b) Data fabric (integración por metadatos) · c) Data mesh (dominios responsables) · d) Una combinación
4. ¿Qué es lo primero que documentaría de sus datos?
   a) De dónde vienen (linaje) · b) Qué significa cada campo · c) Qué datos son sensibles · d) Quién es el responsable
5. Con todo lo construido en el curso, ¿confiaría hoy en el número principal de su proyecto?
   a) Sí · b) Sí, con condiciones · c) Todavía no · d) No sabría demostrarlo

**Video de conclusiones (1–3 min por semana):** se escribe cuando me pases los resultados de cada encuesta; la pregunta 5 de cada una conecta con el entregable de esa semana.

---

## 7. Test de cada semana (20 pts)

Diez preguntas de 2 puntos, tomadas de un banco de 16–20; 30 % recordar, 50 % aplicar o analizar (leer una consulta, un plan o un diagrama), 20 % evaluar. Se entregan como paquete QTI para importar en Canvas. Si coordinación ya tiene banco, lo reviso pregunta por pregunta.

- **S1:** ventana vs agregación, resultado de una CTE, lectura de un plan, ETL vs ELT, idempotencia, DAG.
- **S2:** driver y ejecutores, transformación vs acción, estrecha vs ancha, lago/almacén/lakehouse, granularidad y modelo estrella.
- **S3:** catálogo y linaje, fabric vs mesh, contrato de datos, lote vs flujo, fuga temporal.

---

## 8. Sílabo (se genera con el formato SAIC del PDF de NNDL)

| Campo | Contenido |
|---|---|
| Asignatura | Ingeniería y Arquitectura de Datos Modernas |
| Objetivo | Aplicar técnicas modernas de ingeniería y arquitectura de datos para integrar, transformar y gestionar grandes volúmenes de información en entornos analíticos escalables |
| Docente | Andrés Ordóñez-Bolaños, MSc en Ciencias de la Computación (reemplaza los datos heredados del docente anterior) |
| Sesiones y horario | 3 · sábados de 08:00 a 11:30 |
| Horas, créditos, código, PAO, cohorte | **Pendiente de coordinación** |
| Prerrequisitos | Ninguno (confirmar) |
| Herramientas | Python, SQL (DuckDB), Apache Spark (PySpark), Delta Lake, Google Colab; demostración de Microsoft Purview |

**Resultados de aprendizaje.** Al finalizar, el estudiante podrá:
1. Escribir y optimizar consultas analíticas con subconsultas, CTE y funciones ventana.
2. Diseñar, automatizar y orquestar pipelines ETL y ELT idempotentes con controles de calidad.
3. Procesar datos en paralelo con Apache Spark y explicar su plan de ejecución.
4. Diseñar y modelar almacenamiento analítico (lago, almacén, lakehouse; modelo dimensional).
5. Proponer y justificar una arquitectura de datos gobernada, con catálogo, linaje y contrato de datos, que sirva a sistemas analíticos e inteligentes.

**Contenidos por semana:** unidad, tema y contenidos mínimos tal como están en la matriz de coordinación (secciones 3, 4 y 5 de este plan); actividad calificada por semana: test, encuesta de tendencia, componente práctico aplicado al proyecto de titulación.

**Competencias transversales:** comunicación (informe práctico) · ética (datos personales y gobierno, Semana 3) · identidad cultural (casos y datos del contexto local) · investigación e innovación (decisiones de arquitectura justificadas) · pensamiento crítico (veredicto con evidencia).

**Evaluación:** tres semanas de 26,66 % (test 20, tendencias 10, práctico 70) y entrega final grupal 20 %.

**Bibliografía básica**
- Reis, J., & Housley, M. (2022). *Fundamentals of data engineering*. O'Reilly Media.
- Kleppmann, M. (2017). *Designing data-intensive applications*. O'Reilly Media.
- Kimball, R., & Ross, M. (2013). *The data warehouse toolkit* (3.ª ed.). Wiley.
- Damji, J. S., Wenig, B., Das, T., & Lee, D. (2020). *Learning Spark* (2.ª ed.). O'Reilly Media.

**Bibliografía complementaria**
- Zaharia, M., et al. (2016). Apache Spark: A unified engine for big data processing. *Communications of the ACM, 59*(11), 56–65.
- Armbrust, M., Ghodsi, A., Xin, R., & Zaharia, M. (2021). Lakehouse: A new generation of open platforms that unify data warehousing and advanced analytics. *CIDR 2021*.
- Dehghani, Z. (2022). *Data mesh: Delivering data-driven value at scale*. O'Reilly Media.
- Documentación oficial de Apache Spark, Delta Lake, DuckDB y Microsoft Purview (URL y fecha de consulta se verifican al generar el documento).

Formato de salida: .docx con la estructura del PDF (encabezado SAIC, datos informativos, tabla de contenidos por semana, competencias, evaluación, bibliografía, firmas) y PDF. Necesito la plantilla .docx si existe; si no, la reconstruyo.

---

## 9. La web del curso

**Infraestructura:** repositorio público nuevo (propuesta: `datosModernos`), sitio estático sin build, desplegado en Vercel. Material docente en `_docente/` fuera del repositorio. Sin commit ni push hasta que lo pidas.

```
index.html                  portada del curso + Semana 1
quiz/                       ?pre y ?final
guia/                       guía de estudio
docencia/slides/            slides interactivas
material/                   lectura de tendencia (PDF)
proyectos/                  NB01, NB02
datos/                      archivos pequeños del caso de clase
semana2/  semana3/          misma estructura
_docente/ (local, no se sube)   generador de datos, solucionarios, banco de test, sílabo
```

**Página de cada semana (en este orden):** kicker y frase de la semana → docente y fecha de la sesión → los cuatro pasos (pre-quiz, proyectos en clase, repaso, quiz final) → recorderis → las dos preguntas de la semana → tarjetas de los notebooks con resultados numéricos reales → cómo abrir un notebook en Colab → material de apoyo → pie con créditos de los datos.

**Piezas propias de este curso (lo que la hace distinta a la de NNDL)**
- **Mapa de la arquitectura que crece:** un diagrama fijo en la portada (fuentes → ingesta → bronce → plata → oro → consumo, con gobierno encima) que cada semana enciende una zona. Es el índice visual del curso.
- **Widgets en las slides:**
  - S1: una ventana que se desliza sobre una tabla y muestra el marco y el resultado fila por fila; un DAG donde se hace fallar una tarea y se ve el reintento.
  - S2: un deslizador de particiones que reparte filas entre ejecutores; un botón «acción» que dispara el plan perezoso; un shuffle animado.
  - S3: un grafo de linaje donde se pulsa una columna y se ilumina todo lo que depende de ella; un contrato de datos que se rompe al cambiar el esquema.
- **Analogías de base:** la cocina de un restaurante (ingredientes crudos, preparación, plato servido) para bronce/plata/oro; cajeros de un supermercado para particiones; la trazabilidad de un producto de exportación para el linaje.
- **Línea de tiempo:** SQL (años setenta), almacén de datos, MapReduce, Spark, lago, lakehouse, mesh y fabric; cada hito con el problema que resolvió.

**Notebooks:** completos y ejecutados; cada sección con la idea, el código explicado, «antes de ejecutar», «qué deberías ver» y preguntas con respuesta desplegable; unos 2 minutos de ejecución en Colab gratis; sección «si algo falla» (instalación de Java/PySpark, memoria).

**Quiz:** la misma app de NNDL (modo proyector, código de resultado), con 8 preguntas de entrada y 10 de salida por semana.

---

## 10. Orden de producción

La primera clase es en cinco días.

| Cuándo | Qué |
|---|---|
| Lun 30 nov – mar 1 dic | Tres lecturas de tendencia (PDF) con sus encuestas · sílabo (.docx y PDF) → a coordinación |
| Mar 1 – mié 2 dic | Generador de datos del caso · NB01 y NB02 ejecutados · entregable S1 (PDF EIG) · test S1 |
| Jue 3 – vie 4 dic | Web: portada + Semana 1 (página, quiz, slides, guía) · ensayo de tiempos |
| Sáb 5 dic | Clase 1 |
| Dom 6 – vie 11 dic | Paquete de la Semana 2 · speech de la encuesta 1 · calificación S1 desde el mar 8 |
| Sáb 12 dic | Clase 2 |
| Dom 13 – vie 18 dic | Paquete de la Semana 3 · enunciado de la entrega final · calificación S2 |
| Sáb 19 dic | Clase 3 |
| 20 – 29 dic | Calificación S3 y final · seguimiento del sílabo · cierre con la tutora |

## 11. Riesgos

- **Una sola sesión por semana:** el material autónomo (guía y notebooks) carga más peso que en NNDL; las slides se recortan.
- **PySpark en Colab:** la instalación puede fallar; cada notebook lleva una celda de verificación y las salidas ya ejecutadas.
- **Purview necesita suscripción de Azure:** se muestra como recorrido del docente; la práctica de gobierno se hace con herramientas abiertas en Colab.
- **Cierre en Navidad:** fijar con la tutora la fecha de la entrega final antes del 5 de diciembre.
- **Cruce con otras asignaturas:** nada de entrenar modelos; la nube y MLOps quedan para los cursos siguientes.

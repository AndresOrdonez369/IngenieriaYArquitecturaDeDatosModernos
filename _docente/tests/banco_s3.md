# Test Semana 3 · Arquitecturas modernas para sistemas analíticos e inteligentes

Banco de 20 preguntas, 2 puntos cada una. El test toma 10 al azar (20 puntos). Solo para el docente.

**1. En un catálogo de datos, ¿cuál de estos es un metadato de negocio, que solo puede escribir una persona?**
- **[correcta]** El responsable de la tabla y su descripción
- El número de filas de cada tabla
- El tipo de dato de cada columna
- La fecha y hora de la última actualización de la tabla

_Retroalimentación:_ Idea clave 1. Filas, tipos y fechas los recoge un escáner en cada corrida; el significado y el responsable solo los sabe quien conoce el negocio.

**2. En el NB05, buscar «email» en el catálogo devolvió tres tablas, y una de ellas estaba en la capa oro y la usaba Marketing. ¿Qué revela eso?**
- Que el catálogo duplicó la columna al indexar las tres capas
- Que la capa oro está mal particionada y repite columnas de plata
- Que Marketing tiene permisos de administración sobre todo el catálogo
- **[correcta]** Que un dato personal viajó hasta oro sin que nadie lo decidiera

_Retroalimentación:_ El catálogo hace visible lo que el pipeline hizo: el correo se arrastró de la tabla cruda a plata y a oro. Ese hallazgo motiva la clasificación y el linaje.

**3. En el NB05, la regla «10 dígitos» marcó como cédula el 100 % de los números de factura; la regla con dígito verificador, el 1 %. ¿Qué aporta la regla fuerte?**
- Detecta cédulas que la regla de 10 dígitos dejaba pasar
- Hace que el escaneo de las columnas sea más rápido
- **[correcta]** Evita falsas alarmas con números del mismo formato
- Cifra automáticamente las cédulas que encuentra

_Retroalimentación:_ Idea clave 1. El patrón solo mira la forma; la validación mira si el número puede ser una cédula. El 1 % restante pasa por azar.

**4. El linaje hacia atrás muestra que el número del tablero depende de tres tablas y no de la tabla de clientes. ¿Qué se puede concluir?**
- La tabla de clientes ya no se usa y se puede borrar
- **[correcta]** Un cambio en la tabla de clientes no altera ese número
- La consulta del tablero se puede acelerar quitando una unión
- Las tres tablas de origen deben cifrarse antes de publicarse

_Retroalimentación:_ Idea clave 2. Hacia atrás se responde de dónde viene un número: qué revisar cuando sale raro y qué no hace falta revisar.

**5. El equipo dueño de la fuente de clientes anuncia un cambio. ¿Qué responde el análisis de impacto (linaje hacia adelante)?**
- De qué sistemas de origen vienen los datos de clientes
- Cuántas filas y columnas tiene hoy la tabla de clientes
- Qué formato de archivo y qué codificación usa la fuente
- **[correcta]** Qué tablas derivadas se verían afectadas y a quién avisar

_Retroalimentación:_ Idea clave 2. Hacia adelante se responde qué se rompe. En el NB05, un cambio en clientes afectaba a tres tablas de otros equipos.

**6. Si una columna se marca como dato personal en la tabla cruda, el linaje permite que esa etiqueta se herede en las tablas derivadas que conservan la columna.**
- Respuesta: Verdadero

_Retroalimentación:_ Verdadero. En el NB05 la etiqueta llegó sola a plata y a oro. Se etiqueta una vez en el origen y el linaje la propaga.

**7. ¿Qué describe mejor a un data fabric?**
- **[correcta]** Una capa que usa metadatos activos para integrar y gobernar datos repartidos
- Un único almacén central al que se copian todos los datos de la organización
- Una forma de organizar a los equipos de datos por dominios del negocio
- Un formato de archivo abierto para guardar tablas analíticas en el lago

_Retroalimentación:_ Idea clave 3. Fabric responde con qué tecnología se conectan y gobiernan los datos, sin moverlos todos a un mismo lugar.

**8. ¿Cuál de estos no es un principio del data mesh?**
- Propiedad de los datos por dominios del negocio
- Tratar cada conjunto de datos como un producto
- **[correcta]** Centralizar los datos y su gobierno en un único equipo
- Una plataforma de datos de autoservicio para los dominios

_Retroalimentación:_ Idea clave 3. Los cuatro principios son propiedad por dominios, dato como producto, plataforma de autoservicio y gobierno federado. Centralizar es justo lo que el mesh cuestiona.

**9. Sobre data fabric y data mesh, ¿qué afirmación es correcta?**
- **[correcta]** No son excluyentes: uno pone la tecnología y el otro, los responsables
- Son el mismo enfoque con nombres distintos según el proveedor de nube
- El data mesh reemplaza al data fabric cuando la organización crece mucho
- El data fabric solo funciona si todos los datos están en un único proveedor

_Retroalimentación:_ Idea clave 3. Una organización puede escanear y aplicar políticas desde una plataforma central (fabric) y que cada dominio publique y responda por sus tablas (mesh).

**10. En Microsoft Purview, ¿qué hace el mapa de datos (Data Map)?**
- **[correcta]** Escanea las fuentes y registra metadatos, clasificaciones y linaje
- Ejecuta y programa los pipelines de transformación de datos de la organización
- Guarda las copias de seguridad de las tablas de todas las capas del lago
- Entrena modelos sobre los datos catalogados

_Retroalimentación:_ Es la base del gobierno en Purview: el inventario técnico que alimenta el catálogo, la clasificación y el linaje. Lo mismo que el NB05 construye a mano.

**11. La fuente empezó a enviar el total en centavos y el número del tablero pasó de 2 389 543,68 a 238 954 368,00. ¿Por qué el pipeline no dio ningún error?**
- El pipeline ya tenía un error oculto que nadie había visto antes
- **[correcta]** Solo cambió el significado de los valores, no los nombres ni los tipos
- DuckDB redondea los decimales grandes y oculta los errores de conversión
- El catálogo estaba desactualizado y no avisó del cambio

_Retroalimentación:_ Idea clave 4. Es un cambio silencioso de significado. Solo lo detiene una regla de valores del contrato: el total salió del rango prometido de 0 a 1 000.

**12. De estos tres cambios en la fuente, ¿cuál es el menos peligroso para el número del tablero?**
- El total enviado en centavos en lugar de dólares, sin otro cambio en la tabla
- **[correcta]** Una columna renombrada: el pipeline falla y alguien se entera
- La fuente que deja de enviar datos mientras el pipeline sigue corriendo
- Los tres son igual de peligrosos

_Retroalimentación:_ En el NB05 el renombre produjo un error de la base de datos y no se publicó nada. Los otros dos dejaron correr el pipeline y publicaron un número equivocado.

**13. La fuente dejó de enviar datos: el número bajó un 12,9 % y el último dato tenía 104 horas. El contrato prometía como máximo 36 horas. ¿Qué promesa lo detecta?**
- La unicidad de la clave
- El esquema de las columnas
- **[correcta]** La frescura del último dato
- Los valores permitidos del canal

_Retroalimentación:_ Idea clave 4. Sin la frescura, la caída parecería una baja real de las ventas. Las filas que llegan son válidas: lo que falta es lo que no llegó.

**14. El equipo productor necesita enviar el total en centavos de forma definitiva. Según la idea de dato como producto, ¿qué corresponde?**
- Cambiarlo sin avisar, porque el pipeline no falla con el cambio
- **[correcta]** Anunciarlo, publicar la versión 2.0.0 del contrato y dar un plazo
- Pedir a cada equipo consumidor que divida el total entre 100 en su código
- Eliminar la regla de rango del contrato para que deje de bloquear la carga

_Retroalimentación:_ Un cambio que rompe el contrato se trata como el cambio de versión de un software: quien produce avisa, versiona y da tiempo para adaptarse.

**15. Un cliente ejerce su derecho a la eliminación según la Ley Orgánica de Protección de Datos Personales. Se le borra de las tres tablas actuales, que son tablas Delta. ¿Qué falta?**
- Nada: borrar de la versión actual de cada tabla ya es suficiente
- **[correcta]** Limpiar las versiones anteriores, que aún contienen sus datos
- Borrar también sus entradas en el catálogo y en el glosario de negocio
- Desactivar el linaje de las tres tablas para que no se pueda rastrear

_Retroalimentación:_ Un borrado en Delta crea una versión nueva; las anteriores siguen leyéndose con viaje en el tiempo hasta que se limpian sus archivos (por ejemplo, con VACUUM) según la política de retención.

**16. En el NB06, el recálculo completo de diciembre leyó 671 790 filas y el incremental 1 414. ¿Qué hay que comprobar antes de quedarse con el incremental?**
- Que lea todavía menos filas que el recálculo en cada corrida
- Que se ejecute con Spark en lugar de DuckDB para poder escalar
- **[correcta]** Que dé exactamente el mismo resultado que el recálculo completo
- Que se ejecute una sola vez al mes, después del cierre contable del mes

_Retroalimentación:_ Idea clave 5. El incremental es una optimización: solo vale si da exactamente lo mismo que recalcular todo. En el NB06 dio lo mismo leyendo 475 veces menos filas.

**17. Con 0 días de tolerancia quedaron fuera 46 pedidos de diciembre; con 3 días, 21; con 5, ninguno. ¿Qué se paga al subir la tolerancia a 5 días?**
- Se pierden los pedidos que llegan con más de un día de retraso
- El pipeline tiene que leer el doble de filas en cada corrida
- Nada: subir la tolerancia solo tiene ventajas para todos
- **[correcta]** El número definitivo se publica cinco días más tarde

_Retroalimentación:_ Idea clave 5. Es un intercambio entre completitud y latencia. La decisión depende de lo que necesita el consumidor.

**18. Una copia analítica de la tabla de clientes se mantiene al día. Entre dos días hubo 40 modificaciones, 25 altas y 12 bajas. ¿Qué hace la captura de cambios (CDC)?**
- **[correcta]** Mueve solo esas 77 filas en lugar de copiar toda la tabla
- Vuelve a copiar la tabla completa de clientes cada día
- Copia las altas y modificaciones, pero ignora las bajas
- Detecta solo las altas, porque las otras no cambian el total

_Retroalimentación:_ Con CDC la copia quedó idéntica moviendo 77 filas en lugar de 2 013. Las bajas también son cambios y hay que propagarlas.

**19. En una tabla preparada para ciencia de datos, la correlación entre «días desde la última compra» y la etiqueta sube de 0,49 a 0,61 en la versión con fuga temporal. ¿Cómo se interpreta?**
- La versión con fuga describe mejor a los clientes y debe usarse
- Es una diferencia de redondeo entre dos formas de contar los días
- La etiqueta está mal calculada y por eso cambia la correlación
- **[correcta]** Usa información posterior al corte, que no existirá cuando se use

_Retroalimentación:_ Idea clave 5. La fuga hace que una característica se relacione «demasiado bien» con lo que se quiere anticipar. Aquí no se entrena ningún modelo: el error está en la tabla.

**20. Recalcular hoy una tabla de características reproduce siempre el mismo resultado que se analizó hace una semana.**
- Respuesta: Falso

_Retroalimentación:_ Falso. En el NB06 llegaron pedidos atrasados y 275 clientes cambiaron. Para reproducir el análisis se lee la versión de la tabla que se usó (la versión 0 era idéntica), registrada junto con el resultado.

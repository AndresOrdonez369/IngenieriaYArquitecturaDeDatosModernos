"""Build the course syllabus (.docx) following the UIDE SAIC layout.

Usage: python build_silabo.py logo.png out.docx
Fields that coordination must confirm are highlighted in yellow.
"""
import sys

from docx import Document
from docx.enum.section import WD_ORIENT, WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_COLOR_INDEX
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt

LOGO, OUT = sys.argv[1], sys.argv[2]
ASIG = "Ingeniería y Arquitectura de Datos Modernas"
PROGRAMA = "Maestría en Ciencia de Datos y Máquinas de Aprendizaje con mención en Inteligencia Artificial"

doc = Document()
st = doc.styles["Normal"]
st.font.name, st.font.size = "Arial", Pt(10)
st.paragraph_format.space_after = Pt(4)


def run(p, text, bold=False, pending=False, size=None, italic=False):
    r = p.add_run(text)
    r.bold, r.italic = bold, italic
    if size:
        r.font.size = Pt(size)
    if pending:
        r.font.highlight_color = WD_COLOR_INDEX.YELLOW
    return r


def para(text="", bold=False, align=None, size=None, container=None, pending=False):
    p = (container or doc).add_paragraph()
    if align == "j":
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    elif align == "c":
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    if text:
        run(p, text, bold=bold, size=size, pending=pending)
    return p


def field(label, value="", pending=False):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(0)
    run(p, label + " ", bold=True)
    run(p, value if value else ("[por confirmar]" if pending else ""), pending=pending)
    return p


def add_field_code(p, code):
    for kind, text in (("begin", None), (None, code), ("end", None)):
        r = p.add_run()
        r.bold = True
        if kind:
            el = OxmlElement("w:fldChar")
            el.set(qn("w:fldCharType"), kind)
        else:
            el = OxmlElement("w:instrText")
            el.set(qn("xml:space"), "preserve")
            el.text = text
        r._r.append(el)


def set_cell(cell, text, bold=False, size=8, align=None):
    cell.text = ""
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    if align == "c":
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run(p, text, bold=bold, size=size)
    return p


def header_footer(section, width_cm):
    section.header.is_linked_to_previous = False
    section.footer.is_linked_to_previous = False
    h = section.header
    for p in h.paragraphs:
        p._p.getparent().remove(p._p)
    t = h.add_table(rows=4, cols=3, width=Cm(width_cm))
    t.style = "Table Grid"
    t.autofit = False
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    widths = (Cm(4.3), Cm(width_cm - 7.3), Cm(3.0))
    for row in t.rows:
        for c, w in zip(row.cells, widths):
            c.width = w
    logo = t.cell(0, 0).merge(t.cell(3, 0))
    logo.paragraphs[0].add_run().add_picture(LOGO, width=Cm(3.9))
    set_cell(t.cell(0, 1).merge(t.cell(0, 2)), "Universidad Internacional del Ecuador", bold=True, size=10, align="c")
    set_cell(t.cell(1, 1).merge(t.cell(1, 2)), "SISTEMA DE ASEGURAMIENTO INTERNO DE CALIDAD", bold=True, size=10, align="c")
    p = set_cell(t.cell(2, 1), "Escuela de Ciencias de la Computación", bold=True, size=9.5, align="c")
    p2 = t.cell(2, 1).add_paragraph()
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p2.paragraph_format.space_after = Pt(0)
    run(p2, PROGRAMA, bold=True, size=9.5)
    pg = t.cell(2, 2).merge(t.cell(3, 2))
    pp = pg.paragraphs[0]
    pp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run(pp, "Página ", size=9.5)
    add_field_code(pp, "PAGE")
    run(pp, " de ", size=9.5)
    add_field_code(pp, "NUMPAGES")
    set_cell(t.cell(3, 1), ASIG, bold=True, size=9.5, align="c")
    h.add_paragraph()
    f = section.footer.paragraphs[0]
    f.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run(f, "Se considera copia no controlada a cualquier impresión de este documento", bold=True, size=7)


def bullets(items, container=None):
    for it in items:
        p = (container or doc).add_paragraph(style="List Bullet")
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p.paragraph_format.space_after = Pt(2)
        run(p, it)


# ---------------------------------------------------------------- Section 1 (portrait)
s1 = doc.sections[0]
s1.page_width, s1.page_height = Cm(21), Cm(29.7)
s1.left_margin = s1.right_margin = Cm(2.6)
s1.top_margin, s1.bottom_margin = Cm(1.5), Cm(2.2)
header_footer(s1, 15.8)

para("DATOS INFORMATIVOS", bold=True)
field("Código y Nombre de la Asignatura:", ASIG)
field("Número de horas componente docencia:", pending=True)
field("Número de horas componente de prácticas de aplicación y experimentación de los aprendizajes:", pending=True)
field("Número de horas de aprendizaje autónomo:", pending=True)
field("Número de créditos de asignatura:", pending=True)
field("PAO:", pending=True)
field("Cohorte:", "Noviembre 2025 – Noviembre 2026", pending=True)
para()
p = para(align="j")
run(p, "Estructura curricular: ", bold=True)
run(p, "(Marcar con una X la unidad curricular a la que corresponda la asignatura según la malla académica vigente)")
t = doc.add_table(rows=2, cols=6)
t.style = "Table Grid"
set_cell(t.cell(0, 0).merge(t.cell(0, 5)), "Unidad de organización curricular", bold=True, size=10)
for i, txt in enumerate(["", "Unidad de investigación", "X", "Unidad de formación disciplinar avanzada", "", "Unidad de Titulación"]):
    set_cell(t.cell(1, i), txt, size=10)
for i, w in enumerate([0.6, 4.2, 0.6, 5.2, 0.6, 4.6]):
    for row in t.rows:
        row.cells[i].width = Cm(w)
para()
field("Prerrequisito(s) código y nombre de la Asignatura:", "ninguno")
field("Correquisito(s) código y nombre de la Asignatura:", "ninguno")
field("Número de sesiones:", "3")
field("Horario de clases:", "sábados de 08:00 a 11:30 (5, 12 y 19 de diciembre de 2026)")
field("Horario de tutorías:", pending=True)
para()
para("Descripción y como aporta al perfil profesional (Resultados esperados de la asignatura)", bold=True, align="j")
para(
    "La asignatura de Ingeniería y Arquitectura de Datos Modernas proporciona a los estudiantes las técnicas con las que "
    "hoy se integran, transforman y gestionan grandes volúmenes de información en entornos analíticos escalables. Su hilo "
    "conductor es una pregunta que acompaña todo proyecto de datos: ¿se puede confiar en el número que llega a un informe "
    "o a un modelo? En la primera semana, el curso aborda la ingeniería y automatización de datos: consultas analíticas "
    "avanzadas en SQL (subconsultas, expresiones de tabla comunes y funciones ventana), su optimización, y el diseño de "
    "procesos ETL y ELT con controles de calidad, cargas repetibles y orquestación básica de pipelines. Esta base permite "
    "al estudiante construir y explicar el camino que sigue un dato desde su fuente hasta una tabla confiable. En la "
    "segunda semana se estudia el procesamiento distribuido con Apache Spark (arquitectura, transformaciones, acciones y "
    "procesamiento paralelo) y las arquitecturas modernas de almacenamiento analítico: data lakes, data warehouses, "
    "lakehouse y modelado de datos para analítica escalable. Con ello el estudiante puede decidir cómo procesar y dónde "
    "guardar datos que ya no caben en una sola máquina. Finalmente, en la tercera semana, el curso se centra en las "
    "arquitecturas modernas para sistemas analíticos e inteligentes: fundamentos de data fabric, integración, "
    "interoperabilidad y gobierno de datos distribuidos (con Microsoft Purview como referencia), y la gestión del flujo de "
    "datos hacia la analítica, la ciencia de datos y la inteligencia artificial. La asignatura no incluye el entrenamiento "
    "ni el despliegue de modelos, que corresponden a otras asignaturas del programa; prepara para ellas (computación en "
    "la nube para IA y ciencia de datos, MLOps e IA escalable) y aporta al perfil profesional la capacidad de diseñar, "
    "justificar y gobernar la infraestructura de datos sobre la que esos sistemas se apoyan.",
    align="j",
)
para("Al finalizar la asignatura, el estudiante estará en capacidad de:", align="j")
bullets([
    "Escribir y optimizar consultas analíticas en SQL con subconsultas, expresiones de tabla comunes y funciones ventana.",
    "Diseñar, automatizar y orquestar procesos ETL y ELT repetibles, con controles de calidad de datos.",
    "Procesar datos en paralelo con Apache Spark y explicar su plan de ejecución.",
    "Diseñar y modelar arquitecturas de almacenamiento analítico (data lake, data warehouse, lakehouse y modelo dimensional) "
    "adecuadas al volumen y a las preguntas del negocio.",
    "Proponer y justificar una arquitectura de datos gobernada, con catálogo, linaje y contratos de datos, que sirva a "
    "sistemas analíticos e inteligentes.",
])
para()
para("DATOS GENERALES DEL DOCENTE", bold=True)
field("Nombre del Profesor:", "Andrés Ordóñez-Bolaños")
field("Grado Académico:", "Maestría en Ciencias de la Computación")
field("Teléfono fijo:")
field("Teléfono móvil:")
para()
para("LUGAR DONDE SE EMITE EL DOCUMENTO", bold=True)
field("Nombre del Coordinador Académico:", "NAVAS CASTELLANOS ANDRÉS ROBERTO", pending=True)
field("Ubicación / Dirección del establecimiento educativo:", "Av. Jorge Fernández s/n. y Av. Simón Bolívar, Quito")
field("Teléfono del establecimiento educativo:")
para()
field("Nombre del Director UIDE:", "PhD. Paulina Vizcaíno")
field("Ubicación / Dirección del establecimiento educativo:", "Av. Jorge Fernández s/n. y Av. Simón Bolívar, Quito")
field("Teléfono del establecimiento educativo:", "(593-2) 2985-600")

# ---------------------------------------------------------------- Section 2 (landscape): weekly contents
s2 = doc.add_section(WD_SECTION.NEW_PAGE)
s2.orientation = WD_ORIENT.LANDSCAPE
s2.page_width, s2.page_height = Cm(29.7), Cm(21)
s2.left_margin = s2.right_margin = Cm(2.0)
header_footer(s2, 25.7)
para("CONTENIDOS DE LA ASIGNATURA", bold=True)
para("(Distribución por semana)")

ACT = ("• Test de la semana: {test}\n• Componente práctico de la semana: {prac}\n• Encuesta de tendencia.\n"
       "• Entrega de la semana aplicada al proyecto final de titulación.")
ROWS = [
    ("Ingeniería y Automatización de Datos",
     "SQL avanzado y procesamiento analítico. ETL, ELT y pipelines de datos.", "1",
     "Comprender y aplicar consultas avanzadas, subconsultas, CTE y funciones ventana en SQL; optimizar consultas y "
     "procesamiento analítico de datos; diseñar procesos ETL y ELT para la integración de datos; comprender la "
     "automatización y orquestación básica de pipelines.",
     "Resolver preguntas analíticas con CTE y funciones ventana y medir su costo (plan y tiempo); construir un pipeline "
     "con controles de calidad, carga repetible y un flujo de tareas con dependencias y reintentos.",
     "Analizar una lectura de tendencia sobre la evolución de ETL a ELT; aplicar las técnicas de la semana a las "
     "fuentes de datos del proyecto de titulación.",
     "Talleres prácticos en Google Colab (SQL con DuckDB, Python). Lecturas de tendencia. Slides interactivas y guía de estudio.",
     ACT.format(test="evaluación de SQL analítico, ETL/ELT y pipelines.",
                prac="consultas analíticas y un pipeline repetible con controles de calidad.")),
    ("Procesamiento Distribuido y Arquitecturas Analíticas",
     "Procesamiento distribuido con Apache Spark. Arquitecturas modernas de almacenamiento analítico.", "2",
     "Comprender la arquitectura y los fundamentos del procesamiento distribuido en Spark; aplicar transformaciones, "
     "acciones y procesamiento paralelo de datos; diseñar data lakes y data warehouses; modelar y organizar datos para "
     "analítica escalable.",
     "Implementar un flujo de datos en PySpark e interpretar su plan de ejecución; experimentar con particiones y "
     "formatos; organizar los datos por capas y construir un modelo dimensional.",
     "Analizar una lectura de tendencia sobre lakehouse y formatos abiertos de tabla; diseñar el almacenamiento y el "
     "modelo de datos del proyecto de titulación.",
     "Talleres prácticos en Google Colab (PySpark, Parquet, Delta Lake). Lecturas de tendencia. Slides interactivas y guía de estudio.",
     ACT.format(test="evaluación de procesamiento distribuido y arquitecturas de almacenamiento analítico.",
                prac="procesamiento con Spark, diseño del almacenamiento y modelo dimensional.")),
    ("Arquitecturas Modernas para Sistemas Analíticos e Inteligentes",
     "Arquitecturas modernas de datos. Ingeniería de datos para sistemas analíticos.", "3",
     "Comprender los fundamentos de las arquitecturas data fabric; analizar la integración, la interoperabilidad y el "
     "gobierno de datos distribuidos (Microsoft Purview); gestionar el flujo de datos para sistemas analíticos e "
     "inteligentes; reconocer arquitecturas escalables orientadas a ciencia de datos e IA.",
     "Documentar la arquitectura de datos de un caso con sus decisiones; construir un catálogo, el linaje de un "
     "indicador y un contrato de datos con pruebas; preparar una tabla lista para analítica sin fuga temporal.",
     "Analizar una lectura de tendencia sobre data fabric, data mesh y gobierno de datos; reflexionar sobre la "
     "protección de datos personales en el contexto local; proponer la arquitectura del proyecto de titulación.",
     "Talleres prácticos en Google Colab. Demostración de Microsoft Purview. Lecturas de tendencia. Slides interactivas y guía de estudio.",
     ACT.format(test="evaluación de arquitecturas modernas, gobierno y flujo de datos.",
                prac="arquitectura, catálogo, linaje y contrato de datos del proyecto.")),
]
HEAD = ["UNIDAD", "TEMA", "SEM.", "T", "P", "A",
        "Resultado de aprendizaje: componente de docencia",
        "Componente de práctica de aplicación y experimentación de los aprendizajes",
        "Componente de aprendizaje autónomo", "Herramienta de aprendizaje", "Actividad calificada"]
W = [2.3, 2.6, 1.0, 0.9, 0.9, 0.9, 4.0, 3.7, 3.4, 2.5, 3.5]
ct = doc.add_table(rows=1, cols=len(HEAD))
ct.style = "Table Grid"
ct.autofit = False
for i, htxt in enumerate(HEAD):
    set_cell(ct.rows[0].cells[i], htxt, bold=True, size=7)
for u, tema, sem, doc_, prac, aut, herr, act in ROWS:
    cells = ct.add_row().cells
    for i, txt in enumerate([u, tema, sem, "", "", "", doc_, prac, aut, herr, act]):
        set_cell(cells[i], txt, size=7.5)
    for i in (3, 4, 5):
        cells[i].paragraphs[0].add_run("   ").font.highlight_color = WD_COLOR_INDEX.YELLOW
for row in ct.rows:
    for c, w in zip(row.cells, W):
        c.width = Cm(w)
para()
para("Nota: la asignatura no incluye entrenamiento de modelos predictivos, machine learning, deep learning, despliegue de "
     "IA, MLOps ni arquitecturas de LLM o sistemas generativos, que corresponden a otras asignaturas del programa.", size=8)

# ---------------------------------------------------------------- Section 3 (portrait)
s3 = doc.add_section(WD_SECTION.NEW_PAGE)
s3.orientation = WD_ORIENT.PORTRAIT
s3.page_width, s3.page_height = Cm(21), Cm(29.7)
s3.left_margin = s3.right_margin = Cm(2.6)
header_footer(s3, 15.8)
para("COMPETENCIA TRANSVERSAL", bold=True)
COMP = [
    ("Comunicación", "Expresar de forma clara y precisa las decisiones de ingeniería de datos y los resultados obtenidos, "
     "con cifras que se puedan rastrear hasta su origen.", "Informe práctico y escrito de las prácticas realizadas en cada unidad."),
    ("Ética", "Reflexionar sobre la responsabilidad en el manejo de los datos: calidad, trazabilidad, gobierno y protección "
     "de datos personales.", "Análisis crítico en la semana 3: clasificación de datos sensibles, linaje y responsables de los datos del proyecto."),
    ("Identidad cultural", "Considerar la aplicación de la ingeniería de datos en contextos locales y valorar su potencial "
     "para organizaciones e instituciones del entorno del estudiante.", "Reflexión final sobre el impacto de la arquitectura propuesta en el contexto social y laboral del estudiante."),
    ("Investigación - innovación", "Investigar y comparar arquitecturas y herramientas modernas de datos para innovar en el "
     "diseño de soluciones.", "Entrega final que integra y mejora las tres entregas semanales sobre el proyecto de titulación."),
    ("Pensamiento crítico", "Evaluar la pertinencia de cada técnica y arquitectura según el volumen, la calidad y el uso de "
     "los datos, midiendo antes de decidir.", "Informes de prácticas en los que el estudiante justifica sus decisiones, compara alternativas y sugiere mejoras."),
]
t = doc.add_table(rows=1, cols=3)
t.style = "Table Grid"
for i, h_ in enumerate(["Competencias a desarrollar", "Resultados de aprendizaje", "Evidencia de Evaluación"]):
    set_cell(t.rows[0].cells[i], h_, bold=True, size=10)
for row in COMP:
    cells = t.add_row().cells
    for i, txt in enumerate(row):
        set_cell(cells[i], txt, size=9.5)
for row in t.rows:
    for c, w in zip(row.cells, (3.4, 6.4, 6.0)):
        c.width = Cm(w)
para()
para("EVALUACIÓN:", bold=True)
para("* Los parámetros de evaluación dependen de cada programa.")
t = doc.add_table(rows=1, cols=2)
t.style = "Table Grid"
set_cell(t.rows[0].cells[0], "Parámetros", bold=True, size=10, align="c")
set_cell(t.rows[0].cells[1], "Porcentaje", bold=True, size=10, align="c")
week = "- Test teoría: 20 ptos\n- Tendencias: 10 ptos\n- Comp. práctico: 70 ptos"
for name, body, pct in [("Semana 1:", week, "26.66%"), ("Semana 2:", week, "26.66%"), ("Semana 3:", week, "26.66%"),
                        ("Entrega final:", "- Entrega grupal: 100 puntos", "20%"), ("Total", "", "100%")]:
    cells = t.add_row().cells
    set_cell(cells[0], name + ("\n" + body if body else ""), size=10)
    set_cell(cells[1], pct, size=10, align="c")
para()
para("BIBLIOGRAFÍA:", bold=True)
para("Bibliografía básica:", bold=True)
for ref in [
    "Reis, J., & Housley, M. (2022). Fundamentals of data engineering: Plan and build robust data systems. O'Reilly Media.",
    "Kleppmann, M. (2017). Designing data-intensive applications: The big ideas behind reliable, scalable, and maintainable systems. O'Reilly Media.",
    "Kimball, R., & Ross, M. (2013). The data warehouse toolkit: The definitive guide to dimensional modeling (3.ª ed.). Wiley.",
    "Damji, J. S., Wenig, B., Das, T., & Lee, D. (2020). Learning Spark: Lightning-fast data analytics (2.ª ed.). O'Reilly Media.",
]:
    para(ref, align="j")
para("Bibliografía complementaria:", bold=True)
for ref in [
    "Zaharia, M., Xin, R. S., Wendell, P., Das, T., Armbrust, M., Dave, A., Meng, X., Rosen, J., Venkataraman, S., Franklin, M. J., "
    "Ghodsi, A., Gonzalez, J., Shenker, S., & Stoica, I. (2016). Apache Spark: A unified engine for big data processing. "
    "Communications of the ACM, 59(11), 56–65. https://doi.org/10.1145/2934664",
    "Armbrust, M., Ghodsi, A., Xin, R., & Zaharia, M. (2021). Lakehouse: A new generation of open platforms that unify data "
    "warehousing and advanced analytics. 11th Conference on Innovative Data Systems Research (CIDR '21). "
    "https://www.cidrdb.org/cidr2021/papers/cidr2021_paper17.pdf",
    "Dehghani, Z. (2022). Data mesh: Delivering data-driven value at scale. O'Reilly Media.",
    "Apache Software Foundation. (s. f.). Apache Spark documentation. https://spark.apache.org/docs/latest/ (Fecha de consulta: 30 de noviembre de 2026).",
    "DuckDB Foundation. (s. f.). DuckDB documentation. https://duckdb.org/docs/ (Fecha de consulta: 30 de noviembre de 2026).",
    "Microsoft. (s. f.). Microsoft Purview documentation. https://learn.microsoft.com/purview/ (Fecha de consulta: 30 de noviembre de 2026).",
]:
    para(ref, align="j")
para()
t = doc.add_table(rows=2, cols=3)
t.style = "Table Grid"
for i, h_ in enumerate(["Elaborado Por:", "Revisado Por:", "Aprobado Por:"]):
    set_cell(t.rows[0].cells[i], h_, bold=True, size=10)
set_cell(t.rows[1].cells[0], "Cargo: Docente\nNombre: Mgt. Andrés Ordóñez-Bolaños\nFecha: 30/11/2026", size=9.5)
set_cell(t.rows[1].cells[1], "Cargo: Coordinador Académico UIDE\nNombre: NAVAS CASTELLANOS ANDRÉS ROBERTO\nFecha:", size=9.5)
set_cell(t.rows[1].cells[2], "Cargo: Directora Académica UIDE\nNombre: PhD. Paulina Vizcaíno\nFecha:", size=9.5)
doc.save(OUT)
print("ok", OUT)

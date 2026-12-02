import json
import os
import threading
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from .models import (
    ScholarshipCatalogItem,
    ScholarshipCreateRequest,
    ScholarshipUpdateRequest,
)


BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA_DIR = os.path.join(BASE_DIR, "data")
CATALOG_FILE_PATH = os.path.join(DATA_DIR, "scholarships_catalog.json")


def _canonical_modality(raw_mod: str) -> str:
    norm = (raw_mod or "").strip().upper()
    if any(k in norm for k in ("HÍBRID", "HIBRID", "SEMIPRESENCIAL", "MIXTO")):
        return "HIBRIDO"
    has_online = any(k in norm for k in ("ONLINE", "VIRTUAL", "LÍNEA", "LINEA", "REMOTO"))
    has_presencial = "PRESENCIAL" in norm
    if has_online and has_presencial:
        return "HIBRIDO"
    if has_online:
        return "ONLINE"
    if has_presencial:
        return "PRESENCIAL"
    return "ONLINE"


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


COCID_SCHOLARSHIP_TIERS = [
    {
        "label": "Costo original",
        "discount_percent": 0,
        "enrollment_fee": "$5,000.00 MXN",
        "monthly_fee": "$7,900.00 MXN",
        "graduation_fee": "$12,000.00 MXN",
    },
    {
        "label": "Beca 70%",
        "discount_percent": 70,
        "enrollment_fee": "$1,500.00 MXN",
        "monthly_fee": "$2,370.00 MXN",
        "graduation_fee": "$3,600.00 MXN",
    },
    {
        "label": "Beca 60%",
        "discount_percent": 60,
        "enrollment_fee": "$2,000.00 MXN",
        "monthly_fee": "$3,160.00 MXN",
        "graduation_fee": "$4,800.00 MXN",
    },
    {
        "label": "Beca 50%",
        "discount_percent": 50,
        "enrollment_fee": "$2,500.00 MXN",
        "monthly_fee": "$3,950.00 MXN",
        "graduation_fee": "$6,000.00 MXN",
    },
]

COCID_COVERAGE_SUMMARY = (
    "Becas institucionales del 70%, 60% y 50% en inscripción semestral "
    "(desde $1,500.00 MXN), mensualidades (desde $2,370.00 MXN) y titulación (desde $3,600.00 MXN); "
    "al egresar obtienes título electrónico y cédula profesional federal apostillable."
)

COCID_TABULADOR_IMAGE = "/assets/scholarships/cocid/tabulador-becas-cocid.jpeg"

COCID_OFFICIAL_PROGRAM_URLS = {
    "cocid-especialidad-meddata-2027": "https://posgrados.cocid.edu.mx/meddata-health-data-science/",
    "cocid-especialidad-data-science-experimental-2027": "https://posgrados.cocid.edu.mx/data-science-for-experimental-research/",
    "cocid-maestria-diseno-investigacion-datos-2027": "https://posgrados.cocid.edu.mx/maestrias/",
    "cocid-maestria-machine-learning-ia-2027": "https://posgrados.cocid.edu.mx/machine-learning-e-inteligencia-artificial/",
    "cocid-doctorado-investigacion-ia-2027": "https://posgrados.cocid.edu.mx/doctorado-en-investigacion-e-inteligencia-artificial/",
}


DEFAULT_SCHOLARSHIPS_CATALOG: List[dict] = [
    # ==========================================================
    # 5 PROGRAMAS OFICIALES DEL COLEGIO COCID (Contenido real de posgrados.cocid.edu.mx)
    # ==========================================================
    {
        "id": "cocid-especialidad-meddata-2027",
        "title": "Especialidad en MEDDATA: Health Data Science",
        "institution": "Colegio COCID",
        "is_cocid": True,
        "category": "POSGRADO",
        "also_applies_to_becas": True,
        "academic_level": "MASTER",
        "country": "México",
        "region": "México",
        "modality": "ONLINE",
        "min_gpa": 8.0,
        "study_areas": [
            "Ciencia de Datos en Salud",
            "Datos Clínicos y Biomédicos",
            "Datos Ómicos",
            "Bioestadística",
            "Machine Learning",
            "R",
            "Python",
            "Bases de Datos Médicas",
        ],
        "languages": ["Español"],
        "coverage": COCID_COVERAGE_SUMMARY,
        "description": (
            "En 12 meses transformas datos clínicos y biomédicos en conocimiento para decidir en salud: "
            "estadística, inteligencia artificial, datos ómicos y bases de datos médicas con R y Python. "
            "Al concluir sabrás analizar datos de salud, identificar patrones, generar predicciones y evaluar su "
            "calidad y pertinencia ética y legal, obteniendo título electrónico y cédula profesional federal apostillable "
            "(RVOE 2025P03165 · Clave DGP 589702 · CCT 17PSU0206E)."
        ),
        "opening_date": "2026-10-01",
        "deadline": "2027-09-15",
        "requirements": [
            "Licenciatura en un área científica o humanística (ciencias de la salud, medicina, nutrición, biomedicina, biología, bioquímica, ingeniería, actuaría, economía, psicología, entre otras).",
            "Conocimientos básicos de R o Python — o cursar el Bootcamp de nivelación gratuito para inscritos (semana previa al inicio, lunes a viernes de 4 a 8 pm).",
            "Computadora con 8 GB de RAM (64 bits, preferentemente Windows), cámara, audífonos, internet estable y 80% de asistencia en línea.",
            "Documentación en PDF tras el registro: título o cédula y certificado de estudios previos, acta de nacimiento, CURP, carta compromiso, conformidad de reglamentos, solicitud de inscripción y beca, y fotografía PNG 800×800 px (extranjeros: trámite de revalidación SEP).",
        ],
        "application_url": "https://posgrados.cocid.edu.mx/meddata-health-data-science/",
        "image_url": "/assets/scholarships/cocid/especialidad-meddata-health-data-science.jpeg",
        "is_active": True,
        "rvoe": "2025P03165",
        "dgp_code": "DGP 589702 · CCT 17PSU0206E",
        "duration": "2 semestres · 12 meses (10 asignaturas)",
        "start_date_label": "Septiembre 2027",
        "credits": 112,
        "schedule": "Viernes 4:00–8:00 pm y Sábados 9:00–12:00 h (hora centro de México)",
        "platform": "Plataforma 24/7 institucional (campus.cocid.edu.mx)",
        "bootcamp_note": "Bootcamp de nivelación gratuito (lun–vie 4–8 pm la semana previa al inicio)",
        "tools": [
            "R",
            "Python",
            "Estadística",
            "Modelos predictivos",
            "Datos ómicos",
            "Machine learning",
            "Visualización de datos",
            "Bases de datos",
            "Moodle",
            "Google Meet",
        ],
        "curriculum": [
            {
                "semester": "1.er semestre · Analizar",
                "focus": "Las bases para investigar en salud y extraer conocimiento de los datos.",
                "subjects": [
                    "Fundamentos en la investigación en ciencias de la salud",
                    "Ética y legalidad en la investigación en ciencias de la salud",
                    "Estadística",
                    "Modelos predictivos",
                    "Visualización de datos",
                ],
            },
            {
                "semester": "2.º semestre · Predecir",
                "focus": "Clasificación, datos ómicos y machine learning para llevar tu análisis más lejos.",
                "subjects": [
                    "Herramientas para la investigación en ciencias de la salud",
                    "Técnicas de clasificación",
                    "Datos ómicos",
                    "Machine learning",
                    "Bases de datos",
                ],
            },
        ],
        "graduate_profile": [
            "Analizar datos clínicos y biomédicos, identificar patrones y generar predicciones para tomar decisiones en salud.",
            "Ejecutar procedimientos estadísticos y dominar lenguajes R, Python y bases de datos médicas.",
            "Evaluar riesgos éticos y legales en proyectos de salud respetando los derechos de personas y animales.",
            "Realizar investigaciones basadas en proyectos y publicar en revistas de impacto.",
            "Campo laboral: científico de datos en salud, analista de datos clínicos, especialista en IA para la salud, bioinformático, epidemiólogo de datos y consultor en salud digital.",
        ],
        "degree_requirements": [
            "100% de créditos acreditados (10 asignaturas en 2 semestres).",
            "1 proyecto final en una línea de investigación de la especialidad (con asesoría de protocolo desde el 1.er semestre y director de tesina desde el 2.º semestre).",
        ],
        "whatsapp": "735 339 2795",
        "contact_email": "administracion@cocid.edu.mx",
        "tabulador_image_url": COCID_TABULADOR_IMAGE,
        "scholarship_tiers": COCID_SCHOLARSHIP_TIERS,
    },
    {
        "id": "cocid-especialidad-data-science-experimental-2027",
        "title": "Especialidad en Data Science for Experimental Research",
        "institution": "Colegio COCID",
        "is_cocid": True,
        "category": "POSGRADO",
        "also_applies_to_becas": True,
        "academic_level": "MASTER",
        "country": "México",
        "region": "México",
        "modality": "ONLINE",
        "min_gpa": 8.0,
        "study_areas": [
            "Ciencia de Datos",
            "Investigación Experimental",
            "Diseño de Experimentos",
            "Estadística Aplicada",
            "Modelos Predictivos",
            "Machine Learning",
            "R",
            "Python",
        ],
        "languages": ["Español"],
        "coverage": COCID_COVERAGE_SUMMARY,
        "description": (
            "En 12 meses conviertes datos experimentales en evidencia y decisiones: diseño de experimentos, "
            "estadística aplicada, algoritmos, modelos predictivos y machine learning con R y Python. "
            "Al concluir sabrás diseñar experimentos, comunicar hallazgos con respaldo ético/legal y obtener "
            "título electrónico y cédula profesional federal apostillable (RVOE 2025P03164 · Clave DGP 584705)."
        ),
        "opening_date": "2026-10-01",
        "deadline": "2027-09-15",
        "requirements": [
            "Licenciatura en un área científica o humanística (ciencias, ingenierías, biomédicas, agroindustria, economía, sociología, psicología, educación o docencia).",
            "Conocimientos básicos de R o Python — o cursar el Bootcamp de nivelación en R y Python la semana previa al inicio.",
            "Computadora con 8 GB de RAM (64 bits, preferentemente Windows), cámara, audífonos, internet estable y 80% de asistencia en línea.",
            "Documentación en PDF tras el registro: título o cédula y certificado del grado previo, acta de nacimiento, CURP, cartas institucionales, solicitudes y fotografía PNG 800×800 px (extranjeros: revalidación SEP).",
        ],
        "application_url": "https://posgrados.cocid.edu.mx/data-science-for-experimental-research/",
        "image_url": "/assets/scholarships/cocid/especialidad-data-science-experimental-research.jpeg",
        "is_active": True,
        "rvoe": "2025P03164",
        "dgp_code": "DGP 584705 · CCT 17PSU0206E",
        "duration": "2 semestres · 12 meses (10 asignaturas)",
        "start_date_label": "Septiembre 2027",
        "credits": 112,
        "schedule": "Viernes 4:00–8:00 pm y Sábados 9:00–12:00 h (hora centro de México)",
        "platform": "Plataforma 24/7 institucional (campus.cocid.edu.mx)",
        "bootcamp_note": "Bootcamp de nivelación en R y Python la semana previa al inicio",
        "tools": [
            "R",
            "Python",
            "Estadística aplicada",
            "Modelos predictivos",
            "Algoritmos",
            "Machine learning",
            "Visualización de datos",
            "Bases de datos",
            "Moodle",
            "Google Meet",
        ],
        "curriculum": [
            {
                "semester": "1.er semestre · Analizar",
                "focus": "Bases de investigación, estadística y modelos para extraer conocimiento de tus datos.",
                "subjects": [
                    "Fundamentos en la investigación",
                    "Ética y legalidad en la investigación",
                    "Estadística",
                    "Modelos predictivos",
                    "Visualización de datos",
                ],
            },
            {
                "semester": "2.º semestre · Predecir",
                "focus": "Algoritmos, machine learning y manejo de datos para llevar tu análisis más lejos.",
                "subjects": [
                    "Herramientas para la investigación",
                    "Técnicas de clasificación",
                    "Algoritmos",
                    "Machine learning",
                    "Bases de datos",
                ],
            },
        ],
        "graduate_profile": [
            "Diseñar estudios experimentales controlados y comprobar hipótesis con pruebas estadísticas rigurosas.",
            "Dominar R, Python, algoritmos de clasificación y modelos predictivos/machine learning.",
            "Estimar riesgos éticos y legales respetando los derechos de personas y animales en investigación.",
            "Comunicar resultados en informes ejecutivos o manuscritos reproducibles para revistas de impacto.",
            "Campo laboral: investigador de datos, analista en laboratorios, científico de datos en I+D, especialista en diseño experimental, consultor estadístico y sector salud, agroindustria, educación e industria.",
        ],
        "degree_requirements": [
            "100% de créditos acreditados (10 asignaturas en 2 semestres).",
            "1 proyecto final en una línea de investigación de la especialidad (con asesoría desde el 1.er semestre y director de tesina desde el 2.º semestre).",
        ],
        "whatsapp": "735 339 2795",
        "contact_email": "administracion@cocid.edu.mx",
        "tabulador_image_url": COCID_TABULADOR_IMAGE,
        "scholarship_tiers": COCID_SCHOLARSHIP_TIERS,
    },
    {
        "id": "cocid-maestria-diseno-investigacion-datos-2027",
        "title": "Maestría en Diseño de Investigación y Análisis de Datos",
        "institution": "Colegio COCID",
        "is_cocid": True,
        "category": "POSGRADO",
        "also_applies_to_becas": True,
        "academic_level": "MASTER",
        "country": "México",
        "region": "México",
        "modality": "ONLINE",
        "min_gpa": 8.0,
        "study_areas": [
            "Diseño de Investigación",
            "Análisis de Datos",
            "Estadística Clásica y Avanzada",
            "Big Data",
            "Series Temporales",
            "R",
            "Python",
            "SQL y NoSQL",
        ],
        "languages": ["Español", "Inglés (Comprensión de lectura y vocabulario técnico)"],
        "coverage": COCID_COVERAGE_SUMMARY,
        "description": (
            "En 24 meses te formas como investigador en cualquier campo de la ciencia y extraes el máximo valor "
            "de los datos: desde diseño de proyectos y técnicas estadísticas clásicas hasta series temporales, modelos "
            "lineales, datos ómicos, aprendizaje de máquina y Big Data con R, Python, Hadoop, Spark y SQL "
            "(RVOE 2024P04418 · Clave DGP 584525). Incluye opción a titulación con certificado total de licenciatura."
        ),
        "opening_date": "2026-10-01",
        "deadline": "2027-09-15",
        "requirements": [
            "Licenciatura en un área científica o humanística, o certificado total de estudios de licenciatura (como opción a titulación).",
            "Bases de programación o cursar el curso inductivo previo al inicio o durante la primera semana.",
            "Computadora con 8 GB de RAM (64 bits, preferentemente Windows), cámara, audífonos, internet estable y 80% de asistencia en línea.",
            "Documentación en PDF tras el registro: título/cédula o certificado total previo, acta de nacimiento, CURP, cartas y solicitudes institucionales, y fotografía PNG 800×800 px.",
        ],
        "application_url": "https://posgrados.cocid.edu.mx/maestrias/",
        "image_url": "/assets/scholarships/cocid/maestria-diseno-investigacion-analisis-datos.jpeg",
        "is_active": True,
        "rvoe": "2024P04418",
        "dgp_code": "DGP 584525 · CCT 17PSU0206E",
        "duration": "4 semestres · 24 meses (28 asignaturas)",
        "start_date_label": "Septiembre 2027",
        "credits": 112,
        "schedule": "Viernes 3:00–8:00 pm y Sábados 8:00–12:00 h (hora centro de México)",
        "platform": "Campus virtual 24/7 (campus.cocid.edu.mx)",
        "bootcamp_note": "Curso inductivo de programación antes del inicio o en la 1.ª semana",
        "tools": [
            "R",
            "Python",
            "Hadoop",
            "NoSQL",
            "MySQL",
            "SQL",
            "Apache Spark",
            "MapReduce",
            "Moodle",
            "Google Meet",
        ],
        "curriculum": [
            {
                "semester": "1.er semestre · Diseñar",
                "focus": "Las bases para plantear, planear y analizar una investigación.",
                "subjects": [
                    "Diseño de investigación",
                    "Proyectos de investigación",
                    "Ética en la investigación",
                    "Técnicas clásicas",
                    "Análisis multivariante",
                    "Big Data",
                    "Inglés técnico y aplicado",
                ],
            },
            {
                "semester": "2.º semestre · Predecir",
                "focus": "Evidencia, predicción y comunicación de resultados.",
                "subjects": [
                    "Lectura crítica y revisión sistemática",
                    "Herramientas para la investigación",
                    "Evaluación económica de proyectos",
                    "Técnicas predictivas",
                    "Series temporales",
                    "Visualización de datos",
                    "Inglés avanzado",
                ],
            },
            {
                "semester": "3.er semestre · Modelar",
                "focus": "Tu investigación avanza con modelos, gestión y datos.",
                "subjects": [
                    "Seminario de investigación I",
                    "Innovación y gestión en la empresa",
                    "Legalidad y datos",
                    "Modelos lineales",
                    "Datos ómicos y su estadística",
                    "Gestión de bases de datos",
                    "Terminología en inglés en ciencia experimental I",
                ],
            },
            {
                "semester": "4.º semestre · Liderar",
                "focus": "Cierras tu investigación y fortaleces tu liderazgo.",
                "subjects": [
                    "Seminario de investigación II",
                    "Liderazgo y trabajo de grupos",
                    "Inteligencia emocional en la empresa",
                    "Tratamiento de datos en investigación",
                    "Datos y algoritmos",
                    "Aprendizaje de máquina",
                    "Terminología en inglés en ciencia experimental II",
                ],
            },
        ],
        "graduate_profile": [
            "Realizar investigación basada en proyectos, aplicar protocolos y liderar grupos de investigación.",
            "Ejecutar técnicas estadísticas clásicas, multivariantes, series temporales, modelos lineales y Big Data.",
            "Gestionar bases de datos SQL/NoSQL, entrenar modelos predictivos y publicar en revistas de impacto.",
            "Campo laboral: Analista o Científico de Datos, Big Data Architect, Data Quality Engineer, Chief Data Officer, Gestor de Proyectos en I+D y Audit Analyst.",
        ],
        "degree_requirements": [
            "100% de créditos acreditados (28 asignaturas en 4 semestres).",
            "1 tesis presentada y defendida (con director de tesis desde el 2.º semestre).",
            "Inglés comprensión de lectura acreditada.",
            "2 cursos en línea de hasta 20 horas: Redacción de trabajos científicos y Aspectos éticos de la citación al trabajo académico.",
        ],
        "whatsapp": "735 339 2795",
        "contact_email": "administracion@cocid.edu.mx",
        "tabulador_image_url": COCID_TABULADOR_IMAGE,
        "scholarship_tiers": COCID_SCHOLARSHIP_TIERS,
    },
    {
        "id": "cocid-maestria-machine-learning-ia-2027",
        "title": "Maestría en Machine Learning e Inteligencia Artificial",
        "institution": "Colegio COCID",
        "is_cocid": True,
        "category": "POSGRADO",
        "also_applies_to_becas": True,
        "academic_level": "MASTER",
        "country": "México",
        "region": "México",
        "modality": "ONLINE",
        "min_gpa": 8.0,
        "study_areas": [
            "Machine Learning",
            "Inteligencia Artificial",
            "Redes Neuronales Profundas",
            "Visión por Computador",
            "Procesamiento de Lenguaje Natural",
            "Sistemas Multiagente",
            "Biometría y Realidad Aumentada",
            "Python y R",
        ],
        "languages": ["Español", "Inglés (Inglés I y II incluidos en el plan)"],
        "coverage": COCID_COVERAGE_SUMMARY,
        "description": (
            "En 24 meses dominas los fundamentos teóricos y prácticos para diseñar, desarrollar, implementar y "
            "gestionar soluciones avanzadas de machine learning e inteligencia artificial: redes neuronales profundas, "
            "lingüística computacional, reconocimiento de habla, visión por computador, biometría y sistemas multiagente "
            "(RVOE 2025P04466 · Clave DGP 589509). Disponible también como opción a titulación."
        ),
        "opening_date": "2026-10-01",
        "deadline": "2027-09-15",
        "requirements": [
            "Licenciatura en ingeniería, ciencias computacionales, matemáticas o áreas científicas/humanísticas, o certificado total de estudios de licenciatura como opción a titulación.",
            "Conocimientos básicos de R o Python — o cursar el Bootcamp de nivelación gratuito la semana previa al inicio.",
            "Computadora con 8 GB de RAM (64 bits, preferentemente Windows), cámara, audífonos, internet estable y 80% de asistencia en línea.",
            "Documentación en PDF tras el registro: título/cédula o certificado previo, acta de nacimiento, CURP, cartas y solicitudes institucionales, y fotografía PNG 800×800 px.",
        ],
        "application_url": "https://posgrados.cocid.edu.mx/machine-learning-e-inteligencia-artificial/",
        "image_url": "/assets/scholarships/cocid/maestria-machine-learning-ia.jpeg",
        "is_active": True,
        "rvoe": "2025P04466",
        "dgp_code": "DGP 589509 · CCT 17PSU0206E",
        "duration": "4 semestres · 24 meses (20 asignaturas)",
        "start_date_label": "Septiembre 2027",
        "credits": 112,
        "schedule": "Viernes 4:00–8:00 pm y Sábados 9:00–12:00 h (hora centro de México)",
        "platform": "Plataforma 24/7 institucional (campus.cocid.edu.mx)",
        "bootcamp_note": "Bootcamp de nivelación en R y Python la semana previa al inicio",
        "tools": [
            "R",
            "Python",
            "Matlab",
            "TensorFlow",
            "PyTorch",
            "Pyro",
            "Scikit-learn",
            "Google Cloud",
            "Colab",
            "JavaScript",
            "Apache",
        ],
        "curriculum": [
            {
                "semester": "1.er semestre · Fundamentos",
                "focus": "Las bases para que una máquina razone, prediga y aprenda.",
                "subjects": [
                    "Planificación inteligente",
                    "Predicción estructurada estadística",
                    "Lingüística computacional",
                    "Técnicas de inteligencia artificial",
                    "Reconocimiento de formas y aprendizaje computacional",
                ],
            },
            {
                "semester": "2.º semestre · Redes",
                "focus": "De los algoritmos a los sistemas que operan en tiempo real.",
                "subjects": [
                    "Planificación de sistemas inteligentes en tiempo real",
                    "Reconocimiento de escritura y habla",
                    "Herramientas y aplicaciones de la inteligencia artificial",
                    "Redes neuronales artificiales",
                    "Programación gráfica",
                ],
            },
            {
                "semester": "3.er semestre · Avanzado",
                "focus": "Modelos avanzados y nuevos entornos para tu investigación.",
                "subjects": [
                    "Seminario de investigación I",
                    "Biometría",
                    "Aprendizaje automático avanzado",
                    "Realidad virtual y aumentada",
                    "Inglés I",
                ],
            },
            {
                "semester": "4.º semestre · Frontera",
                "focus": "Sistemas complejos y consolidación de tu tesis.",
                "subjects": [
                    "Seminario de investigación II",
                    "Computación natural",
                    "Sistemas multiagente y sistemas complejos adaptativos",
                    "Visión por computador",
                    "Inglés II",
                ],
            },
        ],
        "graduate_profile": [
            "Diseñar algoritmos avanzados e implementar modelos de visión por computador y procesamiento de lenguaje natural.",
            "Aplicar redes neuronales profundas, aprendizaje supervisado, no supervisado, por refuerzo y enfoques bioinspirados.",
            "Desarrollar sistemas autónomos en tiempo real, ajustar hiperparámetros y diseñar sistemas de IA éticos y responsables.",
            "Campo laboral: Científico de Datos, Ingeniero en Machine Learning, Especialista en IA/Visión/NLP, Arquitecto de Soluciones IA en la Nube, Robótica e IA y Ciberseguridad con IA.",
        ],
        "degree_requirements": [
            "100% de créditos acreditados (20 asignaturas en 4 semestres).",
            "1 proyecto final de tesis (con asesoría de protocolo desde el 1.er semestre y director desde el 2.º semestre).",
        ],
        "whatsapp": "735 339 2795",
        "contact_email": "administracion@cocid.edu.mx",
        "tabulador_image_url": COCID_TABULADOR_IMAGE,
        "scholarship_tiers": COCID_SCHOLARSHIP_TIERS,
    },
    {
        "id": "cocid-doctorado-investigacion-ia-2027",
        "title": "Doctorado en Investigación e Inteligencia Artificial",
        "institution": "Colegio COCID",
        "is_cocid": True,
        "category": "POSGRADO",
        "also_applies_to_becas": True,
        "academic_level": "DOCTORATE",
        "country": "México",
        "region": "México",
        "modality": "ONLINE",
        "min_gpa": 8.5,
        "study_areas": [
            "Investigación Científica e IA",
            "Redes Neuronales Profundas",
            "Procesamiento de Lenguaje Natural",
            "Visión por Computadora",
            "Computación Cuántica",
            "Sistemas Multiagente y Robótica",
            "Bioinformática y Estadística Bayesiana",
        ],
        "languages": ["Español", "Inglés (Inglés Académico I y II incluidos)"],
        "coverage": COCID_COVERAGE_SUMMARY,
        "description": (
            "Doctorado teórico-práctico (RVOE 2026P05096 · 4 semestres · 112 créditos) para generar conocimiento "
            "científico original en la frontera de la Inteligencia Artificial y la Ciencia de Datos. Incluye biblioteca "
            "virtual (>500 volúmenes), dirección de tesis desde 1.er semestre, Bootcamp de nivelación en agosto 2027 y "
            "opción internacional de Doble Grado en Cotutela con la Universidad de Málaga, España."
        ),
        "opening_date": "2026-10-01",
        "deadline": "2027-09-15",
        "requirements": [
            "Grado de Maestría en áreas científicas o humanísticas (o por obtenerlo).",
            "Conocimientos básicos de R o Python — o cursar el Bootcamp de nivelación en agosto de 2027 incluido en el programa.",
            "Para régimen de Cotutela con la Universidad de Málaga (opcional): licenciatura/maestría afín en ingeniería informática, IA, matemáticas, estadística o física, estancia de hasta 6 meses y publicación de 2 artículos Q1/Q2.",
            "Documentación en PDF tras el registro: título/cédula y certificado de maestría, acta de nacimiento, CURP, cartas y solicitudes institucionales, y fotografía PNG 800×800 px.",
        ],
        "application_url": "https://posgrados.cocid.edu.mx/doctorado-en-investigacion-e-inteligencia-artificial/",
        "image_url": "/assets/scholarships/cocid/doctorado-investigacion-ia.jpeg",
        "is_active": True,
        "rvoe": "2026P05096",
        "dgp_code": "CCT 17PSU0206E · Institución DGP 170283",
        "duration": "4 semestres · 2 años (20 asignaturas)",
        "start_date_label": "Septiembre 2027 (Convocatoria Enero 2027)",
        "credits": 112,
        "schedule": "Viernes 4:00–8:00 pm y Sábados 9:00–12:00 h (80% de asistencia)",
        "platform": "Plataforma 24/7 (campus.cocid.edu.mx · +500 volúmenes en biblioteca virtual)",
        "bootcamp_note": "Bootcamp de nivelación en R y Python incluido en agosto de 2027",
        "tools": [
            "R",
            "Python",
            "MATLAB",
            "TensorFlow",
            "PyTorch",
            "Pyro",
            "Scikit-learn",
            "Google Cloud",
            "Colab",
            "JavaScript",
            "Apache",
        ],
        "curriculum": [
            {
                "semester": "1.er semestre · Fundamentos",
                "focus": "Bases matemáticas, estadísticas y de programación para investigar con IA.",
                "subjects": [
                    "Metodología de la investigación científica y epistemología de la IA",
                    "Fundamentos matemáticos para la inteligencia artificial",
                    "Modelos probabilísticos y estadística bayesiana",
                    "Programación avanzada para ciencia de datos",
                    "Arquitectura de redes neuronales profundas",
                ],
            },
            {
                "semester": "2.º semestre · Aprendizaje y lenguaje",
                "focus": "Modelos de aprendizaje automático, procesamiento del lenguaje y gestión de proyectos.",
                "subjects": [
                    "Gestión de proyectos en investigación e innovación tecnológica",
                    "Ciencia de datos en bioinformática",
                    "Procesamiento de lenguaje natural",
                    "Aprendizaje automático supervisado y no supervisado",
                    "Inglés académico I",
                ],
            },
            {
                "semester": "3.er semestre · Investigación aplicada",
                "focus": "Tu investigación toma forma: visión por computadora, optimización y ética.",
                "subjects": [
                    "Seminario de investigación I",
                    "IA en proyectos de educación personalizada",
                    "Ética en proyectos de IA",
                    "Algoritmos evolutivos y optimización inteligente",
                    "Visión por computadora y reconocimiento de imágenes",
                ],
            },
            {
                "semester": "4.º semestre · Frontera y tesis",
                "focus": "Temas de frontera y cierre de tu tesis doctoral.",
                "subjects": [
                    "Seminario de investigación II",
                    "Minería de datos y Big Data Analytics",
                    "Computación cuántica",
                    "Sistemas multiagente y robótica autónoma",
                    "Inglés académico II",
                ],
            },
        ],
        "graduate_profile": [
            "Generar conocimiento científico original en la frontera de la IA, ML/Deep Learning, NLP, visión por computadora, optimización evolutiva y computación cuántica.",
            "Liderar proyectos multidisciplinarios de I+D y publicar resultados de alto impacto con compromiso ético y gobernanza en IA.",
            "Campo laboral: Investigador Científico / Posdoctoral, Profesor Universitario, AI Research Scientist/Engineer, Especialista en NLP y Visión, Director de I+D y Chief AI Officer.",
        ],
        "degree_requirements": [
            "112 créditos acreditados (4 semestres, 20 asignaturas).",
            "1 tesis doctoral defendida (asesoría de protocolo y director desde el 1.er semestre).",
            "Artículo científico publicado en revista Q1 o Q2 (2 artículos en caso de optar por Cotutela con la Universidad de Málaga).",
        ],
        "cotutela_note": (
            "Opción de Cotutela Internacional (Doble Título): obtén el grado de Doctor por COCID (México) y Doctor en "
            "Tecnologías Informáticas por la Universidad de Málaga (España) mediante una sola investigación y defensa única, "
            "con estancia de hasta 6 meses en la E.T.S. de Ingeniería Informática de Málaga."
        ),
        "whatsapp": "735 339 2795",
        "contact_email": "administracion@cocid.edu.mx",
        "tabulador_image_url": COCID_TABULADOR_IMAGE,
        "scholarship_tiers": COCID_SCHOLARSHIP_TIERS,
    },

    # ==========================================================
    # INSTITUCIONES EXTERNAS (Nacionales e Internacionales)
    # ==========================================================
    {
        "id": "ext-secihti-posgrados-2027",
        "title": "Becas Nacionales para Estudios de Posgrado SECIHTI (antes CONAHCYT)",
        "institution": "SECIHTI / Gobierno de México",
        "is_cocid": False,
        "category": "BECA",
        "academic_level": "MASTER",
        "country": "México",
        "region": "México",
        "modality": "PRESENCIAL",
        "min_gpa": 8.0,
        "study_areas": [
            "Ciencia de Datos",
            "Inteligencia Artificial",
            "Ingeniería",
            "Ciencias Exactas",
            "Biotecnología",
            "Ciencias Sociales",
            "Educación",
        ],
        "languages": ["Español"],
        "coverage": "Manutención mensual oficial (4.5 a 6 UMAs) + apoyo de servicio médico ISSSTE",
        "description": (
            "Apoyo económico federal para estudiantes aceptados en programas de maestría o doctorado "
            "presenciales inscritos en el Sistema Nacional de Posgrados (SNP) en instituciones mexicanas."
        ),
        "opening_date": "2026-10-01",
        "deadline": "2027-03-31",
        "requirements": [
            "Carta de aceptación definitiva en un programa registrado en el SNP.",
            "Promedio mínimo de 7.8 a 8.0 en estudios anteriores.",
            "Registro actualizado de CVU ante SECIHTI.",
            "Dedicación de tiempo completo al programa de posgrado.",
        ],
        "application_url": "https://secihti.mx/becas_posgrados/",
        "image_url": "/assets/scholarships/external-mexico-research.svg",
        "is_active": True,
    },
    {
        "id": "ext-fundacion-carolina-2027",
        "title": "Becas de Posgrado y Estancias en España - Fundación Carolina",
        "institution": "Fundación Carolina",
        "is_cocid": False,
        "category": "BECA",
        "academic_level": "MASTER",
        "country": "España",
        "region": "Europa",
        "modality": "PRESENCIAL",
        "min_gpa": 8.5,
        "study_areas": [
            "Ciencia de Datos",
            "Ingeniería",
            "Sustentabilidad y Energía",
            "Derecho y Políticas Públicas",
            "Economía y Finanzas",
            "Educación",
        ],
        "languages": ["Español", "Inglés B2 (según programa)"],
        "coverage": "Hasta 100% matrícula + boleto aéreo redondo + seguro médico + ayuda mensual",
        "description": (
            "Programa de cooperación iberoamericana para cursar másteres oficiales y doctorados en "
            "prestigiosas universidades españolas en áreas estratégicas de desarrollo."
        ),
        "opening_date": "2026-11-01",
        "deadline": "2027-03-10",
        "requirements": [
            "Nacionalidad de algún país de la Comunidad Iberoamericana (incluido México).",
            "Contar con título universitario al momento de formalizar la candidatura.",
            "Excelente expediente académico y cartas de motivación/referencia.",
        ],
        "application_url": "https://www.fundacioncarolina.es/formacion/presentacion/",
        "image_url": "/assets/scholarships/external-europe.svg",
        "is_active": True,
    },
    {
        "id": "ext-santander-open-academy-2027",
        "title": "Beca Santander Open Academy | Tecnología, IA y Liderazgo Digital",
        "institution": "Santander Open Academy",
        "is_cocid": False,
        "category": "CURSO",
        "academic_level": "ALL",
        "country": "Global (Online)",
        "region": "Global",
        "modality": "ONLINE",
        "min_gpa": 7.5,
        "study_areas": [
            "Inteligencia Artificial",
            "Ciencia de Datos",
            "Desarrollo Web",
            "Administración y Finanzas",
            "Inglés Profesional",
            "Habilidades Digitales",
        ],
        "languages": ["Español", "Inglés"],
        "coverage": "Beca 100% matrícula en cursos certificados con socios internacionales",
        "description": (
            "Programa abierto de formación continua 100% en línea impulsado por Banco Santander "
            "para capacitar a estudiantes y profesionales en IA generativa, análisis de datos e idiomas."
        ),
        "opening_date": "2026-10-15",
        "deadline": "2027-01-25",
        "requirements": [
            "Ser mayor de 18 años y registrarse en Santander Open Academy.",
            "Completar la evaluación diagnóstica inicial en plataforma.",
            "Disponibilidad para concluir la certificación en modalidad autodirigida.",
        ],
        "application_url": "https://app.santanderopenacademy.com/es/program",
        "image_url": "/assets/scholarships/external-online-course.svg",
        "is_active": True,
    },
    {
        "id": "ext-oea-academicas-2027",
        "title": "Programa de Becas Académicas para Posgrado e Investigación OEA",
        "institution": "Organización de los Estados Americanos (OEA)",
        "is_cocid": False,
        "category": "BECA",
        "academic_level": "MASTER",
        "country": "Estados Unidos / Latinoamérica",
        "region": "Norteamérica",
        "modality": "HIBRIDO",
        "min_gpa": 8.5,
        "study_areas": [
            "Ingeniería",
            "Ciencias Sociales",
            "Sustentabilidad",
            "Administración Pública",
            "Educación",
            "Tecnología",
        ],
        "languages": ["Español", "Inglés B2 (TOEFL / IELTS)"],
        "coverage": "Hasta USD $10,000 por año académico para matrícula, transporte y seguro",
        "description": (
            "Becas internacionales destinadas a ciudadanos de los Estados Miembros de la OEA para "
            "realizar estudios de maestría, doctorado o investigación en universidades de la red."
        ),
        "opening_date": "2026-10-20",
        "deadline": "2027-02-20",
        "requirements": [
            "Ciudadanía o residencia permanente de un Estado Miembro de la OEA.",
            "Título universitario y certificado oficial de idioma del país destino.",
            "Dos cartas de recomendación académica y carta de admisión universitaria.",
        ],
        "application_url": "https://www.oas.org/es/becas/",
        "image_url": "/assets/scholarships/external-northamerica.svg",
        "is_active": True,
    },
    {
        "id": "ext-fulbright-comexus-2027",
        "title": "Beca Fulbright-García Robles para Posgrado en Estados Unidos",
        "institution": "COMEXUS (México - EE. UU.)",
        "is_cocid": False,
        "category": "BECA",
        "academic_level": "DOCTORATE",
        "country": "Estados Unidos",
        "region": "Norteamérica",
        "modality": "PRESENCIAL",
        "min_gpa": 9.0,
        "study_areas": [
            "Inteligencia Artificial",
            "Ciencia de Datos",
            "Ingeniería",
            "Ciencias de la Salud",
            "Ciencias Sociales",
            "Políticas Públicas",
        ],
        "languages": ["Inglés C1 (TOEFL iBT 90+ / IELTS 7.0+)", "Español"],
        "coverage": "Hasta USD $25,000 anuales + trámite de visa J-1 + asesoría de admisión",
        "description": (
            "Una de las becas binacionales de posgrado más prestigiosas para mexicanos que buscan cursar "
            "maestrías o doctorados de tiempo completo en universidades de los Estados Unidos."
        ),
        "opening_date": "2026-09-01",
        "deadline": "2027-02-10",
        "requirements": [
            "Nacionalidad mexicana y título profesional previo al inicio de estudios.",
            "Promedio general mínimo de 8.5 a 9.0 (recomendado).",
            "Certificación vigente de inglés TOEFL iBT (90+) o IELTS (7.0+) y examen GRE.",
        ],
        "application_url": "https://www.comexus.org.mx/",
        "image_url": "/assets/scholarships/external-northamerica.svg",
        "is_active": True,
    },
    {
        "id": "ext-unam-posgrado-computacion-2027",
        "title": "Posgrado en Ciencia e Ingeniería de la Computación - UNAM",
        "institution": "Universidad Nacional Autónoma de México (UNAM)",
        "is_cocid": False,
        "category": "POSGRADO",
        "academic_level": "MASTER",
        "country": "México",
        "region": "México",
        "modality": "PRESENCIAL",
        "min_gpa": 8.0,
        "study_areas": [
            "Inteligencia Artificial",
            "Ciencia de Datos",
            "Computación Científica",
            "Ingeniería de Software",
            "Redes y Seguridad",
        ],
        "languages": ["Español", "Inglés (Comprensión de lectura)"],
        "coverage": "Educación pública gratuita + postulación directa a beca nacional de manutención",
        "description": (
            "Programa de excelencia en investigación y desarrollo computacional impartido por la UNAM "
            "(IIMAS, Facultad de Ciencias y Facultad de Ingeniería) con líneas de IA y supercómputo."
        ),
        "opening_date": "2026-11-01",
        "deadline": "2027-04-15",
        "requirements": [
            "Título de licenciatura en Ciencias de la Computación, Ingeniería o Matemáticas.",
            "Promedio mínimo de 8.0 y aprobación de examen de conocimientos generales.",
            "Constancia de comprensión de lectura en inglés expedida por ENALLT.",
        ],
        "application_url": "https://www.posgrado.unam.mx/",
        "image_url": "/assets/scholarships/external-mexico-research.svg",
        "is_active": True,
    },
    {
        "id": "ext-chevening-uk-2026",
        "title": "Becas Chevening de Maestría en el Reino Unido (Cierre Próximo)",
        "institution": "Gobierno del Reino Unido (FCDO)",
        "is_cocid": False,
        "category": "BECA",
        "academic_level": "MASTER",
        "country": "Reino Unido",
        "region": "Europa",
        "modality": "PRESENCIAL",
        "min_gpa": 8.5,
        "study_areas": [
            "Inteligencia Artificial",
            "Sustentabilidad y Energía",
            "Políticas Públicas",
            "Administración y Finanzas",
            "Derecho",
            "Innovación",
        ],
        "languages": ["Inglés C1 (IELTS 6.5+ / TOEFL)"],
        "coverage": "100% matrícula universitaria + estipendio mensual + vuelos y visa UK",
        "description": (
            "Programa global de becas del gobierno británico dirigido a futuros líderes con al menos "
            "dos años de experiencia laboral/profesional para estudiar una maestría de un año en Reino Unido."
        ),
        "opening_date": "2026-08-15",
        "deadline": "2026-12-12",
        "requirements": [
            "Título de licenciatura y al menos 2 años (2,800 horas) de experiencia laboral.",
            "Aplicar a tres programas elegibles de maestría en universidades del Reino Unido.",
            "Compromiso de retorno al país de origen por al menos 2 años al finalizar.",
        ],
        "application_url": "https://www.chevening.org/scholarships/",
        "image_url": "/assets/scholarships/external-europe.svg",
        "is_active": True,
    },
    {
        "id": "ext-daad-epos-alemania-2027",
        "title": "Becas DAAD EPOS para Maestrías y Doctorados en Alemania",
        "institution": "DAAD (Servicio Alemán de Intercambio Académico)",
        "is_cocid": False,
        "category": "POSGRADO",
        "academic_level": "DOCTORATE",
        "country": "Alemania",
        "region": "Europa",
        "modality": "PRESENCIAL",
        "min_gpa": 8.5,
        "study_areas": [
            "Sustentabilidad y Energía",
            "Ingeniería",
            "Salud Pública",
            "Ciencias Ambientales",
            "Economía del Desarrollo",
        ],
        "languages": ["Inglés B2/C1 (IELTS / TOEFL)", "Alemán (opcional según programa)"],
        "coverage": "Estipendio mensual €992 (Maestría) o €1,300 (Doctorado) + seguro y vuelos",
        "description": (
            "Posgrados relacionados con el desarrollo sostenible impartidos mayoritariamente en inglés "
            "en universidades alemanas públicas de alto prestigio."
        ),
        "opening_date": "2026-10-01",
        "deadline": "2027-05-30",
        "requirements": [
            "Título de licenciatura/maestría obtenido en los últimos 6 años.",
            "Mínimo 2 años de experiencia profesional relevante.",
            "Certificación de idioma inglés (IELTS 6.0+ / TOEFL iBT 80+) o alemán.",
        ],
        "application_url": "https://www.daad.mx/es/",
        "image_url": "/assets/scholarships/external-europe.svg",
        "is_active": True,
    },
    {
        "id": "ext-coursera-ml-stanford-2027",
        "title": "Especialización en Machine Learning e IA Generativa (Stanford Online / DeepLearning.AI)",
        "institution": "Stanford Online / Coursera",
        "is_cocid": False,
        "category": "CURSO",
        "academic_level": "ALL",
        "country": "Global (Online)",
        "region": "Global",
        "modality": "ONLINE",
        "min_gpa": 7.0,
        "study_areas": [
            "Inteligencia Artificial",
            "Machine Learning",
            "Ciencia de Datos",
            "Deep Learning",
            "Python",
        ],
        "languages": ["Inglés (Subtítulos en Español)"],
        "coverage": "Ayuda financiera / beca hasta del 90% previa solicitud en plataforma",
        "description": (
            "Ruta de especialización técnica internacional impartida por Andrew Ng para dominar modelos "
            "supervisados, redes neuronales y arquitecturas modernas de aprendizaje automático."
        ),
        "opening_date": "2026-09-01",
        "deadline": "2027-06-30",
        "requirements": [
            "Conocimientos básicos de álgebra y programación en Python.",
            "Solicitud de ayuda económica dentro del portal oficial si se requiere beca.",
        ],
        "application_url": "https://www.coursera.org/",
        "image_url": "/assets/scholarships/external-online-course.svg",
        "is_active": True,
    },

    # ==========================================================
    # REGISTRO VENCIDO (Para demostración de filtrado automático por fecha)
    # ==========================================================
    {
        "id": "ext-expired-erasmus-2026",
        "title": "Erasmus Mundus Joint Masters (Ciclo Otoño 2026 - Convocatoria Cerrada)",
        "institution": "Comisión Europea",
        "is_cocid": False,
        "category": "BECA",
        "academic_level": "MASTER",
        "country": "Unión Europea",
        "region": "Europa",
        "modality": "PRESENCIAL",
        "min_gpa": 8.5,
        "study_areas": ["Ciencia de Datos", "Ingeniería", "Biotecnología"],
        "languages": ["Inglés C1"],
        "coverage": "Beca completa europea €1,400 mensuales + matrícula",
        "description": "Convocatoria histórica cerrada utilizada por el sistema para validar la exclusión automática por vigencia.",
        "opening_date": "2026-06-01",
        "deadline": "2026-10-15",
        "requirements": ["Título universitario y nivel de inglés C1."],
        "application_url": "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en",
        "image_url": "/assets/scholarships/external-europe.svg",
        "is_active": True,
    },
]


class ScholarshipCatalogStore:
    """Almacén persistente en JSON estructurado para convocatorias de becas, cursos y posgrados."""

    def __init__(self, catalog_path: str = CATALOG_FILE_PATH):
        self.catalog_path = catalog_path
        self._lock = threading.Lock()
        self._ensure_seeded()

    def _ensure_seeded(self) -> None:
        os.makedirs(os.path.dirname(self.catalog_path), exist_ok=True)
        if not os.path.exists(self.catalog_path):
            now = _now_iso()
            seeded = []
            for item in DEFAULT_SCHOLARSHIPS_CATALOG:
                rec = dict(item)
                rec.setdefault("created_at", now)
                rec.setdefault("updated_at", now)
                seeded.append(rec)
            self._write_raw(seeded)
            return

        # Sincronizar los 5 programas oficiales del Colegio COCID si aún tienen versión previa sin plan/datos web reales
        try:
            with open(self.catalog_path, "r", encoding="utf-8") as f:
                existing = json.load(f)
            if isinstance(existing, list):
                defaults_by_id = {d["id"]: d for d in DEFAULT_SCHOLARSHIPS_CATALOG}
                changed = False
                for idx, rec in enumerate(existing):
                    rec_id = rec.get("id")
                    if rec_id in COCID_OFFICIAL_PROGRAM_URLS and rec_id in defaults_by_id:
                        default_rec = defaults_by_id[rec_id]
                        if (
                            not rec.get("curriculum")
                            or not rec.get("graduate_profile")
                            or rec.get("application_url") != default_rec["application_url"]
                            or rec.get("rvoe") != default_rec.get("rvoe")
                        ):
                            updated = dict(default_rec)
                            updated["created_at"] = rec.get("created_at", _now_iso())
                            updated["updated_at"] = _now_iso()
                            existing[idx] = updated
                            changed = True
                if changed:
                    self._write_raw(existing)
        except Exception:
            pass

    def _read_raw(self) -> List[dict]:
        self._ensure_seeded()
        with open(self.catalog_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        if not isinstance(data, list):
            return []
        return data

    def _write_raw(self, items: List[dict]) -> None:
        os.makedirs(os.path.dirname(self.catalog_path), exist_ok=True)
        tmp_path = f"{self.catalog_path}.tmp"
        with open(tmp_path, "w", encoding="utf-8") as f:
            json.dump(items, f, ensure_ascii=False, indent=2)
        os.replace(tmp_path, self.catalog_path)

    def list_all(self) -> List[ScholarshipCatalogItem]:
        with self._lock:
            raw_items = self._read_raw()
        result: List[ScholarshipCatalogItem] = []
        for raw in raw_items:
            try:
                result.append(ScholarshipCatalogItem(**raw))
            except Exception as e:
                print(f"[ScholarshipCatalogStore] Registro omitido por formato inválido: {e}")
        return result

    def get_by_id(self, item_id: str) -> Optional[ScholarshipCatalogItem]:
        for item in self.list_all():
            if item.id == item_id:
                return item
        return None

    def create(self, payload: ScholarshipCreateRequest) -> ScholarshipCatalogItem:
        with self._lock:
            raw_items = self._read_raw()
            now = _now_iso()
            slug_prefix = "cocid" if payload.is_cocid else "ext"
            new_id = f"{slug_prefix}-{uuid.uuid4().hex[:10]}"
            new_record = payload.model_dump()
            new_record["modality"] = _canonical_modality(new_record.get("modality", "ONLINE"))
            new_record["id"] = new_id
            new_record["created_at"] = now
            new_record["updated_at"] = now
            if payload.is_cocid and "cocid" not in new_record["institution"].lower():
                new_record["institution"] = "Colegio COCID"
            if payload.is_cocid and not new_record.get("scholarship_tiers"):
                new_record["scholarship_tiers"] = COCID_SCHOLARSHIP_TIERS
                new_record["tabulador_image_url"] = COCID_TABULADOR_IMAGE
                new_record["also_applies_to_becas"] = True
            raw_items.insert(0, new_record)
            self._write_raw(raw_items)
            return ScholarshipCatalogItem(**new_record)

    def update(self, item_id: str, payload: ScholarshipUpdateRequest) -> Optional[ScholarshipCatalogItem]:
        with self._lock:
            raw_items = self._read_raw()
            updates = payload.model_dump(exclude_unset=True)
            if "modality" in updates and updates["modality"] is not None:
                updates["modality"] = _canonical_modality(str(updates["modality"]))
            for idx, item in enumerate(raw_items):
                if item.get("id") == item_id:
                    updated = {**item, **updates, "updated_at": _now_iso()}
                    raw_items[idx] = updated
                    self._write_raw(raw_items)
                    return ScholarshipCatalogItem(**updated)
        return None

    def delete(self, item_id: str) -> bool:
        with self._lock:
            raw_items = self._read_raw()
            filtered = [item for item in raw_items if item.get("id") != item_id]
            if len(filtered) == len(raw_items):
                return False
            self._write_raw(filtered)
            return True


catalog_store = ScholarshipCatalogStore()

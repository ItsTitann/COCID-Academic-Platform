from typing import List, Dict, Any
from .models import LsmGlossaryItem

LSM_ACADEMIC_GLOSSARY: List[Dict[str, Any]] = [
    # =========================================================================
    # 1. DACTILOLOGÍA Y ABECEDARIO COMPLETO OFICIAL DE LA LSM (A - Z + Ñ)
    # =========================================================================
    {
        "id": "alpha-a",
        "name": "A",
        "category": "alphabet",
        "description": "Puño cerrado con los cuatro dedos flexionados firmemente sobre la palma y el pulgar apoyado verticalmente al costado exterior del dedo índice.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Puño cerrado, pulgar vertical adherido al lateral del índice."
    },
    {
        "id": "alpha-b",
        "name": "B",
        "category": "alphabet",
        "description": "Los cuatro dedos (índice, medio, anular y meñique) completamente extendidos y juntos apuntando hacia arriba; el pulgar flexionado cruzando sobre la palma.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Cuatro dedos verticales rectos y juntos, pulgar plegado al frente de la palma."
    },
    {
        "id": "alpha-c",
        "name": "C",
        "category": "alphabet",
        "description": "Todos los dedos y el pulgar curvados hacia adelante formando claramente la silueta en arco o semicírculo de la letra 'C' vista de perfil.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Mano semicerrada con pulgar y dedos formando un arco curvo."
    },
    {
        "id": "alpha-d",
        "name": "D",
        "category": "alphabet",
        "description": "Dedo índice extendido verticalmente apuntando hacia arriba, mientras la punta del pulgar toca las puntas de los dedos medio, anular y meñique formando un círculo en la base.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Índice erecto vertical, los demás dedos forman un círculo con la yema del pulgar."
    },
    {
        "id": "alpha-e",
        "name": "E",
        "category": "alphabet",
        "description": "Los cuatro dedos doblados por las articulaciones intermedias hacia la palma, con las puntas de las uñas descansando sobre la yema del pulgar doblado horizontalmente.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Puntas de los cuatro dedos flexionadas apoyadas sobre la yema del pulgar."
    },
    {
        "id": "alpha-f",
        "name": "F",
        "category": "alphabet",
        "description": "Dedo índice y pulgar unidos por las yemas formando un círculo (pinza), mientras los dedos medio, anular y meñique se mantienen extendidos hacia arriba.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Índice y pulgar en pinza circular; medio, anular y meñique extendidos rectos."
    },
    {
        "id": "alpha-g",
        "name": "G",
        "category": "alphabet",
        "description": "Dedo índice y pulgar extendidos horizontalmente hacia el frente en pinza abierta paralela; los dedos medio, anular y meñique permanecen flexionados.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Índice y pulgar apuntando al frente paralelos; restantes tres dedos cerrados."
    },
    {
        "id": "alpha-h",
        "name": "H",
        "category": "alphabet",
        "description": "Dedos índice y medio extendidos horizontalmente juntos hacia el frente/lado; el pulgar descansa apoyado sobre los dedos anular y meñique flexionados.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Índice y medio horizontales juntos; anular y meñique doblados bajo el pulgar."
    },
    {
        "id": "alpha-i",
        "name": "I",
        "category": "alphabet",
        "description": "Puño completamente cerrado con únicamente el dedo meñique extendido verticalmente hacia arriba; el pulgar sujeta el índice y medio.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Solo meñique erecto vertical, puño firmemente cerrado."
    },
    {
        "id": "alpha-j",
        "name": "J",
        "category": "alphabet",
        "description": "Partiendo de la postura de la 'I' (meñique extendido), la mano desciende y realiza un giro en gancho hacia adentro dibujando la letra 'J' en el espacio.",
        "signType": "DYNAMIC",
        "difficulty": "Intermedio",
        "handConfiguration": "Meñique extendido trazando una trayectoria curva en gancho hacia abajo."
    },
    {
        "id": "alpha-k",
        "name": "K",
        "category": "alphabet",
        "description": "Dedos índice y medio extendidos hacia arriba en horquilla ('V'), con la yema del pulgar colocada entre ambos en la base; anular y meñique flexionados.",
        "signType": "STATIC",
        "difficulty": "Intermedio",
        "handConfiguration": "Índice y medio en 'V' hacia arriba con el pulgar insertado en medio."
    },
    {
        "id": "alpha-l",
        "name": "L",
        "category": "alphabet",
        "description": "Dedo índice extendido verticalmente hacia arriba y dedo pulgar extendido horizontalmente en ángulo de 90 grados, formando la silueta exacta de la letra 'L'.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Índice y pulgar formando un ángulo recto perfecto (90°); otros tres flexionados."
    },
    {
        "id": "alpha-m",
        "name": "M",
        "category": "alphabet",
        "description": "Los tres dedos centrales (índice, medio y anular) flexionados hacia abajo sobre el pulgar, asemejando los tres trazos o montículos de la 'M'.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Tres dedos (índice, medio, anular) doblados apuntando hacia abajo sobre el pulgar."
    },
    {
        "id": "alpha-n",
        "name": "N",
        "category": "alphabet",
        "description": "Los dos dedos (índice y medio) flexionados hacia abajo sobre el pulgar, asemejando los dos trazos o montículos de la 'N'; anular y meñique recogidos.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Dos dedos (índice y medio) doblados apuntando hacia abajo sobre el pulgar."
    },
    {
        "id": "alpha-ene",
        "name": "Ñ",
        "category": "alphabet",
        "description": "Misma postura manual que la letra 'N' (índice y medio hacia abajo), a la que se le añade un movimiento dinámico de oscilación o vaivén horizontal de la muñeca.",
        "signType": "DYNAMIC",
        "difficulty": "Intermedio",
        "handConfiguration": "Configuración en 'N' oscilando rítmicamente de lado a lado con la muñeca."
    },
    {
        "id": "alpha-o",
        "name": "O",
        "category": "alphabet",
        "description": "Todos los dedos curvados uniéndose suavemente por sus yemas con la punta del pulgar para formar una forma ovalada o redonda ('O') perfectamente visible.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Dedos curvados en círculo cerrado perfecto tocando la yema del pulgar."
    },
    {
        "id": "alpha-p",
        "name": "P",
        "category": "alphabet",
        "description": "Configuración idéntica a la letra 'K' (índice y medio en horquilla con pulgar intermedio), pero orientada horizontalmente o apuntando hacia adelante.",
        "signType": "STATIC",
        "difficulty": "Intermedio",
        "handConfiguration": "Postura de 'K' orientada horizontalmente hacia el frente."
    },
    {
        "id": "alpha-q",
        "name": "Q",
        "category": "alphabet",
        "description": "Dedos índice y pulgar en pinza abierta apuntando hacia abajo (silueta invertida de la 'G' orientada hacia el suelo); los tres dedos restantes flexionados.",
        "signType": "STATIC",
        "difficulty": "Intermedio",
        "handConfiguration": "Pinza abierta de índice y pulgar orientada verticalmente hacia abajo."
    },
    {
        "id": "alpha-r",
        "name": "R",
        "category": "alphabet",
        "description": "Dedos índice y medio completamente extendidos verticalmente y cruzados entre sí (el dedo medio montado sobre el índice); anular y meñique retenidos por el pulgar.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Índice y medio extendidos y cruzados en hélice; restantes flexionados."
    },
    {
        "id": "alpha-s",
        "name": "S",
        "category": "alphabet",
        "description": "Puño completamente cerrado con el pulgar cruzado horizontalmente por delante de los cuatro dedos (cubriendo el índice y medio).",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Puño cerrado con el pulgar cruzando horizontalmente al frente de los dedos."
    },
    {
        "id": "alpha-t",
        "name": "T",
        "category": "alphabet",
        "description": "Puño cerrado con el pulgar insertado y asomando verticalmente entre el dedo índice y el dedo medio.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Puño cerrado con la punta del pulgar sobresaliendo entre índice y medio."
    },
    {
        "id": "alpha-u",
        "name": "U",
        "category": "alphabet",
        "description": "Dedos índice y medio extendidos verticalmente juntos y paralelos; el pulgar retiene los dedos anular y meñique flexionados sobre la palma.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Índice y medio verticales y pegados uno al otro; pulgar sujeta los restantes."
    },
    {
        "id": "alpha-v",
        "name": "V",
        "category": "alphabet",
        "description": "Dedos índice y medio extendidos verticalmente y separados en ángulo formando una 'V' (victoria); el pulgar sujeta los dedos anular y meñique.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Índice y medio en 'V' de victoria separados en horquilla abierta."
    },
    {
        "id": "alpha-w",
        "name": "W",
        "category": "alphabet",
        "description": "Dedos índice, medio y anular extendidos verticalmente y separados entre sí formando un tridente o 'W'; el pulgar sujeta el meñique flexionado.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Tres dedos centrales extendidos en tridente; pulgar sostiene el meñique."
    },
    {
        "id": "alpha-x",
        "name": "X",
        "category": "alphabet",
        "description": "Dedo índice curvado en forma de gancho apuntando hacia el frente, mientras los demás dedos permanecen flexionados y el pulgar los retiene.",
        "signType": "STATIC",
        "difficulty": "Intermedio",
        "handConfiguration": "Índice encorvado en forma de garfio hacia adelante; otros dedos cerrados."
    },
    {
        "id": "alpha-y",
        "name": "Y",
        "category": "alphabet",
        "description": "Dedos pulgar y meñique extendidos en extremos opuestos (gesto hawaiano / shaka), con los tres dedos centrales (índice, medio, anular) flexionados en puño.",
        "signType": "STATIC",
        "difficulty": "Básico",
        "handConfiguration": "Pulgar y meñique extendidos hacia los lados; tres dedos centrales cerrados."
    },
    {
        "id": "alpha-z",
        "name": "Z",
        "category": "alphabet",
        "description": "Dedo índice extendido apuntando hacia el frente que traza dinámicamente en el aire los tres trazos en zigzag de la letra 'Z'.",
        "signType": "DYNAMIC",
        "difficulty": "Intermedio",
        "handConfiguration": "Índice extendido trazando una trayectoria en zigzag ('Z') en el aire."
    },

    # =========================================================================
    # 2. VOCABULARIO ACADÉMICO INSTITUCIONAL (DINÁMICAS Y BIMANUALES)
    # =========================================================================
    {
        "id": "acad-universidad",
        "name": "UNIVERSIDAD",
        "category": "academic_vocabulary",
        "description": "Configuración en 'U' desplazándose en semicírculo amplio frente al pecho hacia adelante, representando la universalidad del saber.",
        "signType": "DYNAMIC",
        "difficulty": "Intermedio",
        "handConfiguration": "Mano dominante en letra 'U' realizando trayectoria en arco horizontal."
    },
    {
        "id": "acad-profesor",
        "name": "PROFESOR",
        "category": "academic_vocabulary",
        "description": "Mano en 'P' o palma abierta que parte de la sien y se proyecta hacia adelante en dirección a los alumnos, simbolizando la transmisión del conocimiento.",
        "signType": "DYNAMIC",
        "difficulty": "Intermedio",
        "handConfiguration": "Mano en 'P' proyectada desde la frente/sien hacia el frente."
    },
    {
        "id": "acad-estudiante",
        "name": "ESTUDIANTE",
        "category": "academic_vocabulary",
        "description": "La mano dominante toma metafóricamente información desde la palma abierta no dominante (libro) y la lleva hacia la frente/mente.",
        "signType": "DYNAMIC",
        "difficulty": "Intermedio",
        "handConfiguration": "Bimanual: Palma base horizontal y mano activa elevándose hacia la sien."
    },
    {
        "id": "acad-biblioteca",
        "name": "BIBLIOTECA",
        "category": "academic_vocabulary",
        "description": "Configuración en 'B' que se desplaza horizontalmente o gesto bimanual que simula la apertura cuidadosa de las páginas de un libro académico.",
        "signType": "DYNAMIC",
        "difficulty": "Avanzado",
        "handConfiguration": "Bimanual: Palmas juntas abriéndose en abanico."
    },
    {
        "id": "acad-examen",
        "name": "EXAMEN",
        "category": "academic_vocabulary",
        "description": "Mano dominante en pinza o simulando la escritura ágil sobre la palma de la mano no dominante que actúa como hoja de papel.",
        "signType": "DYNAMIC",
        "difficulty": "Intermedio",
        "handConfiguration": "Mano activa en pinza oscilando sobre la palma receptora."
    },
    {
        "id": "acad-clase",
        "name": "CLASE",
        "category": "academic_vocabulary",
        "description": "Ambas manos en letra 'C' inician juntas frente al pecho y se abren circularmente hasta encontrarse nuevamente, simbolizando el aula o grupo.",
        "signType": "DYNAMIC",
        "difficulty": "Intermedio",
        "handConfiguration": "Bimanual en 'C' trazando un círculo horizontal."
    },
    {
        "id": "acad-investigacion",
        "name": "INVESTIGACION",
        "category": "academic_vocabulary",
        "description": "Dedos en 'V' o índice explorando secuencialmente hacia el frente, reflejando el rigor analítico y la búsqueda metodológica.",
        "signType": "DYNAMIC",
        "difficulty": "Avanzado",
        "handConfiguration": "Mano en 'V' oscilando progresivamente hacia adelante."
    },
    {
        "id": "acad-beca",
        "name": "BECA",
        "category": "academic_vocabulary",
        "description": "Ambas manos abiertas reciben un soporte simbólico que desciende suavemente sobre el pecho, indicando asignación de mérito académico.",
        "signType": "DYNAMIC",
        "difficulty": "Avanzado",
        "handConfiguration": "Palmas hacia arriba recibiendo apoyo institucional."
    },
    {
        "id": "acad-calificacion",
        "name": "CALIFICACION",
        "category": "academic_vocabulary",
        "description": "Mano dominante en letra 'C' que estampa con precisión sobre la palma abierta de la mano no dominante.",
        "signType": "DYNAMIC",
        "difficulty": "Intermedio",
        "handConfiguration": "Mano en 'C' estampando sobre palma no dominante."
    },

    # =========================================================================
    # 3. SALUDOS Y FÓRMULAS DE CORTESÍA ACADÉMICA
    # =========================================================================
    {
        "id": "greet-hola",
        "name": "HOLA",
        "category": "greetings",
        "description": "Mano abierta en letra 'B' con el pulgar pegado a la sien que se extiende hacia afuera con cordialidad.",
        "signType": "DYNAMIC",
        "difficulty": "Básico",
        "handConfiguration": "Palma en 'B' saliendo de la frente hacia el interlocutor."
    },
    {
        "id": "greet-gracias",
        "name": "GRACIAS",
        "category": "greetings",
        "description": "Dedo medio de la mano dominante toca ligeramente el mentón y se proyecta hacia adelante con la palma abierta hacia arriba.",
        "signType": "DYNAMIC",
        "difficulty": "Básico",
        "handConfiguration": "Mano abierta tocando mentón y proyectándose hacia el receptor."
    },
    {
        "id": "greet-buenos-dias",
        "name": "BUENOS DIAS",
        "category": "greetings",
        "description": "Mano plana sobre el pecho izquierdo que luego se abre hacia el frente simulando el amanecer.",
        "signType": "DYNAMIC",
        "difficulty": "Básico",
        "handConfiguration": "Mano en 'B' saliendo del pecho hacia el frente."
    },
    {
        "id": "greet-ayuda",
        "name": "AYUDA",
        "category": "greetings",
        "description": "Mano no dominante extendida con la palma hacia arriba mientras la mano dominante cerrada en puño con pulgar arriba se eleva sobre ella.",
        "signType": "DYNAMIC",
        "difficulty": "Básico",
        "handConfiguration": "Puño con pulgar erecto descansando y elevándose sobre palma base."
    },
    {
        "id": "greet-por-favor",
        "name": "POR FAVOR",
        "category": "greetings",
        "description": "Palmas unidas al frente del pecho en ademán de solicitud cordial y respetuosa.",
        "signType": "DYNAMIC",
        "difficulty": "Básico",
        "handConfiguration": "Palmas juntas frente al esternón."
    }
]

def get_glossary_items() -> List[LsmGlossaryItem]:
    return [LsmGlossaryItem(**item) for item in LSM_ACADEMIC_GLOSSARY]

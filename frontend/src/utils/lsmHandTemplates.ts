import type { HandPoint } from '../types/lsm.types';

export const LSM_ALPHABET = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
  'K', 'L', 'M', 'N', 'Ñ', 'O', 'P', 'Q', 'R', 'S',
  'T', 'U', 'V', 'W', 'X', 'Y', 'Z'
] as const;

export type LsmLetter = typeof LSM_ALPHABET[number];

export interface LsmLetterInfo {
  letter: LsmLetter;
  name: string;
  category: string;
  description: string;
  handConfig: string;
  tip: string;
  isDynamic?: boolean;
  motionDescription?: string;
}

export const LSM_LETTER_INFO: Record<string, LsmLetterInfo> = {
  A: {
    letter: 'A',
    name: 'Letra A',
    category: 'Abecedario',
    description: 'Puño cerrado con los cuatro dedos flexionados sobre la palma y el pulgar erguido verticalmente al costado exterior del índice.',
    handConfig: 'Puño cerrado, pulgar vertical adherido al lateral.',
    tip: 'Asegúrate de mantener el pulgar recto apuntando hacia arriba sin cruzarlo sobre los dedos.'
  },
  B: {
    letter: 'B',
    name: 'Letra B',
    category: 'Abecedario',
    description: 'Los cuatro dedos completamente extendidos y juntos apuntando hacia arriba; el pulgar flexionado cruzando sobre la palma.',
    handConfig: 'Cuatro dedos verticales rectos y juntos, pulgar plegado al frente.',
    tip: 'Mantén los cuatro dedos bien estirados y sin separación entre ellos.'
  },
  C: {
    letter: 'C',
    name: 'Letra C',
    category: 'Abecedario',
    description: 'Todos los dedos y el pulgar curvados hacia adelante formando claramente la silueta en semicírculo de la letra C vista de perfil.',
    handConfig: 'Mano semicerrada con dedos y pulgar en arco continuo.',
    tip: 'Curva suavemente las falanges para que se aprecie la forma de una letra C abierta.'
  },
  D: {
    letter: 'D',
    name: 'Letra D',
    category: 'Abecedario',
    description: 'Dedo índice extendido verticalmente hacia arriba; la punta del pulgar toca las yemas de los dedos medio, anular y meñique formando un círculo.',
    handConfig: 'Índice erecto, los demás dedos forman un círculo con el pulgar.',
    tip: 'El dedo índice debe ser el único apuntando al techo.'
  },
  E: {
    letter: 'E',
    name: 'Letra E',
    category: 'Abecedario',
    description: 'Los cuatro dedos doblados por las articulaciones intermedias hacia la palma, con las puntas de las uñas descansando sobre la yema del pulgar horizontal.',
    handConfig: 'Cuatro dedos doblados apoyados sobre el pulgar recogido.',
    tip: 'Flexiona las uñas sobre la yema del pulgar sin cerrar el puño por completo.'
  },
  F: {
    letter: 'F',
    name: 'Letra F',
    category: 'Abecedario',
    description: 'La yema del pulgar toca la yema del índice formando un círculo (pinza); los dedos medio, anular y meñique permanecen extendidos y rectos.',
    handConfig: 'Pinza circular entre índice y pulgar, otros tres dedos extendidos.',
    tip: 'Extiende con firmeza el medio, anular y meñique hacia arriba.'
  },
  G: {
    letter: 'G',
    name: 'Letra G',
    category: 'Abecedario',
    description: 'Dedo índice y pulgar extendidos horizontalmente en paralelo, apuntando hacia un costado en forma de pinza abierta horizontal.',
    handConfig: 'Índice y pulgar horizontales en pinza abierta paralela.',
    tip: 'Orienta la mano horizontalmente con el índice y pulgar paralelos.'
  },
  H: {
    letter: 'H',
    name: 'Letra H',
    category: 'Abecedario',
    description: 'Dedos índice y medio extendidos horizontalmente juntos hacia un costado; los demás dedos cerrados sobre la palma.',
    handConfig: 'Índice y medio extendidos juntos horizontalmente.',
    tip: 'Mantén el índice y el medio unidos apuntando de lado.'
  },
  I: {
    letter: 'I',
    name: 'Letra I',
    category: 'Abecedario',
    description: 'Únicamente el dedo meñique extendido verticalmente hacia arriba; los demás dedos cerrados en puño con el pulgar cruzado sobre ellos.',
    handConfig: 'Meñique vertical extendido, los demás dedos en puño.',
    tip: 'Estira solo el meñique y mantén el resto de la mano cerrada.'
  },
  J: {
    letter: 'J',
    name: 'Letra J (Dinámica)',
    category: 'Abecedario Dinámico',
    description: 'Inicia con la configuración de la letra I (meñique extendido) y traza en el aire un movimiento descendente que remata en curva de gancho.',
    handConfig: 'Meñique extendido con trazo cinemático en gancho.',
    tip: 'Baja la mano y haz una curva hacia adentro como dibujando el gancho de la J.',
    isDynamic: true,
    motionDescription: 'Trazo descendente en forma de gancho'
  },
  K: {
    letter: 'K',
    name: 'Letra K',
    category: 'Abecedario',
    description: 'Dedos índice y medio extendidos en V; la yema del pulgar se apoya entre ambos tocando la articulación intermedia del dedo medio.',
    handConfig: 'Dedos en V con pulgar asomando entre índice y medio.',
    tip: 'Coloca la yema del pulgar en la base entre índice y medio.'
  },
  L: {
    letter: 'L',
    name: 'Letra L',
    category: 'Abecedario',
    description: 'Dedo índice extendido verticalmente y pulgar extendido horizontalmente formando un ángulo recto perfecto de 90° con forma de L.',
    handConfig: 'Índice vertical y pulgar horizontal a 90 grados.',
    tip: 'Abre bien el pulgar formando una escuadra limpia de noventa grados.'
  },
  M: {
    letter: 'M',
    name: 'Letra M',
    category: 'Abecedario',
    description: 'Dedos índice, medio y anular caen flexionados hacia abajo por encima del pulgar que se encuentra escondido horizontalmente debajo de ellos.',
    handConfig: 'Tres dedos colgando hacia abajo sobre el pulgar plegado.',
    tip: 'Deja caer los tres dedos (índice, medio, anular) sobre el pulgar metido.'
  },
  N: {
    letter: 'N',
    name: 'Letra N',
    category: 'Abecedario',
    description: 'Dedos índice y medio caen flexionados hacia abajo sobre el pulgar metido debajo de ellos (formando dos montículos).',
    handConfig: 'Dos dedos colgando hacia abajo sobre el pulgar.',
    tip: 'Similar a la M pero solo con dos dedos (índice y medio).'
  },
  Ñ: {
    letter: 'Ñ',
    name: 'Letra Ñ (Dinámica)',
    category: 'Abecedario Dinámico',
    description: 'Misma configuración de la letra N (dos dedos sobre el pulgar), pero realizando un movimiento oscilatorio de vaivén de lado a lado con la muñeca.',
    handConfig: 'Configuración en N con movimiento de oscilación horizontal.',
    tip: 'Haz un suave vaivén horizontal de muñeca simulando la tilde de la eñe.',
    isDynamic: true,
    motionDescription: 'Oscilación de vaivén horizontal'
  },
  O: {
    letter: 'O',
    name: 'Letra O',
    category: 'Abecedario',
    description: 'Todos los dedos curvados uniéndose en sus puntas con la yema del pulgar para formar un círculo cerrado u óvalo que representa la letra O.',
    handConfig: 'Dedos unidos en las yemas con el pulgar formando una O cerrada.',
    tip: 'Junta las yemas de los cuatro dedos con la punta del pulgar.'
  },
  P: {
    letter: 'P',
    name: 'Letra P',
    category: 'Abecedario',
    description: 'Configuración similar a la K, pero con la muñeca orientada horizontalmente: el índice apunta al frente y el medio apunta hacia abajo.',
    handConfig: 'Mano orientada hacia adelante con pulgar entre índice y medio.',
    tip: 'Inclina la mano hacia el frente para proyectar la forma de la P.'
  },
  Q: {
    letter: 'Q',
    name: 'Letra Q',
    category: 'Abecedario',
    description: 'Dedos índice y pulgar apuntando hacia abajo en forma de pinza; los demás dedos recogidos sobre la palma.',
    handConfig: 'Pinza apuntando hacia abajo con el dorso al frente.',
    tip: 'Apunta la pinza del pulgar e índice directamente hacia el suelo.'
  },
  R: {
    letter: 'R',
    name: 'Letra R',
    category: 'Abecedario',
    description: 'Dedos índice y medio extendidos verticalmente y cruzados entre sí (el dedo medio cruzando por delante del índice).',
    handConfig: 'Dedos índice y medio cruzados hacia arriba.',
    tip: 'Cruza el dedo medio sobre el índice, como haciendo la señal de suerte.'
  },
  S: {
    letter: 'S',
    name: 'Letra S',
    category: 'Abecedario',
    description: 'Puño cerrado con los cuatro dedos flexionados y el pulgar cruzando horizontalmente por el frente cubriendo los dedos.',
    handConfig: 'Puño cerrado con pulgar horizontal cruzado al frente.',
    tip: 'Cruza el pulgar por encima de los nudillos cerrados.'
  },
  T: {
    letter: 'T',
    name: 'Letra T',
    category: 'Abecedario',
    description: 'Puño cerrado con la punta del pulgar asomando verticalmente entre los dedos índice y medio.',
    handConfig: 'Pulgar asomando entre las falanges del índice y medio.',
    tip: 'Introduce el pulgar entre el índice y medio dejando ver solo la yema.'
  },
  U: {
    letter: 'U',
    name: 'Letra U',
    category: 'Abecedario',
    description: 'Dedos índice y medio completamente extendidos hacia arriba y juntos en paralelo; pulgar cruzado sobre el anular y meñique.',
    handConfig: 'Índice y medio verticales unidos en paralelo sin separación.',
    tip: 'Pega bien el índice y el medio para no confundirla con la V.'
  },
  V: {
    letter: 'V',
    name: 'Letra V',
    category: 'Abecedario',
    description: 'Dedos índice y medio extendidos hacia arriba y separados claramente en forma de V de victoria.',
    handConfig: 'Índice y medio extendidos y abiertos en forma de V.',
    tip: 'Abre el índice y el medio formando un ángulo visible en V.'
  },
  W: {
    letter: 'W',
    name: 'Letra W',
    category: 'Abecedario',
    description: 'Dedos índice, medio y anular completamente extendidos hacia arriba y separados entre sí en forma de tridente o W.',
    handConfig: 'Tres dedos centrales erguidos y separados.',
    tip: 'Extiende tres dedos (índice, medio y anular) con el meñique sujeto por el pulgar.'
  },
  X: {
    letter: 'X',
    name: 'Letra X',
    category: 'Abecedario',
    description: 'Dedo índice flexionado en ángulo recto formando un gancho hacia adelante; los demás dedos cerrados en puño.',
    handConfig: 'Índice encorvado en forma de garra o gancho.',
    tip: 'Dobla solo la punta del dedo índice hacia el frente como un anzuelo.'
  },
  Y: {
    letter: 'Y',
    name: 'Letra Y',
    category: 'Abecedario',
    description: 'Dedos pulgar y meñique completamente extendidos hacia los extremos opuestos (ademán Shaka); dedos centrales recogidos.',
    handConfig: 'Pulgar y meñique extendidos outwards, dedos centrales en puño.',
    tip: 'Extiende pulgar y meñique hacia afuera manteniendo el centro cerrado.'
  },
  Z: {
    letter: 'Z',
    name: 'Letra Z (Dinámica)',
    category: 'Abecedario Dinámico',
    description: 'Dedo índice extendido apuntando hacia el frente mientras dibuja en el aire el trazo en zigzag de la letra Z.',
    handConfig: 'Índice apuntando con trazo de zigzag en el aire.',
    tip: 'Traza con el dedo índice una línea horizontal, diagonal y horizontal (Z).',
    isDynamic: true,
    motionDescription: 'Trazo de zigzag en el aire'
  }
};

/**
 * Retorna las coordenadas canónicas normalizadas (21 puntos) para la letra solicitada.
 * Origen: Muñeca (0, 0, 0).
 * Escala: Distancia a MCP9 = 1.0.
 */
export function getCanonicalHandTemplate(letter: string): HandPoint[] {
  const normLetter = letter.toUpperCase();
  const lm: HandPoint[] = new Array(21).fill(null).map(() => ({ x: 0, y: 0, z: 0 }));

  // Muñeca
  lm[0] = { x: 0.0, y: 0.0, z: 0.0 };

  // Nudillos MCPs base
  lm[1] = { x: -0.28, y: -0.25, z: -0.05 }; // thumb_cmc
  lm[2] = { x: -0.38, y: -0.45, z: -0.05 }; // thumb_mcp
  lm[5] = { x: -0.24, y: -0.92, z: -0.02 }; // index_mcp
  lm[9] = { x:  0.00, y: -1.00, z:  0.00 }; // middle_mcp (dist = 1.0)
  lm[13] = { x: 0.24, y: -0.92, z:  0.00 }; // ring_mcp
  lm[17] = { x: 0.44, y: -0.80, z:  0.02 }; // pinky_mcp

  const extFinger = (mcpIdx: number, baseX: number, yPip: number, yDip: number, yTip: number, z = 0.0) => {
    lm[mcpIdx + 1] = { x: baseX, y: yPip, z };
    lm[mcpIdx + 2] = { x: baseX, y: yDip, z };
    lm[mcpIdx + 3] = { x: baseX, y: yTip, z };
  };

  const fistFinger = (mcpIdx: number, baseX: number, yPip: number, yTip: number, zPip = -0.20, zTip = -0.15) => {
    lm[mcpIdx + 1] = { x: baseX, y: yPip, z: zPip };
    lm[mcpIdx + 2] = { x: baseX, y: (yPip + yTip) / 2, z: zPip - 0.08 };
    lm[mcpIdx + 3] = { x: baseX, y: yTip, z: zTip };
  };

  const drapedFinger = (mcpIdx: number, baseX: number, yTip: number) => {
    lm[mcpIdx + 1] = { x: baseX, y: -1.02, z: -0.15 };
    lm[mcpIdx + 2] = { x: baseX, y: -0.75, z: -0.18 };
    lm[mcpIdx + 3] = { x: baseX, y: yTip,  z: -0.10 };
  };

  const curvedFinger = (mcpIdx: number, baseX: number, yPip: number, yTip: number) => {
    lm[mcpIdx + 1] = { x: baseX, y: yPip, z: -0.25 };
    lm[mcpIdx + 2] = { x: baseX * 0.9, y: yPip + 0.15, z: -0.45 };
    lm[mcpIdx + 3] = { x: baseX * 0.8, y: yTip, z: -0.50 };
  };

  // Postura base oficial: puño cerrado compacto (falanges dobladas hacia la palma)
  fistFinger(5,  -0.24, -0.98, -0.68, -0.22, -0.18); // Índice cerrado
  fistFinger(9,   0.00, -1.04, -0.72, -0.24, -0.18); // Medio cerrado
  fistFinger(13,  0.24, -0.98, -0.68, -0.22, -0.18); // Anular cerrado
  fistFinger(17,  0.44, -0.86, -0.60, -0.20, -0.16); // Meñique cerrado
  lm[3] = { x: -0.38, y: -0.72, z: -0.05 };
  lm[4] = { x: -0.38, y: -1.02, z: -0.02 };

  if (normLetter === 'A') {
    // Letra A Oficial LSM: Puño completamente cerrado con cuatro dedos plegados
    // y pulgar erguido verticalmente al costado lateral exterior del índice
    fistFinger(5,  -0.24, -0.98, -0.68, -0.22, -0.18);
    fistFinger(9,   0.00, -1.04, -0.72, -0.24, -0.18);
    fistFinger(13,  0.24, -0.98, -0.68, -0.22, -0.18);
    fistFinger(17,  0.44, -0.86, -0.60, -0.20, -0.16);
    lm[3] = { x: -0.40, y: -0.75, z: -0.02 };
    lm[4] = { x: -0.38, y: -1.05, z:  0.02 };
  } else if (normLetter === 'B') {
    extFinger(5,  -0.20, -1.30, -1.58, -1.82);
    extFinger(9,   0.00, -1.42, -1.75, -2.02);
    extFinger(13,  0.20, -1.30, -1.58, -1.82);
    extFinger(17,  0.38, -1.10, -1.32, -1.52);
    lm[3] = { x: -0.15, y: -0.50, z: -0.15 };
    lm[4] = { x:  0.05, y: -0.55, z: -0.20 };
  } else if (normLetter === 'C') {
    curvedFinger(5,  -0.24, -1.25, -0.90);
    curvedFinger(9,   0.00, -1.35, -0.95);
    curvedFinger(13,  0.24, -1.25, -0.90);
    curvedFinger(17,  0.44, -1.05, -0.80);
    lm[3] = { x: -0.38, y: -0.65, z: -0.25 };
    lm[4] = { x: -0.22, y: -0.80, z: -0.45 };
  } else if (normLetter === 'D') {
    extFinger(5, -0.24, -1.32, -1.62, -1.88);
    lm[3] = { x: -0.20, y: -0.65, z: -0.15 };
    lm[4] = { x: -0.02, y: -0.82, z: -0.20 };
  } else if (normLetter === 'E') {
    fistFinger(5,  -0.24, -1.10, -0.85, -0.25, -0.22);
    fistFinger(9,   0.00, -1.15, -0.85, -0.25, -0.22);
    fistFinger(13,  0.24, -1.10, -0.85, -0.25, -0.22);
    fistFinger(17,  0.44, -0.98, -0.85, -0.25, -0.22);
    lm[3] = { x: -0.18, y: -0.68, z: -0.18 };
    lm[4] = { x:  0.05, y: -0.78, z: -0.20 };
  } else if (normLetter === 'F') {
    lm[6] = { x: -0.24, y: -1.15, z: -0.20 };
    lm[7] = { x: -0.18, y: -0.98, z: -0.32 };
    lm[8] = { x: -0.12, y: -0.85, z: -0.32 };
    lm[3] = { x: -0.28, y: -0.65, z: -0.15 };
    lm[4] = { x: -0.14, y: -0.82, z: -0.30 };
    extFinger(9,   0.00, -1.42, -1.75, -2.02);
    extFinger(13,  0.25, -1.30, -1.60, -1.85);
    extFinger(17,  0.45, -1.10, -1.35, -1.55);
  } else if (normLetter === 'G') {
    lm[6] = { x: 0.10, y: -0.92, z: -0.05 };
    lm[7] = { x: 0.40, y: -0.92, z: -0.05 };
    lm[8] = { x: 0.68, y: -0.92, z: -0.05 };
    lm[3] = { x: -0.10, y: -0.68, z: -0.05 };
    lm[4] = { x:  0.25, y: -0.72, z: -0.05 };
  } else if (normLetter === 'H') {
    lm[6] = { x: 0.10, y: -0.92, z: -0.05 };
    lm[7] = { x: 0.40, y: -0.92, z: -0.05 };
    lm[8] = { x: 0.68, y: -0.92, z: -0.05 };
    lm[10] = { x: 0.10, y: -1.02, z: -0.05 };
    lm[11] = { x: 0.40, y: -1.02, z: -0.05 };
    lm[12] = { x: 0.70, y: -1.02, z: -0.05 };
    lm[3] = { x: -0.15, y: -0.68, z: -0.10 };
    lm[4] = { x:  0.05, y: -0.75, z: -0.15 };
  } else if (normLetter === 'I') {
    extFinger(17, 0.44, -1.10, -1.35, -1.58);
    lm[3] = { x: -0.20, y: -0.65, z: -0.15 };
    lm[4] = { x:  0.00, y: -0.75, z: -0.22 };
  } else if (normLetter === 'J') {
    lm[18] = { x: 0.44, y: -1.08, z: -0.10 };
    lm[19] = { x: 0.48, y: -1.30, z: -0.20 };
    lm[20] = { x: 0.40, y: -1.48, z: -0.35 };
    lm[3] = { x: -0.20, y: -0.65, z: -0.15 };
    lm[4] = { x:  0.00, y: -0.75, z: -0.22 };
  } else if (normLetter === 'K') {
    extFinger(5, -0.32, -1.32, -1.62, -1.88);
    extFinger(9,  0.15, -1.40, -1.72, -1.98);
    lm[3] = { x: -0.15, y: -0.78, z: -0.10 };
    lm[4] = { x: -0.05, y: -1.15, z: -0.12 };
  } else if (normLetter === 'L') {
    extFinger(5, -0.24, -1.32, -1.62, -1.88);
    lm[3] = { x: -0.68, y: -0.45, z: 0.00 };
    lm[4] = { x: -0.98, y: -0.45, z: 0.00 };
  } else if (normLetter === 'M') {
    drapedFinger(5,  -0.24, -0.45);
    drapedFinger(9,   0.00, -0.45);
    drapedFinger(13,  0.24, -0.48);
    lm[3] = { x: -0.08, y: -0.58, z: -0.02 };
    lm[4] = { x:  0.16, y: -0.58, z: -0.02 };
  } else if (normLetter === 'N') {
    drapedFinger(5, -0.24, -0.45);
    drapedFinger(9,  0.00, -0.45);
    lm[3] = { x: -0.10, y: -0.58, z: -0.02 };
    lm[4] = { x:  0.12, y: -0.58, z: -0.02 };
  } else if (normLetter === 'Ñ') {
    lm[6] = { x: -0.20, y: -1.10, z: -0.15 };
    lm[7] = { x: -0.16, y: -0.72, z: -0.18 };
    lm[8] = { x: -0.12, y: -0.42, z: -0.10 };
    lm[10] = { x: 0.04, y: -1.15, z: -0.15 };
    lm[11] = { x: 0.08, y: -0.72, z: -0.18 };
    lm[12] = { x: 0.12, y: -0.42, z: -0.10 };
    lm[3] = { x: -0.08, y: -0.58, z: -0.02 };
    lm[4] = { x:  0.15, y: -0.58, z: -0.02 };
  } else if (normLetter === 'O') {
    curvedFinger(5,  -0.24, -1.20, -0.88);
    curvedFinger(9,   0.00, -1.25, -0.90);
    curvedFinger(13,  0.24, -1.20, -0.88);
    curvedFinger(17,  0.44, -1.00, -0.82);
    lm[3] = { x: -0.20, y: -0.65, z: -0.25 };
    lm[4] = { x: -0.02, y: -0.82, z: -0.45 };
  } else if (normLetter === 'P') {
    lm[6] = { x: -0.24, y: -1.15, z: -0.25 };
    lm[7] = { x: -0.24, y: -1.25, z: -0.50 };
    lm[8] = { x: -0.24, y: -1.30, z: -0.75 };
    lm[10] = { x: 0.00, y: -1.10, z: -0.15 };
    lm[11] = { x: 0.00, y: -0.85, z: -0.25 };
    lm[12] = { x: 0.00, y: -0.60, z: -0.30 };
    lm[3] = { x: -0.15, y: -0.75, z: -0.10 };
    lm[4] = { x: -0.08, y: -1.05, z: -0.20 };
  } else if (normLetter === 'Q') {
    lm[6] = { x: -0.24, y: -0.75, z: -0.10 };
    lm[7] = { x: -0.24, y: -0.50, z: -0.10 };
    lm[8] = { x: -0.24, y: -0.28, z: -0.10 };
    lm[3] = { x: -0.38, y: -0.30, z: -0.05 };
    lm[4] = { x: -0.28, y: -0.10, z: -0.05 };
  } else if (normLetter === 'R') {
    lm[6] = { x: -0.10, y: -1.30, z: -0.05 };
    lm[7] = { x:  0.05, y: -1.58, z: -0.08 };
    lm[8] = { x:  0.15, y: -1.82, z: -0.10 };
    lm[10] = { x: 0.05, y: -1.40, z:  0.05 };
    lm[11] = { x: -0.05, y: -1.72, z: 0.08 };
    lm[12] = { x: -0.15, y: -1.98, z: 0.10 };
    lm[3] = { x: -0.15, y: -0.65, z: -0.15 };
    lm[4] = { x:  0.05, y: -0.75, z: -0.20 };
  } else if (normLetter === 'S') {
    lm[3] = { x: -0.10, y: -0.85, z: -0.32 };
    lm[4] = { x:  0.18, y: -0.85, z: -0.32 };
  } else if (normLetter === 'T') {
    lm[3] = { x: -0.22, y: -0.82, z: -0.15 };
    lm[4] = { x: -0.12, y: -1.08, z: -0.24 };
  } else if (normLetter === 'U') {
    extFinger(5, -0.10, -1.32, -1.62, -1.88);
    extFinger(9,  0.10, -1.40, -1.72, -1.98);
    lm[3] = { x: -0.15, y: -0.65, z: -0.15 };
    lm[4] = { x:  0.05, y: -0.75, z: -0.20 };
  } else if (normLetter === 'V') {
    extFinger(5, -0.32, -1.32, -1.62, -1.88);
    extFinger(9,  0.22, -1.40, -1.72, -1.98);
    lm[3] = { x: -0.15, y: -0.65, z: -0.15 };
    lm[4] = { x:  0.05, y: -0.75, z: -0.20 };
  } else if (normLetter === 'W') {
    extFinger(5,  -0.34, -1.30, -1.58, -1.82);
    extFinger(9,   0.00, -1.42, -1.75, -2.02);
    extFinger(13,  0.34, -1.30, -1.58, -1.82);
    lm[3] = { x: -0.15, y: -0.65, z: -0.15 };
    lm[4] = { x:  0.08, y: -0.72, z: -0.20 };
  } else if (normLetter === 'X') {
    lm[6] = { x: -0.24, y: -1.22, z: -0.25 };
    lm[7] = { x: -0.24, y: -1.10, z: -0.42 };
    lm[8] = { x: -0.24, y: -0.90, z: -0.35 };
    lm[3] = { x: -0.20, y: -0.68, z: -0.15 };
    lm[4] = { x: -0.05, y: -0.75, z: -0.22 };
  } else if (normLetter === 'Y') {
    extFinger(17, 0.58, -1.15, -1.42, -1.68);
    lm[3] = { x: -0.70, y: -0.58, z:  0.00 };
    lm[4] = { x: -1.02, y: -0.68, z:  0.00 };
  } else if (normLetter === 'Z') {
    extFinger(5, -0.24, -1.32, -1.62, -1.88);
    lm[3] = { x: -0.20, y: -0.65, z: -0.15 };
    lm[4] = { x:  0.00, y: -0.75, z: -0.22 };
  }

  return lm;
}

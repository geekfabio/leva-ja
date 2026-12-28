/** Diferença mínima entre dois rumos, em graus (−180..180). */
export function angleDelta(from: number, to: number) {
  return ((to - from + 540) % 360) - 180;
}

/**
 * Aproxima o rumo atual do alvo pelo caminho mais curto, para a viatura não dar a volta
 * inteira ao cruzar o norte. `factor` 1 salta até ao alvo; valores baixos suavizam.
 */
export function smoothHeading(current: number, target: number, factor = 0.25) {
  const next = current + angleDelta(current, target) * factor;
  return ((next % 360) + 360) % 360;
}

/**
 * Helpers de animação.
 */

/**
 * Retorna o índice do frame.
 * @param {number} timeSeconds
 * @param {number} fps
 * @param {number} frameCount
 */
export function getFrameIndex(timeSeconds, fps, frameCount) {
  if (!frameCount) return 0;
  const i = Math.floor(timeSeconds * fps);
  return ((i % frameCount) + frameCount) % frameCount;
}

/**
 * Decide direção baseado em um vetor de movimento.
 * @param {number} dx
 * @param {number} dy
 * @returns {"north"|"south"|"east"|"west"}
 */
export function dirFromVector(dx, dy) {
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? "east" : "west";
  }
  return dy >= 0 ? "south" : "north";
}

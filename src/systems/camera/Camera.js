/**
 * Camera 2D.
 * - Segue um alvo (ex.: jogador)
 * - Permite mundo maior que a tela (scroll)
 * - Retorna offset (x,y) usado na renderização
 */
export class Camera {
  /**
   * @param {{viewportWidth:number, viewportHeight:number, worldWidth:number, worldHeight:number}} opts
   */
  constructor(opts) {
    this.viewportWidth = opts.viewportWidth;
    this.viewportHeight = opts.viewportHeight;
    this.worldWidth = opts.worldWidth;
    this.worldHeight = opts.worldHeight;

    // Posição do topo-esquerdo da camera no mundo.
    this.x = 0;
    this.y = 0;
  }

  /**
   * Atualiza o tamanho do viewport (normalmente o tamanho do canvas em CSS px).
   * @param {number} w
   * @param {number} h
   */
  setViewport(w, h) {
    this.viewportWidth = w;
    this.viewportHeight = h;
  }

  /**
   * Move a camera para centralizar no alvo.
   * Faz clamp para não mostrar área fora do mundo.
   * @param {number} targetX
   * @param {number} targetY
   */
  follow(targetX, targetY) {
    const desiredX = targetX - this.viewportWidth / 2;
    const desiredY = targetY - this.viewportHeight / 2;

    this.x = this._clamp(desiredX, 0, Math.max(0, this.worldWidth - this.viewportWidth));
    this.y = this._clamp(desiredY, 0, Math.max(0, this.worldHeight - this.viewportHeight));
  }

  /**
   * @param {number} v
   * @param {number} min
   * @param {number} max
   */
  _clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
}

/**
 * Sistema de input.
 * - Mantém estado de teclas pressionadas
 * - Também fornece "wasPressed" (pressionou neste frame)
 *
 * Sem variáveis globais: Game possui uma instância deste Input.
 */
export class Input {
  /**
   * @param {Window} host
   */
  constructor(host) {
    this._host = host;

    /** @type {Set<string>} */
    this._down = new Set();

    /** @type {Set<string>} */
    this._pressedBuffer = new Set();

    /** @type {Set<string>} */
    this._pressedThisFrame = new Set();

    this._onKeyDown = (e) => {
      if (!this._down.has(e.code)) {
        // Bufferiza para o próximo beginFrame().
        this._pressedBuffer.add(e.code);
      }
      this._down.add(e.code);
    };

    this._onKeyUp = (e) => {
      this._down.delete(e.code);
    };

    host.addEventListener("keydown", this._onKeyDown);
    host.addEventListener("keyup", this._onKeyUp);
  }

  /**
   * Deve ser chamado no início de cada update().
   * Copia as teclas pressionadas desde o último frame para uma lista imutável do frame atual.
   */
  beginFrame() {
    this._pressedThisFrame = new Set(this._pressedBuffer);
    this._pressedBuffer.clear();
  }

  /**
   * @param {string} code Ex.: "KeyW", "ArrowUp"
   */
  isDown(code) {
    return this._down.has(code);
  }

  /**
   * True apenas no frame em que a tecla foi pressionada.
   * @param {string} code
   */
  wasPressed(code) {
    return this._pressedThisFrame.has(code);
  }
}

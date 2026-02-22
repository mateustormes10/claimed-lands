/**
 * MusicSystem.
 * - Controla uma música de fundo (loop)
 * - Respeita políticas de autoplay (tenta tocar e ignora falha)
 * - Mantém estado (enabled/volume) sem globais
 */
export class MusicSystem {
  /**
   * @param {{url: URL}} opts
   */
  constructor(opts) {
    this._audio = new Audio(opts.url);
    this._audio.loop = true;
    this._audio.preload = "auto";

    this._enabled = false;
    this._volume = 0.5;

    this._applyVolume();
  }

  /**
   * @returns {boolean}
   */
  isEnabled() {
    return this._enabled;
  }

  /**
   * @returns {number} volume em [0..1]
   */
  getVolume() {
    return this._volume;
  }

  /**
   * @param {number} volume01
   */
  setVolume(volume01) {
    const v = Number(volume01);
    if (!Number.isFinite(v)) return;
    this._volume = Math.max(0, Math.min(1, v));
    this._applyVolume();
  }

  /**
   * @param {boolean} enabled
   * @param {{userGesture?:boolean}} [opts]
   */
  setEnabled(enabled, opts = {}) {
    this._enabled = Boolean(enabled);
    if (!this._enabled) {
      this._audio.pause();
      this._audio.currentTime = 0;
      return;
    }

    // Se habilitou, tenta tocar. Pode falhar sem gesto do usuário.
    this.tryPlay({ userGesture: Boolean(opts.userGesture) });
  }

  /**
   * Tenta iniciar a música se estiver habilitada.
   * @param {{userGesture?:boolean}} [opts]
   */
  tryPlay(opts = {}) {
    if (!this._enabled) return;

    // Ajuste de volume antes do play.
    this._applyVolume();

    const p = this._audio.play();
    // Em alguns browsers, play() retorna Promise que rejeita por autoplay.
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        // Ignora: tentaremos novamente no próximo gesto (ex.: clicar Play/mexer no slider).
        void opts.userGesture;
      });
    }
  }

  _applyVolume() {
    this._audio.volume = Math.max(0, Math.min(1, this._volume));
  }
}

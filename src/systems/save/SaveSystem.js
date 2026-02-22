/**
 * SaveSystem.
 * - Salva/carrega progresso via localStorage
 * - Estruturado por versão para facilitar migrações futuras
 */
export class SaveSystem {
  /**
   * @param {Storage} storage
   */
  constructor(storage) {
    this._storage = storage;
    this._key = "claimedLands_save_v1";
  }

  hasSave() {
    try {
      return this._storage.getItem(this._key) !== null;
    } catch {
      return false;
    }
  }

  clear() {
    try {
      this._storage.removeItem(this._key);
    } catch {
      // Ignora
    }
  }

  /**
   * @param {{player:any, world:any}} state
   */
  save(state) {
    try {
      const payload = {
        v: 1,
        savedAt: Date.now(),
        state,
      };
      this._storage.setItem(this._key, JSON.stringify(payload));
    } catch {
      // Falha de quota/privacidade: manter o jogo funcionando mesmo sem save.
    }
  }

  /**
   * @returns {{player:any, world:any} | null}
   */
  load() {
    try {
      const raw = this._storage.getItem(this._key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.v !== 1) return null;
      return parsed.state || null;
    } catch {
      return null;
    }
  }
}

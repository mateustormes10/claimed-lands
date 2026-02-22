/**
 * Assets (imagens/sprites).
 * - Carrega imagens via URLs
 * - Agrupa animações por entidade/direção
 */
export class Assets {
  constructor() {
    /** @type {Map<string, HTMLImageElement>} */
    this._images = new Map();
    this._loaded = false;
    this._loadingPromise = null;
  }

  /**
   * Inicia o preload (idempotente).
   * @returns {Promise<void>}
   */
  loadAll() {
    if (this._loaded) return Promise.resolve();
    if (this._loadingPromise) return this._loadingPromise;

    const paths = this._getManifestPaths();
    this._loadingPromise = Promise.all(paths.map((p) => this._loadImage(p))).then(() => {
      this._loaded = true;
    });

    return this._loadingPromise;
  }

  isLoaded() {
    return this._loaded;
  }

  /**
   * @param {string} path
   */
  getImage(path) {
    return this._images.get(path) || null;
  }

  /**
   * @returns {{backgroundGame:HTMLImageElement|null,tree:HTMLImageElement|null,gold:HTMLImageElement|null, player:Record<string,Array<HTMLImageElement>>, merchant:Record<string,Array<HTMLImageElement>>}}
   */
  getSprites() {
    const backgroundGame = this.getImage("./src/sprites/backgroundGame.png");
    const tree = this.getImage("./src/sprites/arvore.png");
    const gold = this.getImage("./src/sprites/ouro.png");

    return {
      backgroundGame,
      tree,
      gold,
      player: {
        north: this._getDirFrames("./src/sprites/player/north"),
        south: this._getDirFrames("./src/sprites/player/south"),
        west: this._getDirFrames("./src/sprites/player/west"),
        east: this._getDirFrames("./src/sprites/player/east"),
      },
      merchant: {
        north: this._getDirFrames("./src/sprites/mercador/north"),
        south: this._getDirFrames("./src/sprites/mercador/south"),
        west: this._getDirFrames("./src/sprites/mercador/west"),
        east: this._getDirFrames("./src/sprites/mercador/east"),
      },
    };
  }

  _getManifestPaths() {
    const out = [];

    out.push("./src/sprites/backgroundGame.png");
    out.push("./src/sprites/arvore.png");
    out.push("./src/sprites/ouro.png");

    // 4 frames por direção: frame_000 .. frame_003
    const dirs = ["north", "south", "east", "west"];
    for (const d of dirs) {
      for (let i = 0; i < 4; i++) {
        const idx = String(i).padStart(3, "0");
        out.push(`./src/sprites/player/${d}/frame_${idx}.png`);
        out.push(`./src/sprites/mercador/${d}/frame_${idx}.png`);
      }
    }

    return out;
  }

  /**
   * @param {string} dirPrefix
   */
  _getDirFrames(dirPrefix) {
    const frames = [];
    for (let i = 0; i < 4; i++) {
      const idx = String(i).padStart(3, "0");
      const img = this.getImage(`${dirPrefix}/frame_${idx}.png`);
      if (img) frames.push(img);
    }
    return frames;
  }

  /**
   * @param {string} path
   */
  _loadImage(path) {
    if (this._images.has(path)) return Promise.resolve(this._images.get(path));

    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        this._images.set(path, img);
        resolve(img);
      };
      img.onerror = () => {
        // Se faltar algum asset, não quebra o jogo — só cai para render simples.
        resolve(null);
      };
      img.src = path;
    });
  }
}

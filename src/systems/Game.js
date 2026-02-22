import { Camera } from "./camera/Camera.js";
import { Input } from "./input/Input.js";
import { Player } from "./world/Player.js";
import { World } from "./world/World.js";
import { UI } from "./ui/UI.js";
import { SaveSystem } from "./save/SaveSystem.js";
import { applyPurchase, getShopCatalog } from "./shop/ShopCatalog.js";
import { Assets } from "./assets/Assets.js";
import { MusicSystem } from "./audio/MusicSystem.js";
import { I18n } from "./i18n/I18n.js";

/**
 * Sistema principal do jogo.
 * - Controla o game loop (requestAnimationFrame)
 * - Separa update (lógica) de render (desenho)
 * - Orquestra world/player/camera/UI
 */
export class Game {
  /**
   * @param {{ canvas: HTMLCanvasElement, playerName: string }} opts
   */
  constructor(opts) {
    this.canvas = opts.canvas;
    this.ctx = /** @type {CanvasRenderingContext2D} */ (this.canvas.getContext("2d"));

    this.input = new Input(window);
    this.ui = new UI(document);
    this.saveSystem = new SaveSystem(window.localStorage);
    this.assets = new Assets();
    this._assetsReady = this.assets.loadAll();
    this._startingGame = false;

    // Idioma (i18n)
    this._langKey = "claimedLands_lang_v1";
    this.i18n = new I18n({ language: this._loadLanguage() });
    this.ui.setI18n(this.i18n);
    if (document?.documentElement) {
      const lang = this.i18n.getLanguage();
      document.documentElement.lang = lang === "pt" ? "pt-BR" : lang;
    }

    // Música (menu + jogo)
    this._musicKeyEnabled = "claimedLands_music_enabled_v1";
    this._musicKeyVolume = "claimedLands_music_volume_v1";
    const musicSettings = this._loadMusicSettings();
    this.music = new MusicSystem({ url: new URL("../sounds/music-game.mp3", import.meta.url) });
    this.music.setVolume(musicSettings.volume);
    this.music.setEnabled(musicSettings.enabled);

    this.playerName = opts.playerName;

    // Objetos do jogo (mundo/jogador) são resetáveis (restart/new game).
    this.world = new World({ width: 2400, height: 1600 });
    this.player = new Player({ name: this.playerName, x: 200, y: 200 });

    this.camera = new Camera({
      viewportWidth: 1,
      viewportHeight: 1,
      worldWidth: this.world.width,
      worldHeight: this.world.height,
    });

    this._running = false;
    this._lastTimeMs = 0;
    this._accumulatedSinceSaveMs = 0;

    // Viewport em CSS pixels (coordenadas que usamos no motor e no render).
    this.viewportWidth = 1;
    this.viewportHeight = 1;

    /** @type {"menu"|"playing"|"paused"|"shop"|"houseExpand"} */
    this.state = "menu";

    this._activeHouseForExpand = null;

    /** @type {"main"|"credits"} */
    this.menuScreen = "main";

    // Liga callbacks de UI.
    this.ui.bindCallbacks({
      onPlay: () => this.playFromMenu(),
      onCredits: () => this.openCredits(),
      onBackFromCredits: () => this.closeCredits(),
      onResume: () => this.resume(),
      onRestart: () => this.restart(),
      onReturnMenu: () => this.returnMenu(),
      onCloseShop: () => this._closeShop(),
      onCloseExpand: () => this._closeHouseExpand(),
      onExpandUp: () => this._buyHouseExpand("up"),
      onExpandDown: () => this._buyHouseExpand("down"),
      onExpandLeft: () => this._buyHouseExpand("left"),
      onExpandRight: () => this._buyHouseExpand("right"),
      onLanguageChange: (lang) => {
        this._setLanguage(lang);
      },
      onToggleMusic: (enabled) => {
        this.music.setEnabled(enabled, { userGesture: true });
        this._saveMusicSettings({ enabled, volume: this.music.getVolume() });
        this.ui.setMusicControls({ enabled, volume: this.music.getVolume() });
      },
      onMusicVolume: (volume01) => {
        this.music.setVolume(volume01);
        // Mexer no slider é gesto do usuário: tenta tocar se estiver habilitada.
        this.music.tryPlay({ userGesture: true });
        this._saveMusicSettings({ enabled: this.music.isEnabled(), volume: this.music.getVolume() });
        this.ui.setMusicControls({ enabled: this.music.isEnabled(), volume: this.music.getVolume() });
      },
    });

    this._handleResize = () => this._resizeToDisplaySize();
    this._handleBeforeUnload = () => {
      if (this.state !== "menu") this.save();
    };

    this._resizeToDisplaySize();

    // Abre menu inicial.
    this.ui.setHudVisible(false);
    this.ui.showPauseMenu(false);
    this.ui.showShop(false);
    this.ui.showHouseExpand(false);
    this.ui.showCredits(false);
    this.ui.showMainMenu({ visible: true, canContinue: false });

    // Sincroniza controles de música no menu.
    this.ui.setMusicControls({ enabled: this.music.isEnabled(), volume: this.music.getVolume() });

    window.addEventListener("resize", this._handleResize);
    window.addEventListener("beforeunload", this._handleBeforeUnload);
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTimeMs = performance.now();
    requestAnimationFrame((t) => this._frame(t));
  }

  stop() {
    this._running = false;
  }

  /**
   * Um frame do loop principal.
   * @param {number} timeMs
   */
  _frame(timeMs) {
    if (!this._running) return;

    const deltaMs = Math.min(50, timeMs - this._lastTimeMs);
    this._lastTimeMs = timeMs;

    // 1) Lógica
    this.update(deltaMs / 1000);

    // 2) Renderização
    this.render();

    requestAnimationFrame((t) => this._frame(t));
  }

  /**
   * Atualiza a lógica do jogo.
   * @param {number} dtSeconds
   */
  update(dtSeconds) {
    this.input.beginFrame();

    // ESC: fecha loja, ou alterna pause.
    if (this.input.wasPressed("Escape")) {
      if (this.state === "menu") {
        if (this.menuScreen === "credits") {
          this.closeCredits();
        }
        return;
      }

      if (this.state === "houseExpand") {
        this._closeHouseExpand();
        return;
      }

      if (this.state === "shop") {
        this._closeShop();
        return;
      }

      if (this.state === "playing") {
        this.pause();
        return;
      }

      if (this.state === "paused") {
        this.resume();
        return;
      }
    }

    // Menu/paused/shop não atualizam gameplay.
    if (this.state !== "playing") {
      // Mantém HUD atualizado para refletir save/estado.
      this.ui.setPlayerName(this.player.name);
      this.ui.setResources({ gold: this.player.gold, wood: this.player.wood });
      this.ui.setContextMessage(false);
      return;
    }

    this.player.update(dtSeconds, this.input, this.world);

    // Respawn / sistemas do mundo
    this.world.update(dtSeconds, this.player);

    // Camera segue o jogador e aplica clamp no mundo.
    this.camera.follow(this.player.x, this.player.y);

    // Interação contextual
    const target = this.world.getInteractionTarget(this.player);
    const canInteract = Boolean(target);
    if (canInteract && this.input.wasPressed("KeyE")) {
      if (target.kind === "npc" && target.npc.role === "merchant") {
        this._openShop();
      } else if (target.kind === "house" && target.house.owned) {
        this._openHouseExpand(target.house);
      } else {
        this.world.interact(this.player, target);
      }
    }

    // UI (HUD) é atualizada em update para refletir o estado atual.
    this.ui.setPlayerName(this.player.name);
    this.ui.setResources({ gold: this.player.gold, wood: this.player.wood });
    this.ui.setContextMessage(canInteract);

    // Save básico (a cada ~5s) para não depender só do beforeunload.
    this._accumulatedSinceSaveMs += dtSeconds * 1000;
    if (this._accumulatedSinceSaveMs >= 5000) {
      this.save();
      this._accumulatedSinceSaveMs = 0;
    }
  }

  /**
   * Renderiza o frame atual.
   * IMPORTANTE: não altera estado do jogo, só desenha.
   */
  render() {
    const ctx = this.ctx;

    // Injeta sprites no contexto (sem variáveis globais). Player/World consultam ctx.__sprites.
    ctx.__sprites = this.assets.getSprites();
    // Injeta i18n no contexto (sem variáveis globais). World usa para labels.
    ctx.__i18n = this.i18n;

    // Limpa a tela
    ctx.clearRect(0, 0, this.viewportWidth, this.viewportHeight);

    // Offset da camera: tudo no mundo é desenhado com (world - camera)
    const offsetX = this.camera.x;
    const offsetY = this.camera.y;

    this.world.render(ctx, { offsetX, offsetY, viewportW: this.viewportWidth, viewportH: this.viewportHeight });
    this.player.render(ctx, { offsetX, offsetY });
  }

  /**
   * Ajusta o canvas para o tamanho real em pixels (considerando DPR).
   */
  _resizeToDisplaySize() {
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const cssW = Math.max(1, Math.floor(this.canvas.clientWidth));
    const cssH = Math.max(1, Math.floor(this.canvas.clientHeight));

    this.viewportWidth = cssW;
    this.viewportHeight = cssH;

    const nextW = Math.floor(cssW * dpr);
    const nextH = Math.floor(cssH * dpr);

    if (this.canvas.width !== nextW || this.canvas.height !== nextH) {
      this.canvas.width = nextW;
      this.canvas.height = nextH;
    }

    // Coord. do contexto em CSS px (para o motor todo falar a mesma língua)
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.camera.setViewport(cssW, cssH);
  }

  async playFromMenu() {
    if (this._startingGame) return;
    this._startingGame = true;
    // Nome vem do input do menu.
    this.playerName = this.ui.getEnteredPlayerName();

    // Clique em Play é gesto do usuário: tenta iniciar música se estiver habilitada.
    this.music.tryPlay({ userGesture: true });

    // Garante assets carregados antes de iniciar.
    await this._assetsReady;

    // Se houver save, continuamos; se não houver, começamos novo.
    const save = this.saveSystem.load();
    this._resetGameObjects();
    this.player.name = this.playerName;

    if (save) {
      this.player.applySave({ ...save.player, name: this.playerName });
      this.world.applySave(save.world);
    }

    this._enterPlaying();
    this._startingGame = false;
  }

  restart() {
    // Zera tudo do começo.
    this.saveSystem.clear();
    this._resetGameObjects();
    this.player.name = this.playerName;
    this._enterPlaying();
  }

  returnMenu() {
    // Mantém o loop rodando, mas volta ao menu.
    this.state = "menu";
    this.menuScreen = "main";
    this.ui.showPauseMenu(false);
    this.ui.showShop(false);
    this.ui.showHouseExpand(false);
    this._activeHouseForExpand = null;
    this.ui.showCredits(false);
    this.ui.setHudVisible(false);
    this.ui.showMainMenu({ visible: true, canContinue: false });

    // Mantém UI do menu consistente.
    this.ui.setMusicControls({ enabled: this.music.isEnabled(), volume: this.music.getVolume() });
  }

  openCredits() {
    if (this.state !== "menu") return;
    this.menuScreen = "credits";
    this.ui.showMainMenu({ visible: false, canContinue: false });
    this.ui.showCredits(true);
  }

  closeCredits() {
    if (this.state !== "menu") return;
    this.menuScreen = "main";
    this.ui.showCredits(false);
    this.ui.showMainMenu({ visible: true, canContinue: false });
  }

  pause() {
    if (this.state !== "playing") return;
    this.state = "paused";
    this.ui.showPauseMenu(true);
  }

  resume() {
    if (this.state !== "paused") return;
    this.state = "playing";
    this.ui.showPauseMenu(false);
  }

  _enterPlaying() {
    this.state = "playing";
    this.ui.showMainMenu({ visible: false, canContinue: false });
    this.ui.showCredits(false);
    this.ui.showPauseMenu(false);
    this.ui.showShop(false);
    this.ui.showHouseExpand(false);
    this.ui.setHudVisible(true);
  }

  _resetGameObjects() {
    // Recria o mundo para resetar spawn/estado.
    this.world = new World({ width: 2400, height: 1600 });
    this.player = new Player({ name: this.playerName, x: 200, y: 200 });
    // Atualiza limites do mundo na camera.
    this.camera.worldWidth = this.world.width;
    this.camera.worldHeight = this.world.height;
  }

  _openShop() {
    this.state = "shop";
    this.ui.setContextMessage(false);
    this._refreshShop();
  }

  _openHouseExpand(house) {
    this.state = "houseExpand";
    this._activeHouseForExpand = house;
    const opts = this.world.getHouseExpandOptions(house);
    this.ui.showHouseExpand(true, {
      subtitle: this.i18n.t("house.expandSubtitle", { gold: 100, wood: 100 }),
      canUp: opts.up,
      canDown: opts.down,
      canLeft: opts.left,
      canRight: opts.right,
    });
  }

  _closeHouseExpand() {
    this.ui.showHouseExpand(false);
    this._activeHouseForExpand = null;
    this.state = "playing";
  }

  /**
   * @param {"up"|"down"|"left"|"right"} dir
   */
  _buyHouseExpand(dir) {
    if (this.state !== "houseExpand") return;
    if (!this._activeHouseForExpand) return;
    const ok = this.world.tryExpandHouse(this.player, this._activeHouseForExpand, dir);
    if (ok) {
      this.save();
    }
    // Atualiza botões (ou fecha se não tiver mais opção)
    const opts = this.world.getHouseExpandOptions(this._activeHouseForExpand);
    const any = opts.up || opts.down || opts.left || opts.right;
    if (!any) {
      this._closeHouseExpand();
      return;
    }
    this.ui.showHouseExpand(true, {
      subtitle: this.i18n.t("house.expandSubtitle", { gold: 100, wood: 100 }),
      canUp: opts.up,
      canDown: opts.down,
      canLeft: opts.left,
      canRight: opts.right,
    });
  }

  _closeShop() {
    this.ui.showShop(false);
    this.state = "playing";
  }

  _refreshShop() {
    const catalog = getShopCatalog();
    const items = catalog.map((it) => {
      const canBuy = this.player.gold >= it.cost.gold && this.player.wood >= it.cost.wood;
      return {
        id: it.id,
        name: this.i18n.t(it.nameKey),
        desc: this.i18n.t(it.descKey),
        cost: it.cost,
        canBuy,
      };
    });

    this.ui.showShop(true, items, (id) => {
      const found = catalog.find((c) => c.id === id);
      if (!found) return;
      if (this.player.gold < found.cost.gold) return;
      if (this.player.wood < found.cost.wood) return;

      this.player.gold -= found.cost.gold;
      this.player.wood -= found.cost.wood;
      applyPurchase(this.player, id);
      this._refreshShop();
      this.save();
    });
  }

  save() {
    this.saveSystem.save({
      player: this.player.getSave(),
      world: this.world.getSave(),
    });
  }

  /**
   * @returns {"en"|"es"|"pt"}
   */
  _loadLanguage() {
    try {
      const v = String(window.localStorage.getItem(this._langKey) || "");
      if (v === "en" || v === "es" || v === "pt") return v;
    } catch {
      // Ignora
    }
    return "en";
  }

  /**
   * @param {string} lang
   */
  _setLanguage(lang) {
    /** @type {any} */
    const v = String(lang);
    if (v !== "en" && v !== "es" && v !== "pt") return;
    this.i18n.setLanguage(v);
    try {
      window.localStorage.setItem(this._langKey, v);
    } catch {
      // Ignora
    }

    // Atualiza textos imediatamente.
    this.ui.setI18n(this.i18n);

    // Se estiver com overlays dinâmicos abertos, re-renderiza o texto.
    if (this.state === "shop") this._refreshShop();
    if (this.state === "houseExpand" && this._activeHouseForExpand) {
      const opts = this.world.getHouseExpandOptions(this._activeHouseForExpand);
      this.ui.showHouseExpand(true, {
        subtitle: this.i18n.t("house.expandSubtitle", { gold: 100, wood: 100 }),
        canUp: opts.up,
        canDown: opts.down,
        canLeft: opts.left,
        canRight: opts.right,
      });
    }

    // Atualiza atributo lang do documento.
    if (this.ui && document?.documentElement) {
      document.documentElement.lang = v === "pt" ? "pt-BR" : v;
    }
  }

  /**
   * @returns {{enabled:boolean, volume:number}}
   */
  _loadMusicSettings() {
    let enabled = false;
    let volume = 0.5;
    try {
      const e = window.localStorage.getItem(this._musicKeyEnabled);
      enabled = e === "1";
      const v = Number(window.localStorage.getItem(this._musicKeyVolume));
      if (Number.isFinite(v)) volume = Math.max(0, Math.min(1, v));
    } catch {
      // Ignora
    }
    return { enabled, volume };
  }

  /**
   * @param {{enabled:boolean, volume:number}} s
   */
  _saveMusicSettings(s) {
    try {
      window.localStorage.setItem(this._musicKeyEnabled, s.enabled ? "1" : "0");
      const v = Number(s.volume);
      const v01 = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.5;
      window.localStorage.setItem(this._musicKeyVolume, String(v01));
    } catch {
      // Ignora
    }
  }
}

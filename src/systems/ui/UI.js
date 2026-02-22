/**
 * UI/HUD.
 * - Exibe nome do jogador no topo
 * - Exibe ouro/madeira
 * - Exibe mensagem contextual: "Pressione E para interagir"
 *
 * Mantemos a UI desacoplada do canvas para facilitar expansão.
 */
export class UI {
  /**
   * @param {Document} doc
   */
  constructor(doc) {
    this._doc = doc;

    /** @type {null | {t:(key:string, vars?:any)=>string, getLanguage:()=>string}} */
    this._i18n = null;

    /** @type {(key:string, vars?:any)=>string} */
    this._t = (key, vars) => {
      void vars;
      return key;
    };
    this._nameEl = doc.getElementById("hudPlayerName");
    this._goldEl = doc.getElementById("hudGold");
    this._woodEl = doc.getElementById("hudWood");
    this._ctxEl = doc.getElementById("hudContext");

    // HUD labels
    this._hudLabelPlayer = doc.getElementById("hudLabelPlayer");
    this._hudLabelGold = doc.getElementById("hudLabelGold");
    this._hudLabelWood = doc.getElementById("hudLabelWood");

    // HUD container
    this._hudRoot = doc.getElementById("hud");

    // Overlays
    this._mainMenu = doc.getElementById("mainMenu");
    this._pauseMenu = doc.getElementById("pauseMenu");
    this._shop = doc.getElementById("shop");
    this._credits = doc.getElementById("credits");
    this._shopList = doc.getElementById("shopList");

    // Main menu texts/controls
    this._mainMenuTitle = doc.getElementById("mainMenuTitle");
    this._mainMenuSubtitle = doc.getElementById("mainMenuSubtitle");
    this._playerNameLabel = doc.getElementById("playerNameLabel");
    this._languageLabel = doc.getElementById("languageLabel");
    this._languageSelect = doc.getElementById("languageSelect");
    this._musicLabel = doc.getElementById("musicLabel");
    this._musicEnabledText = doc.getElementById("musicEnabledText");
    this._musicVolumeLabel = doc.getElementById("musicVolumeLabel");

    // Other overlay titles/subtitles
    this._creditsTitle = doc.getElementById("creditsTitle");
    this._creditsLineProject = doc.getElementById("creditsLineProject");
    this._creditsLineDev = doc.getElementById("creditsLineDev");
    this._creditsLineLinkedIn = doc.getElementById("creditsLineLinkedIn");
    this._creditsLineThanks = doc.getElementById("creditsLineThanks");
    this._pauseTitle = doc.getElementById("pauseTitle");
    this._shopTitle = doc.getElementById("shopTitle");
    this._shopSubtitle = doc.getElementById("shopSubtitle");
    this._houseExpandTitle = doc.getElementById("houseExpandTitle");

    // House expansion overlay
    this._houseExpand = doc.getElementById("houseExpand");
    this._houseExpandSubtitle = doc.getElementById("houseExpandSubtitle");

    // Main menu fields
    this._playerNameInput = doc.getElementById("playerNameInput");
    this._musicEnabled = doc.getElementById("musicEnabled");
    this._musicVolume = doc.getElementById("musicVolume");

    // Buttons
    this._btnPlay = doc.getElementById("btnPlay");
    this._btnCredits = doc.getElementById("btnCredits");
    this._btnBackFromCredits = doc.getElementById("btnBackFromCredits");
    this._btnResume = doc.getElementById("btnResume");
    this._btnRestart = doc.getElementById("btnRestart");
    this._btnReturnMenu = doc.getElementById("btnReturnMenu");
    this._btnCloseShop = doc.getElementById("btnCloseShop");

    this._btnExpandUp = doc.getElementById("btnExpandUp");
    this._btnExpandDown = doc.getElementById("btnExpandDown");
    this._btnExpandLeft = doc.getElementById("btnExpandLeft");
    this._btnExpandRight = doc.getElementById("btnExpandRight");
    this._btnCloseExpand = doc.getElementById("btnCloseExpand");

    /** @type {null | ((id:string)=>void)} */
    this._onBuy = null;

    // UX: Enter no campo de nome dispara o Play.
    /** @type {null | (()=>void)} */
    this._onPlay = null;
    if (this._playerNameInput) {
      this._playerNameInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && this._onPlay) {
          this._onPlay();
        }
      });
    }
  }

  /**
   * @param {string} name
   */
  setPlayerName(name) {
    if (this._nameEl) this._nameEl.textContent = name;
  }

  /**
   * @param {{gold:number, wood:number}} r
   */
  setResources(r) {
    if (this._goldEl) this._goldEl.textContent = String(r.gold);
    if (this._woodEl) this._woodEl.textContent = String(r.wood);
  }

  /**
   * @param {boolean} visible
   */
  setContextMessage(visible) {
    if (!this._ctxEl) return;
    this._ctxEl.hidden = !visible;
    if (visible) {
      this._ctxEl.textContent = this._t("hud.pressE");
    }
  }

  /**
   * @param {{t:(key:string, vars?:any)=>string, getLanguage:()=>string}} i18n
   */
  setI18n(i18n) {
    this._i18n = i18n;
    this._t = (key, vars = {}) => this._i18n?.t(key, vars) ?? key;
    this.applyTranslations();
  }

  applyTranslations() {
    // Menu principal
    if (this._mainMenuTitle) this._mainMenuTitle.textContent = this._t("menu.title");
    if (this._mainMenuSubtitle) this._mainMenuSubtitle.textContent = this._t("menu.subtitle");
    if (this._playerNameLabel) this._playerNameLabel.textContent = this._t("menu.playerName");
    if (this._playerNameInput) this._playerNameInput.placeholder = this._t("menu.playerNamePlaceholder");
    if (this._languageLabel) this._languageLabel.textContent = this._t("menu.language");
    if (this._btnPlay) this._btnPlay.textContent = this._t("menu.play");
    if (this._btnCredits) this._btnCredits.textContent = this._t("menu.credits");

    // Música
    if (this._musicLabel) this._musicLabel.textContent = this._t("menu.music");
    if (this._musicEnabledText) this._musicEnabledText.textContent = this._t("menu.musicEnable");
    if (this._musicVolumeLabel) this._musicVolumeLabel.textContent = this._t("menu.musicVolume");

    // HUD
    if (this._hudLabelPlayer) this._hudLabelPlayer.textContent = this._t("hud.player");
    if (this._hudLabelGold) this._hudLabelGold.textContent = this._t("hud.gold");
    if (this._hudLabelWood) this._hudLabelWood.textContent = this._t("hud.wood");
    if (this._ctxEl && !this._ctxEl.hidden) this._ctxEl.textContent = this._t("hud.pressE");

    // Créditos
    if (this._creditsTitle) this._creditsTitle.textContent = this._t("credits.title");
    if (this._creditsLineProject) this._creditsLineProject.textContent = this._t("credits.project", { game: "Claimed Lands" });
    if (this._creditsLineDev) this._creditsLineDev.textContent = this._t("credits.developedBy");
    if (this._creditsLineLinkedIn) this._creditsLineLinkedIn.textContent = this._t("credits.linkedin");
    if (this._creditsLineThanks) this._creditsLineThanks.textContent = this._t("credits.thanks");
    if (this._btnBackFromCredits) this._btnBackFromCredits.textContent = this._t("credits.back");

    // Pause
    if (this._pauseTitle) this._pauseTitle.textContent = this._t("pause.title");
    if (this._btnResume) this._btnResume.textContent = this._t("pause.resume");
    if (this._btnRestart) this._btnRestart.textContent = this._t("pause.restart");
    if (this._btnReturnMenu) this._btnReturnMenu.textContent = this._t("pause.returnMenu");

    // Loja
    if (this._shopTitle) this._shopTitle.textContent = this._t("shop.title");
    if (this._shopSubtitle) this._shopSubtitle.textContent = this._t("shop.subtitle");
    if (this._btnCloseShop) this._btnCloseShop.textContent = this._t("shop.close");

    // Casa
    if (this._houseExpandTitle) this._houseExpandTitle.textContent = this._t("house.expandTitle");
    if (this._btnExpandUp) this._btnExpandUp.textContent = this._t("house.up");
    if (this._btnExpandDown) this._btnExpandDown.textContent = this._t("house.down");
    if (this._btnExpandLeft) this._btnExpandLeft.textContent = this._t("house.left");
    if (this._btnExpandRight) this._btnExpandRight.textContent = this._t("house.right");
    if (this._btnCloseExpand) this._btnCloseExpand.textContent = this._t("house.close");

    // Select de idioma
    const lang = this._i18n?.getLanguage?.();
    if (this._languageSelect && lang) this._languageSelect.value = lang;
  }

  /**
   * @param {boolean} visible
   */
  setHudVisible(visible) {
    if (!this._hudRoot) return;
    this._hudRoot.hidden = !visible;
  }

  /**
   * Menu principal.
   * @param {{visible:boolean, canContinue:boolean}} opts
   */
  showMainMenu(opts) {
    if (this._mainMenu) this._mainMenu.hidden = !opts.visible;
    if (opts.visible) {
      // Foco no input para facilitar UX.
      if (this._playerNameInput) {
        this._playerNameInput.focus();
        if (!this._playerNameInput.value) this._playerNameInput.value = this._t("menu.defaultName");
        this._playerNameInput.select();
      }

      // Garante textos atualizados quando voltar ao menu.
      if (this._i18n) this.applyTranslations();
    }
  }

  /**
   * @param {boolean} visible
   */
  showCredits(visible) {
    if (this._credits) this._credits.hidden = !visible;
  }

  /**
   * @returns {string}
   */
  getEnteredPlayerName() {
    const raw = this._playerNameInput?.value ?? "";
    const trimmed = String(raw).trim();
    return trimmed.length ? trimmed : this._t("menu.defaultName");
  }

  /**
   * @param {{enabled:boolean, volume:number}} opts
   */
  setMusicControls(opts) {
    const enabled = Boolean(opts.enabled);
    const volume = Number(opts.volume);
    if (this._musicEnabled) this._musicEnabled.checked = enabled;
    if (this._musicVolume) {
      const v01 = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0.5;
      this._musicVolume.value = String(Math.round(v01 * 100));
    }
  }

  /**
   * @param {boolean} visible
   */
  showPauseMenu(visible) {
    if (this._pauseMenu) this._pauseMenu.hidden = !visible;
  }

  /**
   * Loja.
   * @param {boolean} visible
   * @param {Array<{id:string,name:string,desc:string,cost:{gold:number,wood:number},canBuy:boolean}>} [items]
   * @param {(id:string)=>void} [onBuy]
   */
  showShop(visible, items = [], onBuy = undefined) {
    if (this._shop) this._shop.hidden = !visible;

    if (!visible) {
      this._onBuy = null;
      if (this._shopList) this._shopList.innerHTML = "";
      return;
    }

    this._onBuy = onBuy || null;
    if (!this._shopList) return;

    this._shopList.innerHTML = "";
    for (const item of items) {
      const row = this._doc.createElement("div");
      row.className = "shop-item";

      const left = this._doc.createElement("div");
      const name = this._doc.createElement("div");
      name.className = "shop-item-name";
      name.textContent = item.name;
      const desc = this._doc.createElement("div");
      desc.className = "shop-item-desc";
      desc.textContent = item.desc;
      left.appendChild(name);
      left.appendChild(desc);

      const right = this._doc.createElement("div");
      right.style.display = "grid";
      right.style.justifyItems = "end";
      right.style.gap = "6px";

      const cost = this._doc.createElement("div");
      cost.className = "shop-item-cost";
      cost.textContent = this._t("shop.cost", { gold: item.cost.gold, wood: item.cost.wood });

      const btn = this._doc.createElement("button");
      btn.className = "btn btn-primary";
      btn.type = "button";
      btn.textContent = this._t("shop.buy");
      btn.disabled = !item.canBuy;
      btn.addEventListener("click", () => {
        if (this._onBuy) this._onBuy(item.id);
      });

      right.appendChild(cost);
      right.appendChild(btn);

      row.appendChild(left);
      row.appendChild(right);

      this._shopList.appendChild(row);
    }
  }

  isShopOpen() {
    return Boolean(this._shop && !this._shop.hidden);
  }

  /**
   * @param {boolean} visible
   * @param {{subtitle?:string, canUp?:boolean, canDown?:boolean, canLeft?:boolean, canRight?:boolean}} [opts]
   */
  showHouseExpand(visible, opts = {}) {
    if (this._houseExpand) this._houseExpand.hidden = !visible;
    if (!visible) return;

    if (this._houseExpandSubtitle && opts.subtitle) this._houseExpandSubtitle.textContent = opts.subtitle;
    if (this._btnExpandUp) this._btnExpandUp.disabled = !opts.canUp;
    if (this._btnExpandDown) this._btnExpandDown.disabled = !opts.canDown;
    if (this._btnExpandLeft) this._btnExpandLeft.disabled = !opts.canLeft;
    if (this._btnExpandRight) this._btnExpandRight.disabled = !opts.canRight;
  }

  /**
   * Conecta callbacks de botões (menu/créditos/pause/loja).
    * @param {{onPlay:()=>void,onCredits:()=>void,onBackFromCredits:()=>void,onResume:()=>void,onRestart:()=>void,onReturnMenu:()=>void,onCloseShop:()=>void,onCloseExpand:()=>void,onExpandUp:()=>void,onExpandDown:()=>void,onExpandLeft:()=>void,onExpandRight:()=>void,onToggleMusic?:(enabled:boolean)=>void,onMusicVolume?:(volume01:number)=>void}} cb
   */
  bindCallbacks(cb) {
    if (this._btnPlay) this._btnPlay.addEventListener("click", cb.onPlay);
    this._onPlay = cb.onPlay;
    if (this._btnCredits) this._btnCredits.addEventListener("click", cb.onCredits);
    if (this._btnBackFromCredits) this._btnBackFromCredits.addEventListener("click", cb.onBackFromCredits);
    if (this._btnResume) this._btnResume.addEventListener("click", cb.onResume);
    if (this._btnRestart) this._btnRestart.addEventListener("click", cb.onRestart);
    if (this._btnReturnMenu) this._btnReturnMenu.addEventListener("click", cb.onReturnMenu);
    if (this._btnCloseShop) this._btnCloseShop.addEventListener("click", cb.onCloseShop);

    if (this._btnCloseExpand) this._btnCloseExpand.addEventListener("click", cb.onCloseExpand);
    if (this._btnExpandUp) this._btnExpandUp.addEventListener("click", cb.onExpandUp);
    if (this._btnExpandDown) this._btnExpandDown.addEventListener("click", cb.onExpandDown);
    if (this._btnExpandLeft) this._btnExpandLeft.addEventListener("click", cb.onExpandLeft);
    if (this._btnExpandRight) this._btnExpandRight.addEventListener("click", cb.onExpandRight);

    if (this._musicEnabled) {
      this._musicEnabled.addEventListener("change", () => {
        if (cb.onToggleMusic) cb.onToggleMusic(Boolean(this._musicEnabled.checked));
      });
    }
    if (this._musicVolume) {
      this._musicVolume.addEventListener("input", () => {
        const v = Number(this._musicVolume.value);
        const v01 = Number.isFinite(v) ? Math.max(0, Math.min(1, v / 100)) : 0.5;
        if (cb.onMusicVolume) cb.onMusicVolume(v01);
      });
    }

    if (this._languageSelect) {
      this._languageSelect.addEventListener("change", () => {
        const v = String(this._languageSelect.value);
        if (cb.onLanguageChange) cb.onLanguageChange(v);
      });
    }
  }
}

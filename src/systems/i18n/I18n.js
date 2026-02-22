/**
 * I18n.
 * - Tradução por chave (en/es/pt)
 * - Interpolação simples: "{name}".
 */
export class I18n {
  /**
   * @param {{language?:"en"|"es"|"pt"}} [opts]
   */
  constructor(opts = {}) {
    /** @type {"en"|"es"|"pt"} */
    this._lang = opts.language || "en";

    /** @type {Record<string, Record<string, string>>} */
    this._dict = {
      en: {
        "menu.title": "Claimed Lands",
        "menu.subtitle": "Enter your name and start",
        "menu.playerName": "Player name",
        "menu.playerNamePlaceholder": "e.g. Adventurer",
        "menu.defaultName": "Adventurer",
        "menu.language": "Language",
        "menu.play": "Play",
        "menu.credits": "Credits",

        "menu.music": "Music",
        "menu.musicEnable": "Enable music",
        "menu.musicVolume": "Music volume",

        "hud.player": "Player:",
        "hud.gold": "Gold:",
        "hud.wood": "Wood:",
        "hud.pressE": "Press E to interact",

        "pause.title": "Paused",
        "pause.resume": "Resume",
        "pause.restart": "Restart",
        "pause.returnMenu": "Return Menu",

        "shop.title": "Shop",
        "shop.subtitle": "Buy items using gold/wood",
        "shop.cost": "Cost: {gold} gold, {wood} wood",
        "shop.buy": "Buy",
        "shop.close": "Close",

        "shop.item.upgrade_axe_1.name": "Better axe",
        "shop.item.upgrade_axe_1.desc": "+2 wood per harvest (stacking)",
        "shop.item.upgrade_pickaxe_1.name": "Better pickaxe",
        "shop.item.upgrade_pickaxe_1.desc": "+2 gold per harvest (stacking)",

        "house.expandTitle": "Expand house",
        "house.expandSubtitle": "Choose a side to expand (cost: {gold} gold / {wood} wood)",
        "house.up": "Up",
        "house.down": "Down",
        "house.left": "Left",
        "house.right": "Right",
        "house.close": "Close",

        "credits.title": "Credits",
        "credits.project": "Project: {game}",
        "credits.developedBy": "Developed by:",
        "credits.linkedin": "LinkedIn:",
        "credits.thanks": "Thanks for playing.",
        "credits.back": "Back",

        "world.tree": "Tree",
        "world.gold": "Gold",
        "world.house": "House",
        "world.houseCost": "{gold} gold / {wood} wood",
        "world.merchant": "Merchant",
      },
      es: {
        "menu.title": "Claimed Lands",
        "menu.subtitle": "Escribe tu nombre y empieza",
        "menu.playerName": "Nombre del jugador",
        "menu.playerNamePlaceholder": "Ej.: Aventurero",
        "menu.defaultName": "Aventurero",
        "menu.language": "Idioma",
        "menu.play": "Jugar",
        "menu.credits": "Créditos",

        "menu.music": "Música",
        "menu.musicEnable": "Activar música",
        "menu.musicVolume": "Volumen de la música",

        "hud.player": "Jugador:",
        "hud.gold": "Oro:",
        "hud.wood": "Madera:",
        "hud.pressE": "Pulsa E para interactuar",

        "pause.title": "Pausado",
        "pause.resume": "Continuar",
        "pause.restart": "Reiniciar",
        "pause.returnMenu": "Volver al menú",

        "shop.title": "Tienda",
        "shop.subtitle": "Compra objetos con oro/madera",
        "shop.cost": "Costo: {gold} oro, {wood} madera",
        "shop.buy": "Comprar",
        "shop.close": "Cerrar",

        "shop.item.upgrade_axe_1.name": "Hacha mejor",
        "shop.item.upgrade_axe_1.desc": "+2 madera por recolección (acumula)",
        "shop.item.upgrade_pickaxe_1.name": "Pico mejor",
        "shop.item.upgrade_pickaxe_1.desc": "+2 oro por recolección (acumula)",

        "house.expandTitle": "Expandir casa",
        "house.expandSubtitle": "Elige un lado para expandir (costo: {gold} oro / {wood} madera)",
        "house.up": "Arriba",
        "house.down": "Abajo",
        "house.left": "Izquierda",
        "house.right": "Derecha",
        "house.close": "Cerrar",

        "credits.title": "Créditos",
        "credits.project": "Proyecto: {game}",
        "credits.developedBy": "Desarrollado por:",
        "credits.linkedin": "LinkedIn:",
        "credits.thanks": "Gracias por jugar.",
        "credits.back": "Volver",

        "world.tree": "Árbol",
        "world.gold": "Oro",
        "world.house": "Casa",
        "world.houseCost": "{gold} oro / {wood} madera",
        "world.merchant": "Mercader",
      },
      pt: {
        "menu.title": "Claimed Lands",
        "menu.subtitle": "Digite seu nome e inicie",
        "menu.playerName": "Nome do jogador",
        "menu.playerNamePlaceholder": "Ex.: Aventureiro",
        "menu.defaultName": "Aventureiro",
        "menu.language": "Idioma",
        "menu.play": "Play",
        "menu.credits": "Créditos",

        "menu.music": "Música",
        "menu.musicEnable": "Ativar música",
        "menu.musicVolume": "Volume da música",

        "hud.player": "Jogador:",
        "hud.gold": "Ouro:",
        "hud.wood": "Madeira:",
        "hud.pressE": "Pressione E para interagir",

        "pause.title": "Pausado",
        "pause.resume": "Resume",
        "pause.restart": "Restart",
        "pause.returnMenu": "Return Menu",

        "shop.title": "Loja",
        "shop.subtitle": "Compre itens usando ouro/madeira",
        "shop.cost": "Custo: {gold} ouro, {wood} madeira",
        "shop.buy": "Comprar",
        "shop.close": "Fechar",

        "shop.item.upgrade_axe_1.name": "Machado melhor",
        "shop.item.upgrade_axe_1.desc": "+2 madeira por coleta (acumula)",
        "shop.item.upgrade_pickaxe_1.name": "Picareta melhor",
        "shop.item.upgrade_pickaxe_1.desc": "+2 ouro por coleta (acumula)",

        "house.expandTitle": "Expandir casa",
        "house.expandSubtitle": "Escolha um lado para expandir (custo: {gold} ouro / {wood} madeira)",
        "house.up": "Cima",
        "house.down": "Baixo",
        "house.left": "Esquerda",
        "house.right": "Direita",
        "house.close": "Fechar",

        "credits.title": "Créditos",
        "credits.project": "Projeto: {game}",
        "credits.developedBy": "Desenvolvido por:",
        "credits.linkedin": "LinkedIn:",
        "credits.thanks": "Obrigado por jogar.",
        "credits.back": "Voltar",

        "world.tree": "Árvore",
        "world.gold": "Ouro",
        "world.house": "Casa",
        "world.houseCost": "{gold} ouro / {wood} madeira",
        "world.merchant": "Mercador",
      },
    };

    if (!this._dict[this._lang]) this._lang = "en";
  }

  /** @returns {"en"|"es"|"pt"} */
  getLanguage() {
    return this._lang;
  }

  /** @param {"en"|"es"|"pt"} lang */
  setLanguage(lang) {
    if (lang === "en" || lang === "es" || lang === "pt") {
      this._lang = lang;
    }
  }

  /**
   * @param {string} key
   * @param {Record<string, any>} [vars]
   */
  t(key, vars = {}) {
    const table = this._dict[this._lang] || this._dict.en;
    const fallback = this._dict.en || {};
    let s = table[key] ?? fallback[key] ?? key;
    s = String(s);

    return s.replace(/\{(\w+)\}/g, (_, name) => {
      const v = vars[name];
      if (v === null || v === undefined) return "";
      return String(v);
    });
  }
}

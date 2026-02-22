import { Game } from "./systems/Game.js";

// Ponto de entrada do app.
// Mantemos o escopo global limpo: apenas inicializamos o jogo aqui.
const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById("game"));

const game = new Game({
  canvas,
  // Nome default; pode ser trocado depois por UI de login/seleção.
  playerName: "Adventurer",
});

game.start();

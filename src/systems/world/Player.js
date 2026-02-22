/**
 * Player.
 * - Contém posição, recursos (ouro/madeira) e render
 * - Lógica de movimento é feita em update()
 */
export class Player {
  /**
   * @param {{name:string, x:number, y:number}} opts
   */
  constructor(opts) {
    this.name = opts.name;
    this.x = opts.x;
    this.y = opts.y;

    this.radius = 14;
    this.speed = 220; // px/s

    this.gold = 0;
    this.wood = 0;

    // Upgrades/itens (comprados na loja)
    this.axeLevel = 0;
    this.pickaxeLevel = 0;

    // Sprite/anim
    /** @type {"north"|"south"|"east"|"west"} */
    this.dir = "south";
    this.isMoving = false;
    this.animTime = 0;
  }

  /**
   * Quantidade de madeira por interação.
   */
  getWoodYield() {
    return 4 + this.axeLevel * 2;
  }

  /**
   * Quantidade de ouro por interação.
   */
  getGoldYield() {
    return 3 + this.pickaxeLevel * 2;
  }

  /**
   * @param {number} dt
   * @param {{isDown:(code:string)=>boolean}} input
   * @param {{width:number, height:number}} world
   */
  update(dt, input, world) {
    let dx = 0;
    let dy = 0;

    if (input.isDown("KeyW") || input.isDown("ArrowUp")) dy -= 1;
    if (input.isDown("KeyS") || input.isDown("ArrowDown")) dy += 1;
    if (input.isDown("KeyA") || input.isDown("ArrowLeft")) dx -= 1;
    if (input.isDown("KeyD") || input.isDown("ArrowRight")) dx += 1;

    // Normaliza diagonal
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      dx /= len;
      dy /= len;
    }

    this.isMoving = len > 0;
    if (this.isMoving) {
      if (Math.abs(dx) >= Math.abs(dy)) {
        this.dir = dx >= 0 ? "east" : "west";
      } else {
        this.dir = dy >= 0 ? "south" : "north";
      }
      this.animTime += dt;
    } else {
      this.animTime = 0;
    }

    this.x += dx * this.speed * dt;
    this.y += dy * this.speed * dt;

    // Clamp dentro do mundo
    this.x = this._clamp(this.x, this.radius, world.width - this.radius);
    this.y = this._clamp(this.y, this.radius, world.height - this.radius);
  }

  /**
   * Render do jogador (em coordenadas de tela, usando offset da camera).
   * @param {CanvasRenderingContext2D} ctx
   * @param {{offsetX:number, offsetY:number}} cam
   */
  render(ctx, cam) {
    const sx = this.x - cam.offsetX;
    const sy = this.y - cam.offsetY;

    ctx.save();
    // Se houver sprites carregados, o Game passa via ctx.__sprites (injetado no render).
    // Isso evita dependência global e mantém a assinatura simples.
    const sprites = ctx.__sprites || null;
    const frames = sprites?.player?.[this.dir] || null;

    if (frames && frames.length) {
      const fps = 8;
      const idx = this.isMoving ? Math.floor(this.animTime * fps) % frames.length : 0;
      const img = frames[idx] || frames[0];
      const size = 64;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, sx - size / 2, sy - size / 2, size, size);
    } else {
      // Fallback (sem assets)
      ctx.fillStyle = "#7dd3fc";
      ctx.beginPath();
      ctx.arc(sx, sy, this.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nome acima do personagem
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "12px system-ui";
    ctx.textAlign = "center";
    const labelOffsetY = frames && frames.length ? 64 / 2 : this.radius;
    ctx.fillText(this.name, sx, sy - labelOffsetY - 8);
    ctx.restore();
  }

  getSave() {
    return {
      name: this.name,
      x: this.x,
      y: this.y,
      gold: this.gold,
      wood: this.wood,
      axeLevel: this.axeLevel,
      pickaxeLevel: this.pickaxeLevel,
      dir: this.dir,
    };
  }

  /**
   * @param {{name?:string, x:number, y:number, gold:number, wood:number}} save
   */
  applySave(save) {
    if (save.name) this.name = save.name;
    this.x = Number.isFinite(Number(save.x)) ? Number(save.x) : this.x;
    this.y = Number.isFinite(Number(save.y)) ? Number(save.y) : this.y;

    const gold = Number(save.gold);
    const wood = Number(save.wood);
    this.gold = Number.isFinite(gold) ? gold : 0;
    this.wood = Number.isFinite(wood) ? wood : 0;

    const axeLevel = Number(save.axeLevel);
    const pickaxeLevel = Number(save.pickaxeLevel);
    this.axeLevel = Number.isFinite(axeLevel) ? Math.max(0, Math.floor(axeLevel)) : 0;
    this.pickaxeLevel = Number.isFinite(pickaxeLevel) ? Math.max(0, Math.floor(pickaxeLevel)) : 0;

    if (save.dir === "north" || save.dir === "south" || save.dir === "east" || save.dir === "west") {
      this.dir = save.dir;
    }
  }

  _clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
}

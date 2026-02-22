/**
 * World (mapa).
 * - Define dimensões do mundo (maior que a tela)
 * - Mantém recursos (árvore/mina) com quantidade + respawn
 * - Mantém NPCs (ex.: mercador) e casas compráveis
 * - Não tem UI: expõe apenas alvos de interação para o Game decidir o que fazer
 */
export class World {
  /**
   * @param {{width:number, height:number}} opts
   */
  constructor(opts) {
    this.width = opts.width;
    this.height = opts.height;

    /** @type {Array<{id:string,type:"tree"|"mine",x:number,y:number,remaining:number}>} */
    this.resources = [];

    /** @type {Array<{id:string,role:"merchant",x:number,y:number,vx:number,vy:number,dir:"north"|"south"|"east"|"west",animTime:number,changeMs:number}>} */
    this.npcs = [];

    /** @type {Array<{id:string,owned:boolean,cost:{gold:number,wood:number},tiles:Array<{tx:number,ty:number}>}>} */
    this.houses = [];

    this._interactionRadius = 52;
    this._tileSize = 48;
    this._houseCost = { gold: 100, wood: 100 };
    this._houseExpandCost = { gold: 100, wood: 100 };
    this._desiredTrees = 22;
    this._desiredMines = 10;
    this._respawnCooldownMs = 0;
    this._idCounter = 1;

    this._spawnInitial();
  }

  /**
   * Atualiza sistemas do mundo (respawn de recursos).
   * @param {number} dtSeconds
   * @param {{x:number,y:number}} player
   */
  update(dtSeconds, player) {
    // Movimento de NPCs
    this._updateNpcs(dtSeconds);

    this._respawnCooldownMs -= dtSeconds * 1000;
    if (this._respawnCooldownMs > 0) return;

    // Se recursos acabarem no mapa, repõe em posições novas.
    // Um spawn por tick para evitar "pop" excessivo.
    const treeCount = this.resources.filter((r) => r.type === "tree").length;
    const mineCount = this.resources.filter((r) => r.type === "mine").length;

    if (treeCount < this._desiredTrees) {
      this._spawnResource("tree", player);
      this._respawnCooldownMs = 450;
      return;
    }

    if (mineCount < this._desiredMines) {
      this._spawnResource("mine", player);
      this._respawnCooldownMs = 450;
    }
  }

  /**
   * Retorna o alvo de interação no raio (ou null), com prioridade estrita:
   * NPC > casa > recurso.
   * @param {{x:number,y:number}} player
   * @returns {null | {kind:"resource", resource:any} | {kind:"npc", npc:any} | {kind:"house", house:any}}
   */
  getInteractionTarget(player) {
    // Prioridade estrita: se houver NPC no raio, ele sempre ganha.
    let best = null;
    let bestDist = Infinity;
    for (const n of this.npcs) {
      const d = Math.hypot(n.x - player.x, n.y - player.y);
      if (d <= this._interactionRadius && d < bestDist) {
        bestDist = d;
        best = { kind: "npc", npc: n };
      }
    }
    if (best) return best;

    bestDist = Infinity;
    for (const h of this.houses) {
      let d = Infinity;
      for (const t of h.tiles) {
        const p = this._tileCenterToWorld(t.tx, t.ty);
        d = Math.min(d, Math.hypot(p.x - player.x, p.y - player.y));
      }
      if (d <= this._interactionRadius && d < bestDist) {
        bestDist = d;
        best = { kind: "house", house: h };
      }
    }
    if (best) return best;

    // Recursos
    bestDist = Infinity;
    for (const r of this.resources) {
      const d = Math.hypot(r.x - player.x, r.y - player.y);
      if (d <= this._interactionRadius && d < bestDist) {
        bestDist = d;
        best = { kind: "resource", resource: r };
      }
    }

    return best;
  }

  /**
   * Interage com um alvo específico.
   * @param {any} player
   * @param {any} target
   */
  interact(player, target) {
    if (!target) return;
    if (target.kind === "resource") {
      this._harvestResource(player, target.resource);
      return;
    }
    if (target.kind === "house") {
      this._buyHouse(player, target.house);
    }
  }

  /**
   * Retorna opções de expansão disponíveis para uma casa (lado livre dentro do mapa e sem colisões).
   * @param {{id:string,tiles:Array<{tx:number,ty:number}>}} house
   */
  getHouseExpandOptions(house) {
    const dirs = {
      up: { dx: 0, dy: -1 },
      down: { dx: 0, dy: 1 },
      left: { dx: -1, dy: 0 },
      right: { dx: 1, dy: 0 },
    };

    /** @type {{up:boolean,down:boolean,left:boolean,right:boolean}} */
    const can = { up: false, down: false, left: false, right: false };

    const occupied = this._getOccupiedHouseTiles();

    const tiles = house.tiles;
    const houseSet = new Set(tiles.map((t) => `${t.tx},${t.ty}`));

    for (const [key, d] of Object.entries(dirs)) {
      // Candidatos: quaisquer tiles de borda podem expandir para fora
      let ok = false;
      for (const t of tiles) {
        const ntx = t.tx + d.dx;
        const nty = t.ty + d.dy;
        const coord = `${ntx},${nty}`;
        if (houseSet.has(coord)) continue;
        if (occupied.has(coord)) continue;
        if (!this._isTileInsideWorld(ntx, nty)) continue;

        const p = this._tileCenterToWorld(ntx, nty);
        if (this._hasResourceInTile(ntx, nty)) continue;
        if (this.npcs.some((n) => Math.hypot(n.x - p.x, n.y - p.y) < this._tileSize * 0.6)) continue;

        ok = true;
        break;
      }
      can[key] = ok;
    }

    return can;
  }

  /**
   * Tenta comprar uma expansão.
   * @param {{gold:number,wood:number}} player
   * @param {{tiles:Array<{tx:number,ty:number}>}} house
   * @param {"up"|"down"|"left"|"right"} dir
   */
  tryExpandHouse(player, house, dir) {
    if (!house?.owned) return false;

    const cost = this._houseExpandCost;
    if (player.gold < cost.gold) return false;
    if (player.wood < cost.wood) return false;

    const d = dir === "up" ? { dx: 0, dy: -1 } : dir === "down" ? { dx: 0, dy: 1 } : dir === "left" ? { dx: -1, dy: 0 } : { dx: 1, dy: 0 };

    const occupied = this._getOccupiedHouseTiles();
    const houseSet = new Set(house.tiles.map((t) => `${t.tx},${t.ty}`));

    // Primeiro tile válido na direção.
    for (const t of house.tiles) {
      const ntx = t.tx + d.dx;
      const nty = t.ty + d.dy;
      const coord = `${ntx},${nty}`;
      if (houseSet.has(coord)) continue;
      if (occupied.has(coord)) continue;
      if (!this._isTileInsideWorld(ntx, nty)) continue;
      if (this._hasResourceInTile(ntx, nty)) continue;

      const p = this._tileCenterToWorld(ntx, nty);
      if (this.npcs.some((n) => Math.hypot(n.x - p.x, n.y - p.y) < this._tileSize * 0.6)) continue;

      player.gold -= cost.gold;
      player.wood -= cost.wood;
      house.tiles.push({ tx: ntx, ty: nty });
      return true;
    }

    return false;
  }

  /**
   * Renderiza o mundo (chão + entidades).
   * @param {CanvasRenderingContext2D} ctx
   * @param {{offsetX:number, offsetY:number, viewportW:number, viewportH:number}} cam
   */
  render(ctx, cam) {
    this._renderGround(ctx, cam);

    for (const house of this.houses) {
      this._renderHouse(ctx, house, cam);
    }

    for (const npc of this.npcs) {
      this._renderNpc(ctx, npc, cam);
    }

    for (const r of this.resources) {
      this._renderResource(ctx, r, cam);
    }
  }

  getSave() {
    return {
      resources: this.resources.map((r) => ({ id: r.id, type: r.type, x: r.x, y: r.y, remaining: r.remaining })),
      houses: this.houses.map((h) => ({ id: h.id, owned: h.owned, tiles: h.tiles })),
    };
  }

  /**
   * @param {{resources?: Array<any>, houses?: Array<any>}} save
   */
  applySave(save) {
    if (save?.resources && Array.isArray(save.resources)) {
      this.resources = save.resources
        .filter((r) => r && (r.type === "tree" || r.type === "mine"))
        .map((r) => ({
          id: String(r.id),
          type: r.type,
          x: Number(r.x),
          y: Number(r.y),
          remaining: Math.max(0, Number(r.remaining)),
        }))
        .filter((r) => r.remaining > 0);

      // Evita IDs duplicados em spawns futuros.
      let maxSuffix = 0;
      for (const r of this.resources) {
        const m = String(r.id).match(/_(\d+)$/);
        if (m) maxSuffix = Math.max(maxSuffix, Number(m[1]));
      }
      if (maxSuffix > 0) this._idCounter = Math.max(this._idCounter, maxSuffix + 1);
    }

    if (save?.houses && Array.isArray(save.houses)) {
      const map = new Map(save.houses.map((h) => [String(h.id), h]));
      for (const house of this.houses) {
        const baseTiles = house.tiles;
        if (!map.has(house.id)) continue;
        const saved = map.get(house.id);
        house.owned = Boolean(saved.owned);

        if (Array.isArray(saved.tiles) && saved.tiles.length) {
          house.tiles = saved.tiles
            .map((t) => ({ tx: Math.floor(Number(t.tx)), ty: Math.floor(Number(t.ty)) }))
            .filter((t) => Number.isFinite(t.tx) && Number.isFinite(t.ty) && this._isTileInsideWorld(t.tx, t.ty));

          if (!house.tiles.length) {
            // Fallback para tile base
            house.tiles = baseTiles;
          }
        } else {
          house.tiles = baseTiles;
        }
      }
    }
  }

  _spawnInitial() {
    // Casas compráveis (cada casa começa com 1 tile)
    this.houses.push({ id: "house_1", owned: false, cost: { ...this._houseCost }, tiles: [{ tx: 20, ty: 11 }] });
    this.houses.push({ id: "house_2", owned: false, cost: { ...this._houseCost }, tiles: [{ tx: 34, ty: 20 }] });

    // NPC mercador (loja)
    const m = this._tileCenterToWorld(8, 7);
    this.npcs.push({
      id: "npc_merchant_1",
      role: "merchant",
      x: m.x,
      y: m.y,
      vx: 1,
      vy: 0,
      dir: "east",
      animTime: 0,
      changeMs: 800,
    });

    // Recursos iniciais (random)
    for (let i = 0; i < this._desiredTrees; i++) this._spawnResource("tree", { x: -9999, y: -9999 });
    for (let i = 0; i < this._desiredMines; i++) this._spawnResource("mine", { x: -9999, y: -9999 });
  }

  /**
   * @param {"tree"|"mine"} type
   * @param {{x:number,y:number}} avoid (geralmente o jogador)
   */
  _spawnResource(type, avoid) {
    const radiusFromPlayer = 140;
    const attempts = 60;

    for (let i = 0; i < attempts; i++) {
      const x = 40 + Math.random() * (this.width - 80);
      const y = 40 + Math.random() * (this.height - 80);

      if (Math.hypot(x - avoid.x, y - avoid.y) < radiusFromPlayer) continue;

      // Evita spawn em cima de casas (incluindo expansões) e NPCs
      if (this._isPointInsideAnyHouse(x, y)) continue;
      if (this.npcs.some((n) => Math.hypot(x - n.x, y - n.y) < 80)) continue;

      const id = `${type}_${this._idCounter++}`;
      const remaining = type === "tree" ? 3 : 3;
      this.resources.push({ id, type, x, y, remaining });
      return;
    }
  }

  /**
   * Coleta recurso e remove do mundo ao acabar.
   * @param {any} player
   * @param {{id:string,type:"tree"|"mine",remaining:number}} res
   */
  _harvestResource(player, res) {
    if (!res || res.remaining <= 0) return;

    if (res.type === "tree") {
      player.wood += typeof player.getWoodYield === "function" ? player.getWoodYield() : 4;
    } else if (res.type === "mine") {
      player.gold += typeof player.getGoldYield === "function" ? player.getGoldYield() : 3;
    }

    res.remaining -= 1;

    // Destrói árvore/mina sem recursos.
    if (res.remaining <= 0) {
      this.resources = this.resources.filter((r) => r.id !== res.id);
    }
  }

  /**
   * Compra uma casa (se tiver recursos).
   * @param {{gold:number,wood:number}} player
   * @param {{owned:boolean,cost:{gold:number,wood:number}}} house
   */
  _buyHouse(player, house) {
    if (!house || house.owned) return;
    if (player.gold < house.cost.gold) return;
    if (player.wood < house.cost.wood) return;

    player.gold -= house.cost.gold;
    player.wood -= house.cost.wood;
    house.owned = true;
  }

  _renderGround(ctx, cam) {
    ctx.save();
    ctx.fillStyle = "#0b0d12";
    ctx.fillRect(0, 0, cam.viewportW, cam.viewportH);

    // Background do jogo (fica atrás de tudo)
    const bg = ctx.__sprites?.backgroundGame || null;
    if (bg) {
      // Desenha no espaço do mundo, alinhado com a câmera.
      // Estica para cobrir o tamanho do mundo (simples e robusto).
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bg, -cam.offsetX, -cam.offsetY, this.width, this.height);
      ctx.restore();
      return;
    }

    // Fallback: grade simples para mostrar movimento da câmera.
    const grid = 80;
    const startX = Math.floor(cam.offsetX / grid) * grid;
    const startY = Math.floor(cam.offsetY / grid) * grid;

    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;

    for (let x = startX; x < cam.offsetX + cam.viewportW + grid; x += grid) {
      const sx = x - cam.offsetX;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, cam.viewportH);
      ctx.stroke();
    }

    for (let y = startY; y < cam.offsetY + cam.viewportH + grid; y += grid) {
      const sy = y - cam.offsetY;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(cam.viewportW, sy);
      ctx.stroke();
    }

    ctx.restore();
  }

  _renderResource(ctx, r, cam) {
    const sx = r.x - cam.offsetX;
    const sy = r.y - cam.offsetY;

    const t = ctx.__i18n?.t ? (key, vars) => ctx.__i18n.t(key, vars) : (key) => key;

    ctx.save();
    const sprites = ctx.__sprites || null;
    if (r.type === "tree") {
      const img = sprites?.tree || null;
      if (img) {
        const size = 64;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, sx - size / 2, sy - size / 2, size, size);
      } else {
        ctx.fillStyle = "rgba(34,197,94,0.95)";
        ctx.beginPath();
        ctx.arc(sx, sy, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      this._renderLabel(ctx, t("world.tree"), sx, sy - 38);
    } else if (r.type === "mine") {
      const img = sprites?.gold || null;
      if (img) {
        const size = 64;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, sx - size / 2, sy - size / 2, size, size);
      } else {
        ctx.fillStyle = "rgba(250,204,21,0.9)";
        ctx.beginPath();
        ctx.arc(sx, sy, 16, 0, Math.PI * 2);
        ctx.fill();
      }
      this._renderLabel(ctx, t("world.gold"), sx, sy - 38);
    }
    ctx.restore();
  }

  _renderNpc(ctx, npc, cam) {
    const sx = npc.x - cam.offsetX;
    const sy = npc.y - cam.offsetY;

    const t = ctx.__i18n?.t ? (key, vars) => ctx.__i18n.t(key, vars) : (key) => key;

    ctx.save();
    const sprites = ctx.__sprites || null;
    const frames = sprites?.merchant?.[npc.dir] || null;
    if (frames && frames.length) {
      const fps = 7;
      const idx = Math.floor(npc.animTime * fps) % frames.length;
      const img = frames[idx] || frames[0];
      const size = 64;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, sx - size / 2, sy - size / 2, size, size);
    } else {
      ctx.fillStyle = "rgba(244,114,182,0.95)";
      ctx.beginPath();
      ctx.arc(sx, sy, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "12px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(t("world.merchant"), sx, sy - 40);
    ctx.restore();
  }

  _updateNpcs(dt) {
    const speed = 80;
    for (const n of this.npcs) {
      if (n.role !== "merchant") continue;

      n.changeMs -= dt * 1000;
      if (n.changeMs <= 0) {
        // escolhe uma direção aleatória (4 dir)
        const pick = Math.floor(Math.random() * 4);
        if (pick === 0) {
          n.vx = 1;
          n.vy = 0;
          n.dir = "east";
        } else if (pick === 1) {
          n.vx = -1;
          n.vy = 0;
          n.dir = "west";
        } else if (pick === 2) {
          n.vx = 0;
          n.vy = 1;
          n.dir = "south";
        } else {
          n.vx = 0;
          n.vy = -1;
          n.dir = "north";
        }
        n.changeMs = 900 + Math.random() * 1800;
      }

      n.animTime += dt;

      const nextX = n.x + n.vx * speed * dt;
      const nextY = n.y + n.vy * speed * dt;

      // bounds
      const clampedX = Math.max(24, Math.min(this.width - 24, nextX));
      const clampedY = Math.max(24, Math.min(this.height - 24, nextY));

      // evita entrar em casas
      if (this._isPointInsideAnyHouse(clampedX, clampedY)) {
        n.changeMs = 200;
        // inverte
        n.vx *= -1;
        n.vy *= -1;
        if (n.vx === 1) n.dir = "east";
        else if (n.vx === -1) n.dir = "west";
        else if (n.vy === 1) n.dir = "south";
        else n.dir = "north";
        continue;
      }

      n.x = clampedX;
      n.y = clampedY;
    }
  }

  _renderHouse(ctx, house, cam) {
    ctx.save();
    // Tom mais escuro para ficar fácil de ver no background.
    ctx.fillStyle = house.owned ? "rgba(0,0,0,0.28)" : "rgba(0,0,0,0.42)";

    const t = ctx.__i18n?.t ? (key, vars) => ctx.__i18n.t(key, vars) : (key) => key;

    const size = this._tileSize;
    let labelPoint = null;
    for (const t of house.tiles) {
      const p = this._tileCenterToWorld(t.tx, t.ty);
      const sx = p.x - cam.offsetX;
      const sy = p.y - cam.offsetY;
      ctx.fillRect(sx - size / 2, sy - size / 2, size, size);
      if (!labelPoint) labelPoint = { sx, sy };
    }

    if (labelPoint) {
      this._renderLabel(ctx, t("world.house"), labelPoint.sx, labelPoint.sy - size / 2 - 10);
      if (!house.owned) {
        this._renderLabel(ctx, t("world.houseCost", { gold: house.cost.gold, wood: house.cost.wood }), labelPoint.sx, labelPoint.sy - size / 2 - 26);
      }
    }

    ctx.restore();
  }

  _renderLabel(ctx, text, x, y) {
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.font = "12px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  _tileCenterToWorld(tx, ty) {
    return {
      x: tx * this._tileSize + this._tileSize / 2,
      y: ty * this._tileSize + this._tileSize / 2,
    };
  }

  _worldToTile(x, y) {
    return {
      tx: Math.floor(x / this._tileSize),
      ty: Math.floor(y / this._tileSize),
    };
  }

  _isTileInsideWorld(tx, ty) {
    const x = tx * this._tileSize;
    const y = ty * this._tileSize;
    return x >= 0 && y >= 0 && x + this._tileSize <= this.width && y + this._tileSize <= this.height;
  }

  _getHouseCenter(house) {
    // Centro = primeiro tile
    const t = house.tiles[0];
    return this._tileCenterToWorld(t.tx, t.ty);
  }

  _getOccupiedHouseTiles() {
    const s = new Set();
    for (const h of this.houses) {
      for (const t of h.tiles) {
        s.add(`${t.tx},${t.ty}`);
      }
    }
    return s;
  }

  _isPointInsideAnyHouse(x, y) {
    const tile = this._worldToTile(x, y);
    const coord = `${tile.tx},${tile.ty}`;
    return this._getOccupiedHouseTiles().has(coord);
  }

  _hasResourceInTile(tx, ty) {
    const minX = tx * this._tileSize;
    const minY = ty * this._tileSize;
    const maxX = minX + this._tileSize;
    const maxY = minY + this._tileSize;
    return this.resources.some((r) => r.x >= minX && r.x < maxX && r.y >= minY && r.y < maxY);
  }
}

/**
 * Catálogo de itens da loja.
 * Mantemos separado para ficar fácil de expandir (novos itens, efeitos, custos).
 */

/**
 * @returns {Array<{id:string,nameKey:string,descKey:string,cost:{gold:number,wood:number}}>} 
 */
export function getShopCatalog() {
  return [
    {
      id: "upgrade_axe_1",
      nameKey: "shop.item.upgrade_axe_1.name",
      descKey: "shop.item.upgrade_axe_1.desc",
      cost: { gold: 10, wood: 0 },
    },
    {
      id: "upgrade_pickaxe_1",
      nameKey: "shop.item.upgrade_pickaxe_1.name",
      descKey: "shop.item.upgrade_pickaxe_1.desc",
      cost: { gold: 10, wood: 5 },
    },
  ];
}

/**
 * Aplica a compra no jogador.
 * @param {{axeLevel:number,pickaxeLevel:number,gold:number,wood:number}} player
 * @param {string} itemId
 */
export function applyPurchase(player, itemId) {
  if (itemId === "upgrade_axe_1") {
    player.axeLevel += 1;
    return;
  }
  if (itemId === "upgrade_pickaxe_1") {
    player.pickaxeLevel += 1;
  }
}

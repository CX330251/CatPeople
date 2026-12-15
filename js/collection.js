/**
 * 图鉴层：展示玩家实际拥有的猫咪、服装、物品与装饰。
 *  - 猫咪来自 cats_home + 已领养记录
 *  - 服装 / 物品来自 store_items（wardrobe 永久品 / inventory 消耗品）
 *  - 装饰来自 decor_items + decorOwned
 */
(function (global) {
  'use strict';

  const D = global.CatGameData;

  function cats(state) {
    return global.Cattery.unlockedCats(state).map(function (cat) {
      return {
        catID: cat.catID,
        name: cat.name,
        type: cat.type,
        icon: cat.icon,
        artKey: cat.artKey || cat.catID
      };
    });
  }

  function clothes(state) {
    const list = [];
    D.store_items.forEach(function (item) {
      if (item.type !== 'clothes') return;
      const count = global.Shop.inWardrobe(state, item.itemID);
      if (count > 0) {
        list.push({
          itemID: item.itemID,
          name: item.name,
          icon: item.icon,
          count: count
        });
      }
    });
    return list;
  }

  /** 背包里的消耗品 */
  function items(state) {
    const list = [];
    D.store_items.forEach(function (item) {
      if (!item.consumable) return;
      const count = global.Shop.owned(state, item.itemID);
      if (count > 0) {
        list.push({
          itemID: item.itemID,
          name: item.name,
          type: item.type,
          icon: item.icon,
          count: count
        });
      }
    });
    return list;
  }

  /** 已购买的装饰（含是否装备） */
  function decor(state) {
    const owned = Array.isArray(state.decorOwned) ? state.decorOwned : [];
    return owned.map(function (decorID) {
      const d = global.Decor.decorById(decorID);
      if (!d) return null;
      return {
        decorID: d.decorID,
        name: d.name,
        icon: d.icon,
        slot: d.slot,
        desc: d.desc,
        equipped: global.Decor.isEquipped(state, decorID)
      };
    }).filter(Boolean);
  }

  function summary(state) {
    const catList = cats(state);
    const clothesList = clothes(state);
    const itemList = items(state);
    const decorList = decor(state);

    let clothesCount = 0;
    clothesList.forEach(function (item) { clothesCount += item.count; });
    let itemCount = 0;
    itemList.forEach(function (item) { itemCount += item.count; });

    return {
      cats: catList.length,
      clothes: clothesCount,
      clothesKinds: clothesList.length,
      items: itemCount,
      itemKinds: itemList.length,
      decor: decorList.length
    };
  }

  global.Collection = {
    cats: cats,
    clothes: clothes,
    items: items,
    decor: decor,
    summary: summary
  };
})(window);

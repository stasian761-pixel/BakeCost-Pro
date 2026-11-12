/**
 * Движок пресетов упаковки и тары (VF-005: Готовый пресет комплекта упаковки 280 ₽).
 *
 * Устраняет главную «черную дыру» скрытых убытков домашней кондитерской:
 * В смете начинающие кондитеры закладывают абстрактные 80-90 ₽ на коробку,
 * забывая про усиленную подложку 3.2 мм, атласную ленту 2 м, пакет-майку и стикер.
 * Полный комплект торта обходится ровно в 280 ₽.
 */

export interface PackagingBundleItem {
  id: string;
  name: string;
  priceRub: number;
  isRequiredByDefault: boolean;
  ingredientId?: string; // Связь с Кладовой
  quantityInBundle?: number; // Сколько единиц (м/шт) входит в комплект по умолчанию (1 по умолчанию)
}

export interface PackagingBundlePreset {
  id: string;
  title: string;
  description: string;
  defaultTotalRub: number;
  items: PackagingBundleItem[];
}

export const PACKAGING_PRESETS: Record<string, PackagingBundlePreset> = {
  standard_cake_d24: {
    id: 'standard_cake_d24',
    title: 'Торт d24 см',
    description: 'Коробка d24 + подложка 3.2 мм + лента 2м + пакет + стикер',
    defaultTotalRub: 280.0,
    items: [
      {
        id: 'p_box_d24',
        ingredientId: 'ing_box_d24',
        name: 'Коробка d24 с окном',
        priceRub: 135.0,
        isRequiredByDefault: true,
      },
      {
        id: 'p_base_d24',
        ingredientId: 'ing_base_d24',
        name: 'Подложка усиленная 3.2 мм',
        priceRub: 65.0,
        isRequiredByDefault: true,
      },
      {
        id: 'p_ribbon',
        ingredientId: 'ing_ribbon_25mm',
        quantityInBundle: 2,
        name: 'Атласная лента (2 м)',
        priceRub: 16.0,
        isRequiredByDefault: true,
      },
      {
        id: 'p_bag',
        ingredientId: 'ing_bag_heavy',
        name: 'Пакет для переноски',
        priceRub: 55.0,
        isRequiredByDefault: true,
      },
      {
        id: 'p_sticker',
        name: 'Наклейка + визитка',
        priceRub: 9.0,
        isRequiredByDefault: true,
      },
    ],
  },
  bento_cake: {
    id: 'bento_cake',
    title: 'Бенто-бокс',
    description: 'Ланч-бокс тростник + ложечка + свечка + крафт-пакет',
    defaultTotalRub: 110.0,
    items: [
      {
        id: 'p_bento_box',
        name: 'Ланч-бокс тростниковый d12',
        priceRub: 45.0,
        isRequiredByDefault: true,
      },
      {
        id: 'p_wood_spoon',
        name: 'Деревянная ложечка',
        priceRub: 15.0,
        isRequiredByDefault: true,
      },
      {
        id: 'p_candle',
        name: 'Свечка тонкая золотая',
        priceRub: 15.0,
        isRequiredByDefault: true,
      },
      {
        id: 'p_kraft_bag',
        name: 'Крафт-пакет с плоским дном',
        priceRub: 35.0,
        isRequiredByDefault: true,
      },
    ],
  },
  cupcakes_6x: {
    id: 'cupcakes_6x',
    title: 'Капкейки x6',
    description: 'Коробка с ложементом + 6 капсул + лента + пакет',
    defaultTotalRub: 145.0,
    items: [
      {
        id: 'p_box_cup_6',
        ingredientId: 'ing_box_cupcakes_6',
        name: 'Коробка на 6 ячеек с окном',
        priceRub: 85.0,
        isRequiredByDefault: true,
      },
      {
        id: 'p_capsules_6',
        ingredientId: 'ing_capsules_cupcakes',
        quantityInBundle: 6,
        name: 'Капсулы усиленные (6 шт)',
        priceRub: 12.0,
        isRequiredByDefault: true,
      },
      {
        id: 'p_ribbon_15',
        name: 'Лента атласная (1.5 м)',
        priceRub: 13.0,
        isRequiredByDefault: true,
      },
      {
        id: 'p_kraft_bag_cup',
        name: 'Крафт-пакет с дном',
        priceRub: 35.0,
        isRequiredByDefault: true,
      },
    ],
  },
  none: {
    id: 'none',
    title: 'Без упаковки',
    description: 'Упаковка предоставляется заказчиком',
    defaultTotalRub: 0.0,
    items: [],
  },
};

const PACKAGING_PRESET_ALIASES: Record<string, string> = {
  bento_box: 'bento_cake',
  cupcakes_6: 'cupcakes_6x',
};

/**
 * Нормализует синонимы кодов пресетов упаковки (например, bento_box -> bento_cake).
 */
export function normalizePackagingPresetId(presetId: string): string {
  return PACKAGING_PRESET_ALIASES[presetId] ?? presetId;
}

/**
 * Получить пресет упаковки по его идентификатору (с дефолтным возвратом торта 280 ₽).
 */
export function getPackagingPreset(presetId: string): PackagingBundlePreset {
  const normalizedId = normalizePackagingPresetId(presetId);
  return PACKAGING_PRESETS[normalizedId] ?? PACKAGING_PRESETS.standard_cake_d24;
}

/**
 * Получить список всех доступных пресетов для чипов выбора.
 */
export function getAllPackagingPresets(): PackagingBundlePreset[] {
  return [
    PACKAGING_PRESETS.standard_cake_d24,
    PACKAGING_PRESETS.bento_cake,
    PACKAGING_PRESETS.cupcakes_6x,
    PACKAGING_PRESETS.none,
  ];
}

/**
 * Рассчитать итоговую стоимость комплекта упаковки на основе выбранных элементов.
 * Если activeItemIds не передан, суммируются все элементы, где isRequiredByDefault = true.
 */
export function calculatePackagingCost(
  items: PackagingBundleItem[],
  activeItemIds?: string[],
): number {
  if (!items || items.length === 0) return 0.0;

  const activeSet = activeItemIds ? new Set(activeItemIds) : null;
  const total = items.reduce((sum, item) => {
    const isIncluded = activeSet ? activeSet.has(item.id) : item.isRequiredByDefault;
    return isIncluded ? sum + item.priceRub : sum;
  }, 0);

  return Number(total.toFixed(2));
}

/**
 * Фабрика пользовательского расходника (например, топпер или дизайнерская открытка).
 */
export function createCustomPackagingItem(name: string, priceRub: number): PackagingBundleItem {
  return {
    id: `custom_pkg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim(),
    priceRub: Math.max(0, Number(priceRub.toFixed(2))),
    isRequiredByDefault: true,
  };
}

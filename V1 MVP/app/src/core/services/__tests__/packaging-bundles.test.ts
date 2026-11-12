import { describe, expect, it } from 'vitest';
import {
  PACKAGING_PRESETS,
  calculatePackagingCost,
  createCustomPackagingItem,
  getAllPackagingPresets,
  getPackagingPreset,
} from '../packaging-bundles';

describe('PackagingBundlesEngine (VF-005: Пресеты упаковки и тары)', () => {
  it('пресет standard_cake_d24 составляет ровно 280 ₽ кулинарного стандарта', () => {
    const preset = getPackagingPreset('standard_cake_d24');

    expect(preset.defaultTotalRub).toBe(280.0);
    expect(preset.items).toHaveLength(5);

    const calculated = calculatePackagingCost(preset.items);
    expect(calculated).toBe(280.0);
  });

  it('пресет bento_cake составляет 110 ₽', () => {
    const preset = getPackagingPreset('bento_cake');
    expect(preset.defaultTotalRub).toBe(110.0);
    expect(calculatePackagingCost(preset.items)).toBe(110.0);
  });

  it('пресет cupcakes_6x составляет 145 ₽', () => {
    const preset = getPackagingPreset('cupcakes_6x');
    expect(preset.defaultTotalRub).toBe(145.0);
    expect(calculatePackagingCost(preset.items)).toBe(145.0);
  });

  it('пресет none возвращает 0 ₽', () => {
    const preset = getPackagingPreset('none');
    expect(preset.defaultTotalRub).toBe(0.0);
    expect(calculatePackagingCost(preset.items)).toBe(0.0);
  });

  it('getPackagingPreset возвращает стандартный торт d24 при неизвестном ID', () => {
    const fallback = getPackagingPreset('unknown_preset_xyz');
    expect(fallback.id).toBe('standard_cake_d24');
    expect(fallback.defaultTotalRub).toBe(280.0);
  });

  it('calculatePackagingCost с activeItemIds корректно пересчитывает сумму при снятии галочки (например, без пакета)', () => {
    const preset = PACKAGING_PRESETS.standard_cake_d24;

    // Включаем все элементы, кроме пакета (55 ₽)
    const activeIds = ['p_box_d24', 'p_base_d24', 'p_ribbon', 'p_sticker'];
    const totalWithoutBag = calculatePackagingCost(preset.items, activeIds);

    // 280 - 55 = 225 ₽
    expect(totalWithoutBag).toBe(225.0);
  });

  it('getAllPackagingPresets возвращает 4 базовых пресета', () => {
    const presets = getAllPackagingPresets();
    expect(presets).toHaveLength(4);
    expect(presets.map((p) => p.id)).toEqual([
      'standard_cake_d24',
      'bento_cake',
      'cupcakes_6x',
      'none',
    ]);
  });

  it('createCustomPackagingItem создает валидный пользовательский расходник', () => {
    const custom = createCustomPackagingItem('  Акриловый топпер С Днем Рождения  ', 180.5);

    expect(custom.name).toBe('Акриловый топпер С Днем Рождения');
    expect(custom.priceRub).toBe(180.5);
    expect(custom.isRequiredByDefault).toBe(true);
    expect(custom.id).toContain('custom_pkg_');
  });

  it('разрешает исторические алиасы сидов bento_box и cupcakes_6 в канонические пресеты', () => {
    expect(getPackagingPreset('bento_box').id).toBe('bento_cake');
    expect(getPackagingPreset('cupcakes_6').id).toBe('cupcakes_6x');
  });
});

import DessertDetailScreen from '@/../app/dessert/[id]';
import * as dessertsRepo from '@/core/repositories/desserts-repository';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';

function extractAllText(node: ReactTestRenderer.ReactTestInstance): string[] {
  const texts: string[] = [];
  for (const child of node.children) {
    if (typeof child === 'string' || typeof child === 'number') {
      texts.push(String(child));
    } else if (child && typeof child === 'object') {
      texts.push(...extractAllText(child));
    }
  }
  return texts;
}

describe('DessertDetailScreen (/dessert/[id])', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useLocalSearchParams).mockReturnValue({ id: 'seed_dessert_velvet_cloud' });
  });

  it('рендерит реальный состав, себестоимость и историю пересчета', async () => {
    vi.spyOn(dessertsRepo, 'getDessertDetailsById').mockResolvedValue({
      dessert: {
        id: 'seed_dessert_velvet_cloud',
        userId: 'local_user',
        name: 'Шоколадный шифон с малиной',
        category: 'cake',
        shapeType: 'round',
        baseDiameterCm: 18,
        baseWidthCm: null,
        baseLengthCm: null,
        baseWeightKg: 2.0,
        weightBufferG: 150,
        packagingPresetCode: 'standard_cake_d24',
        packagingCostRub: 280,
        customDecorCostRub: 150,
        laborHours: 3,
        laborCostRub: 1350,
        overheadCostRub: 120,
        targetMarginPercent: 45,
        taxRatePercent: 4,
        previousCostPriceRub: 2500,
        calculatedCostPriceRub: 2620,
        recommendedSellingPriceRub: 5150,
        sellingPricePerKgRub: 2575,
        netProfitRub: 2324,
        pocketIncomeRub: 3674,
        photoUri: null,
        flavorDescription: 'Шоколадный бисквит и крем-чиз',
        isArchived: false,
        lastRepricedAt: '2026-11-11T10:00:00.000Z',
        createdAt: '2026-10-15T10:00:00.000Z',
        updatedAt: '2026-11-11T10:00:00.000Z',
        deletedAt: null,
      },
      components: [
        {
          id: 'c1',
          componentType: 'sub_recipe',
          title: 'Крем-чиз на сливках 33%',
          quantityGOrUnits: 800,
          unitLabel: 'г',
          computedCostRub: 480,
          layerOrder: 1,
        },
        {
          id: 'c2',
          componentType: 'ingredient',
          title: 'Шоколад темный 54.5%',
          quantityGOrUnits: 80,
          unitLabel: 'г',
          computedCostRub: 216,
          layerOrder: 2,
        },
      ],
      rawIngredientsCostRub: 696,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DessertDetailScreen />);
    });

    const text = extractAllText(renderer.root).join(' ');
    expect(text).toContain('Шоколадный шифон с малиной');
    expect(text).toContain('Крем-чиз на сливках 33%');
    expect(text).toContain('Шоколад темный 54.5%');
    expect(text).toContain('Пересчет по новым ценам');
    expect(text).toContain('+120');

    const backBtn = renderer.root.findByProps({ title: 'Вернуться назад' });
    await act(async () => {
      backBtn.props.onPress();
    });
    expect(router.back).toHaveBeenCalled();

    const editBtn = renderer.root.findByProps({ testID: 'dessert-edit-in-calculator-btn' });
    await act(async () => {
      editBtn.props.onPress();
    });
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(tabs)/calculator',
      params: { dessertId: 'seed_dessert_velvet_cloud' },
    });
  });

  it('показывает понятный fallback, если рецепт не найден', async () => {
    vi.spyOn(dessertsRepo, 'getDessertDetailsById').mockResolvedValue(null);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DessertDetailScreen />);
    });

    const text = extractAllText(renderer.root).join(' ');
    expect(text).toContain('Десерт не найден');
  });
});

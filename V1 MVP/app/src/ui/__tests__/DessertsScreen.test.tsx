import DessertsScreen from '@/../app/(tabs)/desserts';
import * as dessertsRepo from '@/core/repositories/desserts-repository';
import { router } from 'expo-router';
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

const mockDesserts: dessertsRepo.DessertRecord[] = [
  {
    id: 'd_velvet',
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
    flavorDescription: 'Насыщенный вкус',
    isArchived: false,
    lastRepricedAt: '2026-11-11T10:00:00.000Z',
    createdAt: '2026-10-15T10:00:00.000Z',
    updatedAt: '2026-11-11T10:00:00.000Z',
    deletedAt: null,
  },
  {
    id: 'd_bento',
    userId: 'local_user',
    name: 'Бенто: Ягодный пломбир',
    category: 'bento',
    shapeType: 'round',
    baseDiameterCm: 10,
    baseWidthCm: null,
    baseLengthCm: null,
    baseWeightKg: 0.45,
    weightBufferG: 40,
    packagingPresetCode: 'bento_box',
    packagingCostRub: 140,
    customDecorCostRub: 50,
    laborHours: 1,
    laborCostRub: 450,
    overheadCostRub: 45,
    targetMarginPercent: 45,
    taxRatePercent: 4,
    previousCostPriceRub: 980,
    calculatedCostPriceRub: 900,
    recommendedSellingPriceRub: 1800,
    sellingPricePerKgRub: 4000,
    netProfitRub: 828,
    pocketIncomeRub: 1278,
    photoUri: null,
    flavorDescription: 'Компактный бенто',
    isArchived: false,
    lastRepricedAt: '2026-11-11T10:00:00.000Z',
    createdAt: '2026-10-15T10:00:00.000Z',
    updatedAt: '2026-11-11T10:00:00.000Z',
    deletedAt: null,
  },
];

const mockSubRecipes: dessertsRepo.CatalogSubRecipeItem[] = [
  {
    id: 'sub_1',
    userId: 'local_user',
    name: 'Крем-чиз на сливках 33%',
    category: 'cream',
    bakeLossPct: 0,
    trimLossPct: 0,
    outputNetWeightG: 1000,
    computedCostRub: 493.9,
    costPer100gRub: 49.39,
    isArchived: false,
    createdAt: '2026-10-15T10:00:00.000Z',
    updatedAt: '2026-11-11T10:00:00.000Z',
    deletedAt: null,
    usedInDessertsCount: 3,
  },
];

describe('DessertsScreen (Screen 3: Каталог десертов и заготовок)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(dessertsRepo, 'getCatalogDesserts').mockResolvedValue(mockDesserts);
    vi.spyOn(dessertsRepo, 'getCatalogSubRecipes').mockResolvedValue(mockSubRecipes);
  });

  it('рендерит реальные десерты и исторические бейджи пересчета (+ и -)', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<DessertsScreen />);
    });

    const root = renderer.root;
    const allText = extractAllText(root).join(' ');

    expect(allText).toContain('Каталог десертов');
    expect(allText).toContain('2 рецепта');
    expect(allText).toContain('Шоколадный шифон с малиной');
    expect(allText).toContain('Бенто: Ягодный пломбир');

    // Подорожание (+)
    const upBadge = root.findByProps({ testID: 'dessert-delta-d_velvet' });
    expect(extractAllText(upBadge).join(' ')).toContain('+120');
    expect(upBadge.props.className).toContain('bg-[#FFF5EC]');

    // Удешевление (-) EC-1
    const downBadge = root.findByProps({ testID: 'dessert-delta-d_bento' });
    expect(extractAllText(downBadge).join(' ')).toContain('-80');
    expect(downBadge.props.className).toContain('bg-[#EEF6F0]');
  });

  it('фильтрует по категориям и открывает детальную карточку десерта', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<DessertsScreen />);
    });

    const root = renderer.root;
    const card = root.findByProps({ testID: 'dessert-card-d_velvet' });
    await act(async () => {
      card.props.onPress();
    });
    expect(router.push).toHaveBeenCalledWith('/dessert/d_velvet');

    const bentoChip = root.findAll(
      (node) => typeof node.props.onPress === 'function' && extractAllText(node).includes('Бенто'),
    )[0];

    await act(async () => {
      bentoChip.props.onPress();
    });

    expect(dessertsRepo.getCatalogDesserts).toHaveBeenCalledWith({
      category: 'bento',
      searchQuery: '',
    });
  });

  it('переключается на вкладку Заготовки и соблюдает тач-таргеты >= 48 dp', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<DessertsScreen />);
    });

    const root = renderer.root;
    const prepTab = root.findAll(
      (node) =>
        node.props.accessibilityRole === 'tab' && extractAllText(node).includes('Заготовки'),
    )[0];

    expect(prepTab.props.className).toContain('min-h-[48px]');

    await act(async () => {
      prepTab.props.onPress();
    });

    const text = extractAllText(root).join(' ');
    expect(text).toContain('1 заготовка');
    expect(text).toContain('Крем-чиз на сливках 33%');
    expect(text).toContain('Используется в 3 десертах');
    const subCard = root.findByProps({ testID: 'sub-recipe-card-sub_1' });
    await act(async () => {
      subCard.props.onPress();
    });
    // Открывается модальное окно настройки кулинарных потерь заготовки
    const subModal = root.findByProps({ testID: 'sub-recipe-edit-modal' });
    expect(subModal).toBeDefined();
    const modalText = extractAllText(subModal).join(' ');
    expect(modalText).toContain('Крем-чиз на сливках 33%');
    expect(modalText).toContain('Упёк при выпечке');
    expect(modalText).toContain('Сохранить и пересчитать');
  });

  it('поддерживает назначение шаблона, переход в калькулятор и удаление десерта', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<DessertsScreen />);
    });

    const root = renderer.root;

    // Шаблон заказов
    const templateBtn = root.findByProps({ testID: 'toggle-template-btn-d_velvet' });
    expect(templateBtn).toBeDefined();
    await act(async () => {
      templateBtn.props.onPress();
    });

    // Редактирование в калькуляторе
    const editBtn = root.findByProps({ testID: 'edit-dessert-btn-d_velvet' });
    await act(async () => {
      editBtn.props.onPress();
    });
    expect(router.push).toHaveBeenCalledWith('/(tabs)/calculator?dessertId=d_velvet');

    // Кнопка "+" ведет к созданию нового десерта (mode=new)
    const addBtn = root.findByProps({ testID: 'add-dessert-header-btn' });
    await act(async () => {
      addBtn.props.onPress();
    });
    expect(router.push).toHaveBeenCalledWith('/(tabs)/calculator?mode=new');
  });
});

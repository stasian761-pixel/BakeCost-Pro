import PantryScreen from '@/../app/(tabs)/pantry';
import * as seedCatalog from '@/core/database/seed-catalog';
import * as repo from '@/core/repositories/ingredients-repository';
import * as Haptics from 'expo-haptics';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockIngredients: repo.IngredientRecord[] = [
  {
    id: 'ing_cremette_800',
    userId: 'local_user',
    name: 'Творожный сыр Cremette',
    category: 'dairy',
    packageWeightOrQuantity: 800,
    packagePriceRub: 480,
    costPerUnit: 0.6,
    unitType: 'g',
    pieceWeightG: null,
    isCustom: false,
    isArchived: false,
    createdAt: '2026-10-01T10:00:00.000Z',
    updatedAt: '2026-10-01T10:00:00.000Z',
    deletedAt: null,
  },
  {
    id: 'custom_pistachio',
    userId: 'local_user',
    name: 'Паста фисташковая 100%',
    category: 'purees',
    packageWeightOrQuantity: 200,
    packagePriceRub: 850,
    costPerUnit: 4.25,
    unitType: 'g',
    pieceWeightG: null,
    isCustom: true,
    isArchived: false,
    createdAt: '2026-10-01T10:00:00.000Z',
    updatedAt: '2026-10-01T10:00:00.000Z',
    deletedAt: null,
  },
];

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

describe('PantryScreen (Screen 2: Кладовая)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.spyOn(seedCatalog, 'ensureStarterCatalogSeeded').mockResolvedValue();
    vi.spyOn(repo, 'getPantryIngredients').mockResolvedValue(mockIngredients);
    vi.spyOn(repo, 'getIngredientImpactPreview').mockResolvedValue({
      subRecipesCount: 1,
      dessertsCount: 3,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('рендерит заголовок экрана "Кладовая" и подзаголовок', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<PantryScreen />);
    });

    const root = renderer.root;
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);

    expect(textValues).toContain('Кладовая');
    expect(textValues).toContain('Склад и сырье');
  });

  it('отображает список категорий для фильтрации (Все, Молочка, Шоколад и др.)', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<PantryScreen />);
    });

    const root = renderer.root;
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);

    expect(textValues).toContain('Все');
    expect(textValues).toContain('Молочка');
    expect(textValues).toContain('Шоколад');
    expect(textValues).toContain('Бакалея');
    expect(textValues).toContain('Пюре');
    expect(textValues).toContain('Декор');
    expect(textValues).toContain('Упаковка');

    // Проверка тач-таргетов чипов категорий (>= 48 dp)
    const chips = root.findAll(
      (node) =>
        typeof node.props.className === 'string' && node.props.className.includes('min-h-[48px]'),
    );
    expect(chips.length).toBeGreaterThanOrEqual(7);
  });

  it('рендерит карточки ингредиентов с отображением названия и бейджей', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<PantryScreen />);
    });

    const root = renderer.root;
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);

    expect(textValues).toContain('Творожный сыр Cremette');
    expect(textValues).toContain('Базовый');
    expect(textValues).toContain('Паста фисташковая 100%');
    expect(textValues).toContain('Свой');
  });

  it('показывает предпросмотр влияния при открытии модалки и Toast после каскадного пересчета', async () => {
    const cascadeSpy = vi.spyOn(repo, 'updateIngredientPackagePriceWithCascade').mockResolvedValue({
      ingredient: {
        ...mockIngredients[0],
        packagePriceRub: 600,
        costPerUnit: 0.75,
      },
      summary: {
        ingredientId: 'ing_cremette_800',
        ingredientName: 'Творожный сыр Cremette',
        oldPackagePriceRub: 480,
        newPackagePriceRub: 600,
        oldUnitCost: 0.6,
        newUnitCost: 0.75,
        unitDelta: 0.15,
        updatedSubRecipesCount: 1,
        updatedDessertsCount: 3,
        maxDeltaRub: 90,
        signedMaxDeltaRub: 90,
        executionTimeMs: 4,
      },
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<PantryScreen />);
    });

    const root = renderer.root;
    const firstCard = root.findAll(
      (node) =>
        typeof node.props.onPress === 'function' &&
        extractAllText(node).includes('Творожный сыр Cremette'),
    )[0];

    await act(async () => {
      await firstCard.props.onPress();
    });

    expect(repo.getIngredientImpactPreview).toHaveBeenCalledWith('ing_cremette_800');
    const previewBox = root.findByProps({ testID: 'edit-impact-preview' });
    expect(extractAllText(previewBox).join(' ')).toContain('Затронет: 1 заготовку и 3 торта');

    const priceInput = root.findByProps({ testID: 'edit-price-input' });
    await act(async () => {
      priceInput.props.onChangeText('600');
    });

    const saveButton = root.findByProps({ title: 'Сохранить новую цену' });
    await act(async () => {
      await saveButton.props.onPress();
    });

    expect(cascadeSpy).toHaveBeenCalledWith('ing_cremette_800', 600);
    const toast = root.findByProps({ testID: 'pantry-cascade-toast' });
    expect(toast.props.accessibilityLiveRegion).toBe('polite');
    expect(extractAllText(toast).join(' ')).toContain('Обновлено 3 торта');
    expect(extractAllText(toast).join(' ')).toContain('+90');
  });

  it('EC-1: показывает зеленый (sage) Toast при снижении закупочной цены', async () => {
    vi.spyOn(repo, 'getIngredientImpactPreview').mockResolvedValue({
      subRecipesCount: 0,
      dessertsCount: 0,
    });
    vi.spyOn(repo, 'updateIngredientPackagePriceWithCascade').mockResolvedValue({
      ingredient: {
        ...mockIngredients[0],
        packagePriceRub: 360,
        costPerUnit: 0.45,
      },
      summary: {
        ingredientId: 'ing_cremette_800',
        ingredientName: 'Творожный сыр Cremette',
        oldPackagePriceRub: 480,
        newPackagePriceRub: 360,
        oldUnitCost: 0.6,
        newUnitCost: 0.45,
        unitDelta: -0.15,
        updatedSubRecipesCount: 1,
        updatedDessertsCount: 2,
        maxDeltaRub: 60,
        signedMaxDeltaRub: -60,
        executionTimeMs: 3,
      },
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<PantryScreen />);
    });

    const root = renderer.root;
    const firstCard = root.findAll(
      (node) =>
        typeof node.props.onPress === 'function' &&
        extractAllText(node).includes('Творожный сыр Cremette'),
    )[0];

    await act(async () => {
      await firstCard.props.onPress();
    });

    const previewBox = root.findByProps({ testID: 'edit-impact-preview' });
    expect(extractAllText(previewBox).join(' ')).toContain('Не используется в рецептах');

    const priceInput = root.findByProps({ testID: 'edit-price-input' });
    await act(async () => {
      priceInput.props.onChangeText('360');
    });

    const saveButton = root.findByProps({ title: 'Сохранить новую цену' });
    await act(async () => {
      await saveButton.props.onPress();
    });

    const toast = root.findByProps({ testID: 'pantry-cascade-toast' });
    expect(toast.props.className).toContain('bg-[#EEF6F0]');
    expect(extractAllText(toast).join(' ')).toContain('снижение себест.');
    expect(extractAllText(toast).join(' ')).toContain('-60');
  });

  it('фильтрует ингредиенты по поиску и категории, а кнопка очистки сбрасывает поиск', async () => {
    const getPantrySpy = vi.spyOn(repo, 'getPantryIngredients').mockResolvedValue(mockIngredients);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<PantryScreen />);
    });

    const root = renderer.root;
    const searchInput = root.findByProps({
      placeholder: 'Поиск по названию (напр. маскарпоне)...',
    });

    await act(async () => {
      searchInput.props.onChangeText('сыр');
    });

    expect(getPantrySpy).toHaveBeenLastCalledWith({
      category: 'all',
      searchQuery: 'сыр',
    });

    const clearBtn = root.findByProps({ accessibilityLabel: 'Очистить поиск' });
    await act(async () => {
      clearBtn.props.onPress();
    });

    expect(getPantrySpy).toHaveBeenLastCalledWith({
      category: 'all',
      searchQuery: '',
    });

    const dairyChip = root.findAll(
      (node) => (node.type as unknown) === 'Pressable' && extractAllText(node).includes('Молочка'),
    )[0];
    await act(async () => {
      dairyChip.props.onPress();
    });

    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
    expect(getPantrySpy).toHaveBeenLastCalledWith({
      category: 'dairy',
      searchQuery: '',
    });
  });

  it('валидирует форму нового ингредиента и успешно сохраняет кастомное сырье', async () => {
    const createSpy = vi.spyOn(repo, 'createCustomIngredient').mockResolvedValue({
      id: 'custom_new',
      userId: 'local_user',
      name: 'Сироп топинамбура',
      category: 'dairy',
      packageWeightOrQuantity: 330,
      packagePriceRub: 290,
      costPerUnit: 0.8788,
      unitType: 'ml',
      pieceWeightG: null,
      isCustom: true,
      isArchived: false,
      createdAt: '2026-10-01T10:00:00.000Z',
      updatedAt: '2026-10-01T10:00:00.000Z',
      deletedAt: null,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<PantryScreen />);
    });

    const root = renderer.root;
    const addOpenBtn = root.findByProps({ accessibilityLabel: 'Добавить свое сырье' });
    await act(async () => {
      addOpenBtn.props.onPress();
    });

    const submitBtn = root.findByProps({ accessibilityLabel: 'Создать ингредиент' });
    await act(async () => {
      submitBtn.props.onPress();
    });
    expect(extractAllText(root).join(' ')).toContain('Укажите название ингредиента');

    const nameInput = root.findByProps({ placeholder: 'Например: Сыр Рикотта 250г' });
    const weightInput = root.findByProps({ placeholder: 'Например: 500' });
    const priceInput = root.findByProps({ placeholder: 'Например: 350.00' });

    await act(async () => {
      nameInput.props.onChangeText('Сироп топинамбура');
      weightInput.props.onChangeText('0');
    });
    await act(async () => {
      submitBtn.props.onPress();
    });
    expect(extractAllText(root).join(' ')).toContain(
      'Вес или количество в пачке должно быть больше 0',
    );

    const mlBtn = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        extractAllText(node).length === 1 &&
        extractAllText(node)[0] === 'мл',
    );
    await act(async () => {
      weightInput.props.onChangeText('330');
      priceInput.props.onChangeText('290');
      mlBtn.props.onPress();
    });

    await act(async () => {
      await submitBtn.props.onPress();
    });

    expect(createSpy).toHaveBeenCalledWith({
      name: 'Сироп топинамбура',
      category: 'dairy',
      packageWeightOrQuantity: 330,
      packagePriceRub: 290,
      unitType: 'ml',
    });
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Success,
    );
  });

  it('вызывает Error-виброотклик при ошибке обновления цены ингредиента', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(repo, 'updateIngredientPackagePriceWithCascade').mockRejectedValue(
      new Error('DB write error'),
    );

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<PantryScreen />);
    });

    const root = renderer.root;
    const firstCard = root.findAll(
      (node) =>
        typeof node.props.onPress === 'function' &&
        extractAllText(node).includes('Творожный сыр Cremette'),
    )[0];

    await act(async () => {
      await firstCard.props.onPress();
    });

    const saveBtn = root.findByProps({ accessibilityLabel: 'Сохранить новую цену' });
    await act(async () => {
      await saveBtn.props.onPress();
    });

    expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Error);
  });

  it('отображает бейджи участия сырья в заготовках, десертах или свободного сырья', async () => {
    const mockWithUsage: repo.PantryIngredientItem[] = [
      {
        ...mockIngredients[0],
        id: 'ing_used_sub',
        name: 'Сливки 33%',
        usedInSubRecipesCount: 2,
        usedInDessertsCount: 0,
      },
      {
        ...mockIngredients[1],
        id: 'ing_used_dessert',
        name: 'Клубника свежая',
        usedInSubRecipesCount: 0,
        usedInDessertsCount: 3,
      },
      {
        ...mockIngredients[1],
        id: 'ing_free',
        name: 'Ванильный экстракт',
        usedInSubRecipesCount: 0,
        usedInDessertsCount: 0,
      },
    ];

    vi.spyOn(repo, 'getPantryIngredients').mockResolvedValue(mockWithUsage);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<PantryScreen />);
    });

    const root = renderer.root;

    // Сливки: используется в 2 заготовках
    const subBadge = root.findByProps({ testID: 'ingredient-usage-badge-ing_used_sub' });
    expect(extractAllText(subBadge).join(' ')).toBe('В 2 заготовках');

    // Клубника: используется в 3 десертах
    const dessertBadge = root.findByProps({ testID: 'ingredient-usage-badge-ing_used_dessert' });
    expect(extractAllText(dessertBadge).join(' ')).toBe('В 3 десертах');

    // Ванильный экстракт: свободное сырье
    const freeBadge = root.findByProps({ testID: 'ingredient-usage-badge-ing_free' });
    expect(extractAllText(freeBadge).join(' ')).toBe('Свободное сырье');
  });
});

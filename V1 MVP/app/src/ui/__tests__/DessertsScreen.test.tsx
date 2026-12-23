import DessertsScreen from '@/../app/(tabs)/desserts';
import * as dessertsRepo from '@/core/repositories/desserts-repository';
import * as ingredientsRepo from '@/core/repositories/ingredients-repository';
import { DEFAULT_TEMPLATE_IDS, useOrderTemplatesStore } from '@/core/store/order-templates-store';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Modal } from 'react-native';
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
    vi.mocked(useLocalSearchParams).mockReturnValue({});
    useOrderTemplatesStore.setState({
      templateIds: [...DEFAULT_TEMPLATE_IDS],
      isHydrated: true,
    });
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
    // Открывается модальное окно настройки кулинарных потерь и параметров заготовки (крем/начинка)
    const subModal = root.findByProps({ testID: 'sub-recipe-edit-modal' });
    expect(subModal).toBeDefined();
    const modalText = extractAllText(subModal).join(' ');
    expect(modalText).toContain('Крем-чиз на сливках 33%');
    expect(modalText).toContain('Испарение влаги (уварка / нагрев)');
    expect(modalText).toContain('Усадка и остатки на посуде');
    expect(modalText).toContain('Сохранить и пересчитать');

    // Переключение типа на Бисквит меняет подписи слайдеров на выпечку/срезку
    await act(async () => {
      root.findByProps({ testID: 'sub-category-chip-sponge' }).props.onPress();
    });
    const spongeModalText = extractAllText(
      root.findByProps({ testID: 'sub-recipe-edit-modal' }),
    ).join(' ');
    expect(spongeModalText).toContain('Упёк при выпечке');
    expect(spongeModalText).toContain('Технологическая срезка / выравнивание');
  });

  it('поддерживает назначение шаблона, переход в калькулятор и удаление десерта', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<DessertsScreen />);
    });

    const root = renderer.root;

    // Шаблон заказов: реактивное переключение и отсутствие дублирующей звезды
    const templateBtn = root.findByProps({ testID: 'toggle-template-btn-d_velvet' });
    expect(templateBtn).toBeDefined();
    expect(templateBtn.props.className).toContain('min-h-[48px]');
    expect(extractAllText(templateBtn).join(' ')).toBe('В шаблоны');

    await act(async () => {
      templateBtn.props.onPress();
    });

    expect(Haptics.impactAsync).toHaveBeenCalled();
    expect(useOrderTemplatesStore.getState().isTemplate('d_velvet')).toBe(true);
    const activeTemplateBtn = root.findByProps({ testID: 'toggle-template-btn-d_velvet' });
    const activeText = extractAllText(activeTemplateBtn).join(' ');
    expect(activeText).toBe('В шаблонах');
    expect(activeText).not.toContain('★');
    expect(activeTemplateBtn.findByProps({ name: 'Star' })).toBeDefined();

    // Повторное нажатие удаляет десерт из шаблонов и возвращает текст «В шаблоны»
    await act(async () => {
      activeTemplateBtn.props.onPress();
    });
    expect(useOrderTemplatesStore.getState().isTemplate('d_velvet')).toBe(false);
    expect(
      extractAllText(root.findByProps({ testID: 'toggle-template-btn-d_velvet' })).join(' '),
    ).toBe('В шаблоны');

    // Редактирование в калькуляторе и кнопка удаления (>= 48dp)
    const editBtn = root.findByProps({ testID: 'edit-dessert-btn-d_velvet' });
    expect(editBtn.props.className).toContain('min-h-[48px]');
    const deleteBtn = root.findByProps({ testID: 'delete-dessert-btn-d_velvet' });
    expect(deleteBtn.props.className).toContain('min-h-[48px]');
    expect(deleteBtn.props.className).toContain('min-w-[48px]');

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

  it('во вкладке Заготовки нажатие на + открывает карточку создания новой заготовки вместо нового десерта', async () => {
    const createSpy = vi.spyOn(dessertsRepo, 'createSubRecipe').mockResolvedValue({
      id: 'sub_created_1',
      userId: 'local_user',
      name: 'Фисташковый ганаш',
      category: 'sponge',
      bakeLossPct: 10,
      trimLossPct: 12,
      outputNetWeightG: 792,
      computedCostRub: 500,
      costPer100gRub: 63.13,
      isArchived: false,
      createdAt: '2026-11-25T12:00:00.000Z',
      updatedAt: '2026-11-25T12:00:00.000Z',
      deletedAt: null,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DessertsScreen />);
    });

    const root = renderer.root;
    const prepTab = root.findAll(
      (node) =>
        node.props.accessibilityRole === 'tab' && extractAllText(node).includes('Заготовки'),
    )[0];

    await act(async () => {
      prepTab.props.onPress();
    });

    // На вкладке Заготовки кнопка + имеет label "Добавить заготовку" и не навигирует в калькулятор десерта
    const addSubBtn = root.findByProps({ testID: 'add-sub-recipe-header-btn' });
    expect(addSubBtn.props.accessibilityLabel).toBe('Добавить заготовку');
    expect(addSubBtn.props.className).toContain('min-h-[48px]');

    await act(async () => {
      addSubBtn.props.onPress();
    });

    expect(router.push).not.toHaveBeenCalled();

    const modal = root.findByProps({ testID: 'sub-recipe-edit-modal' });
    const modalText = extractAllText(modal).join(' ');
    expect(modalText).toContain('Новая заготовка');
    expect(modalText).toContain('Карточка полуфабриката');

    // Попытка сохранить пустую форму показывает ошибку валидации
    const saveBtn = root.findByProps({ testID: 'save-sub-recipe-btn' });
    expect(saveBtn.props.className).toContain('min-h-[56px]');
    await act(async () => {
      saveBtn.props.onPress();
    });
    expect(extractAllText(root.findByProps({ testID: 'sub-form-error' })).join(' ')).toContain(
      'Укажите название заготовки',
    );

    // Заполняем данные, выбираем категорию "Бисквит" (авто-пресет 10% / 12%) и сохраняем
    const nameInput = root.findByProps({ testID: 'new-sub-name-input' });
    const weightInput = root.findByProps({ testID: 'new-sub-weight-input' });
    const costInput = root.findByProps({ testID: 'new-sub-cost-input' });
    const spongeChip = root.findByProps({ testID: 'sub-category-chip-sponge' });

    await act(async () => {
      nameInput.props.onChangeText('Фисташковый ганаш');
      weightInput.props.onChangeText('1000');
      costInput.props.onChangeText('500');
      spongeChip.props.onPress();
    });

    await act(async () => {
      root.findByProps({ testID: 'save-sub-recipe-btn' }).props.onPress();
    });

    expect(createSpy).toHaveBeenCalledWith({
      name: 'Фисташковый ганаш',
      category: 'sponge',
      rawBatchWeightGrams: 1000,
      rawBatchCostRub: 500,
      bakeLossPct: 10,
      trimLossPct: 12,
    });
    expect(Haptics.notificationAsync).toHaveBeenCalled();
  });

  it('позволяет редактировать и сохранять все параметры крема/начинки (вес, стоимость, испарение влаги 9% и остатки 14%)', async () => {
    const updateSpy = vi.spyOn(dessertsRepo, 'updateSubRecipeLossesAndCascade').mockResolvedValue({
      subRecipe: {
        ...mockSubRecipes[0],
        name: 'Крем-чиз заварной',
        bakeLossPct: 9,
        trimLossPct: 14,
        outputNetWeightG: 783,
        computedCostRub: 550,
        costPer100gRub: 70.24,
      },
      updatedDessertsCount: 3,
    });

    vi.mocked(useLocalSearchParams).mockReturnValue({
      segment: 'prep',
      editSubRecipeId: 'sub_1',
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DessertsScreen />);
    });

    const root = renderer.root;
    const modal = root.findByProps({ testID: 'sub-recipe-edit-modal' });
    expect(modal).toBeDefined();

    // Поля названия, веса замеса и стоимости сырья доступны при редактировании
    const nameInput = root.findByProps({ testID: 'new-sub-name-input' });
    const weightInput = root.findByProps({ testID: 'new-sub-weight-input' });
    const costInput = root.findByProps({ testID: 'new-sub-cost-input' });
    const moistureSlider = root.findByProps({ testID: 'sub-moisture-loss-slider' });
    const trimSlider = root.findByProps({ testID: 'sub-trim-loss-slider' });

    await act(async () => {
      nameInput.props.onChangeText('Крем-чиз заварной');
      weightInput.props.onChangeText('1000');
      costInput.props.onChangeText('550');
      moistureSlider.props.onSlidingComplete(9);
      trimSlider.props.onSlidingComplete(14);
    });

    await act(async () => {
      root.findByProps({ testID: 'save-sub-recipe-btn' }).props.onPress();
    });

    expect(updateSpy).toHaveBeenCalledWith({
      subRecipeId: 'sub_1',
      name: 'Крем-чиз заварной',
      category: 'cream',
      rawBatchWeightGrams: 1000,
      rawBatchCostRub: 550,
      bakeLossPct: 9,
      trimLossPct: 14,
    });
    expect(Haptics.notificationAsync).toHaveBeenCalled();
  });

  it('возвращает кондитера обратно в калькулятор десерта после закрытия или сохранения слоя (returnDessertId)', async () => {
    vi.useFakeTimers();
    vi.spyOn(dessertsRepo, 'updateSubRecipeLossesAndCascade').mockResolvedValue({
      subRecipe: {
        ...mockSubRecipes[0],
        bakeLossPct: 5,
        trimLossPct: 10,
      },
      updatedDessertsCount: 1,
    });

    vi.mocked(useLocalSearchParams).mockReturnValue({
      segment: 'prep',
      editSubRecipeId: 'sub_1',
      returnDessertId: 'd_bento',
      returnTab: 'calculator',
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DessertsScreen />);
    });

    const root = renderer.root;
    const saveBtn = root.findByProps({ testID: 'save-sub-recipe-btn' });

    await act(async () => {
      saveBtn.props.onPress();
    });

    // Продвигаем таймер закрытия тоста
    await act(async () => {
      vi.advanceTimersByTime(1300);
    });

    expect(router.replace).toHaveBeenCalledWith({
      pathname: '/(tabs)/calculator',
      params: { dessertId: 'd_bento' },
    });

    vi.useRealTimers();
  });

  it('повторно открывает модалку редактирования слоя при повторном клике на «Слой» с новым openToken', async () => {
    vi.mocked(useLocalSearchParams).mockReturnValue({
      segment: 'prep',
      editSubRecipeId: 'sub_1',
      openToken: '10001',
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DessertsScreen />);
    });

    const root = renderer.root;
    const modal = root.findByType(Modal);
    expect(modal.props.visible).toBe(true);

    // Закрываем модалку через кнопку отмены
    const cancelBtn = root.findByProps({ accessibilityLabel: 'Отмена' });
    await act(async () => {
      cancelBtn.props.onPress();
    });

    // Модалка закрыта
    expect(modal.props.visible).toBe(false);

    // Кондитер снова жмет «Слой» на том же слое в калькуляторе (новый openToken)
    vi.mocked(useLocalSearchParams).mockReturnValue({
      segment: 'prep',
      editSubRecipeId: 'sub_1',
      openToken: '10002',
    });

    await act(async () => {
      renderer.update(<DessertsScreen />);
    });

    // Модалка снова открылась!
    expect(modal.props.visible).toBe(true);
  });

  it('поддерживает конструктор ингредиентов из кладовой: добавление, изменение веса, удаление и сохранение в заготовку', async () => {
    const mockSubWithItems: dessertsRepo.CatalogSubRecipeItem[] = [
      {
        id: 'sub_items_1',
        userId: 'local_user',
        name: 'Крем Маскарпоне',
        category: 'cream',
        bakeLossPct: 0,
        trimLossPct: 0,
        outputNetWeightG: 250,
        computedCostRub: 260,
        costPer100gRub: 104,
        isArchived: false,
        createdAt: '2026-10-15T10:00:00.000Z',
        updatedAt: '2026-11-11T10:00:00.000Z',
        deletedAt: null,
        usedInDessertsCount: 2,
        items: [
          {
            id: 'sri_1',
            subRecipeId: 'sub_items_1',
            ingredientId: 'ing_mascarpone',
            name: 'Сыр Маскарпоне',
            unitType: 'g',
            costPerUnit: 1.04,
            grossWeightG: 250,
            computedCostRub: 260,
            itemOrder: 0,
          },
        ],
      },
    ];

    const mockPantryItems: ingredientsRepo.IngredientRecord[] = [
      {
        id: 'ing_mascarpone',
        userId: 'local_user',
        name: 'Сыр Маскарпоне',
        category: 'dairy',
        costPerUnit: 1.04,
        packagePriceRub: 260,
        packageWeightOrQuantity: 250,
        pieceWeightG: null,
        unitType: 'g',
        isCustom: false,
        isArchived: false,
        createdAt: '2026-10-15T10:00:00.000Z',
        updatedAt: '2026-11-11T10:00:00.000Z',
        deletedAt: null,
      },
      {
        id: 'ing_cream',
        userId: 'local_user',
        name: 'Сливки 33%',
        category: 'dairy',
        costPerUnit: 0.43,
        packagePriceRub: 430,
        packageWeightOrQuantity: 1000,
        pieceWeightG: null,
        unitType: 'ml',
        isCustom: false,
        isArchived: false,
        createdAt: '2026-10-15T10:00:00.000Z',
        updatedAt: '2026-11-11T10:00:00.000Z',
        deletedAt: null,
      },
    ];

    vi.spyOn(dessertsRepo, 'getCatalogSubRecipes').mockResolvedValue(mockSubWithItems);
    vi.spyOn(ingredientsRepo, 'getPantryIngredients').mockResolvedValue(mockPantryItems);
    const updateSpy = vi.spyOn(dessertsRepo, 'updateSubRecipeLossesAndCascade').mockResolvedValue({
      subRecipe: {
        ...mockSubWithItems[0],
        outputNetWeightG: 450,
      },
      updatedDessertsCount: 2,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DessertsScreen />);
    });

    const root = renderer.root;
    const prepTab = root.findAll(
      (node) =>
        node.props.accessibilityRole === 'tab' && extractAllText(node).includes('Заготовки'),
    )[0];
    await act(async () => {
      prepTab.props.onPress();
    });

    // Карточка заготовки отображает превью ингредиентов
    const preview = root.findByProps({ testID: 'sub-recipe-items-preview-sub_items_1' });
    expect(preview).toBeDefined();
    expect(extractAllText(preview).join(' ')).toContain('Сыр Маскарпоне');

    // Открываем модальное окно заготовки
    const subCard = root.findByProps({ testID: 'sub-recipe-card-sub_items_1' });
    await act(async () => {
      subCard.props.onPress();
    });

    const modal = root.findByProps({ testID: 'sub-recipe-edit-modal' });
    expect(modal).toBeDefined();
    expect(extractAllText(modal).join(' ')).toContain('Состав сырья');

    // Открываем пикер кладовой
    const openPantryBtn = root.findByProps({ testID: 'open-pantry-picker-btn' });
    await act(async () => {
      openPantryBtn.props.onPress();
    });

    // Выбираем «Сливки 33%» из кладовой
    const addCreamBtn = root.findByProps({ testID: 'pantry-picker-item-ing_cream' });
    await act(async () => {
      addCreamBtn.props.onPress();
    });

    // Теперь в списке два ингредиента
    expect(extractAllText(modal).join(' ')).toContain('Сливки 33%');

    // Увеличиваем граммовку сливок (+50 г)
    const incBtn = root.findByProps({ testID: 'inc-modal-ing-ing_cream' });
    await act(async () => {
      incBtn.props.onPress();
    });

    // Удаляем Сыр Маскарпоне
    const removeBtn = root.findByProps({ testID: 'remove-modal-ing-ing_mascarpone' });
    await act(async () => {
      removeBtn.props.onPress();
    });

    // Сохраняем заготовку
    const saveBtn = root.findByProps({ testID: 'save-sub-recipe-btn' });
    await act(async () => {
      saveBtn.props.onPress();
    });

    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        subRecipeId: 'sub_items_1',
        items: [
          {
            ingredientId: 'ing_cream',
            grossWeightG: 250, // 200 default for ml + 50
          },
        ],
      }),
    );
  });

  it('открывает форму создания заготовки с автоподстановкой prefillName при голосовом переходе', async () => {
    vi.spyOn(dessertsRepo, 'getCatalogDesserts').mockResolvedValue(mockDesserts);
    vi.spyOn(dessertsRepo, 'getCatalogSubRecipes').mockResolvedValue([]);
    vi.mocked(useLocalSearchParams).mockReturnValue({
      segment: 'prep',
      openCreateSubRecipe: 'true',
      voiceCategory: 'cream',
      prefillName: 'Крем чиз на сливках',
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DessertsScreen />);
    });

    const modal = renderer.root.findByProps({ testID: 'sub-recipe-edit-modal' });
    expect(modal).toBeDefined();
    const nameInput = renderer.root.findByProps({ testID: 'new-sub-name-input' });
    expect(nameInput.props.value).toBe('Крем чиз на сливках');
    expect(router.setParams).toHaveBeenCalledWith(
      expect.objectContaining({
        openCreateSubRecipe: undefined,
        prefillName: undefined,
      }),
    );
  });
});

import CalculatorScreen from '@/../app/(tabs)/calculator';
import * as dessertsRepo from '@/core/repositories/desserts-repository';
import { useBakerySettingsStore } from '@/core/store/settings-store';
import { NBSP } from '@/utils/currency';
import { useLocalSearchParams, useRouter } from 'expo-router';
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

describe('CalculatorScreen (Экран калькулятора десерта, Этап 3)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useLocalSearchParams).mockReturnValue({});
    useBakerySettingsStore.setState({
      settings: {
        id: 'default',
        userId: 'local_user',
        bakeryName: 'Моя Кондитерская',
        chefName: 'Анна Воронцова',
        laborHourlyRateRub: 450.0,
        defaultTaxRatePercent: 4.0,
        defaultPackagingCostRub: 280.0,
        defaultMarginPercent: 50.0,
        kitchenOverheadPercent: 5.0,
        sbpPhone: null,
        sbpBankName: null,
        sbpRecipientName: null,
        bankAccount: null,
        bankBic: null,
        sbpPaymentUrl: null,
        currency: 'RUB',
        enableKeepAwake: true,
        createdAt: '2026-11-26T10:00:00.000Z',
        updatedAt: '2026-11-26T10:00:00.000Z',
      },
    });
  });
  it('рендерит заголовок и карточку десерта', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);

    expect(textValues).toContain('Калькулятор десерта');
    expect(textValues).toContain('Расчет себестоимости');
  });

  it('использует неразрывный пробел в метке маржи "(маржа 50%):" и гарантирует защиту от разрыва', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;
    const marginLabelNode = root.find(
      (node) =>
        (node.type as unknown as string) === 'Text' &&
        Array.isArray(node.props.children) &&
        node.props.children.join('').includes('Цена продажи'),
    );

    expect(marginLabelNode).toBeDefined();
    const joinedText = (marginLabelNode.props.children as string[]).join('');
    expect(joinedText).toBe(`Цена продажи (маржа${NBSP}50%):`);
    // Проверяем, что внутри скобок нет обычного пробела
    expect(joinedText).not.toContain('(маржа 50%):');
  });

  it('форматирует все цены с неразрывными пробелами и без отрыва символа ₽ по формуле VF-006', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);

    // Проверяем наличие сумм с NBSP
    expect(textValues).toContain(`780.50${NBSP}₽`);
    expect(textValues).toContain(`280.00${NBSP}₽`);
    expect(textValues).toContain(`1${NBSP}575.00${NBSP}₽`);
    expect(textValues).toContain(`2${NBSP}635.50${NBSP}₽`);
    expect(textValues).toContain(`5${NBSP}750.00${NBSP}₽`);

    // Ни одна сумма не должна содержать оторванный ₽ с обычным пробелом
    for (const text of textValues) {
      if (text.includes('₽')) {
        expect(text).not.toContain(' ₽');
        expect(text).toContain(`${NBSP}₽`);
      }
    }
  });

  it('контейнеры сумм защищены от сжатия через flexShrink: 0', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;
    const priceTextNode = root.find(
      (node) =>
        (node.type as unknown as string) === 'Text' &&
        node.props.children === `5${NBSP}750.00${NBSP}₽`,
    );

    expect(priceTextNode).toBeDefined();
    // Ищем ближайший View-контейнер с flexShrink
    let current = priceTextNode.parent;
    while (current && (!current.props.style || current.props.style.flexShrink === undefined)) {
      current = current.parent;
    }
    expect(current).toBeDefined();
    expect(current?.props.style).toEqual(expect.objectContaining({ flexShrink: 0 }));
  });

  it('отображает кулинарные потери (VF-004), пресеты упаковки (VF-005) и чистую прибыль в Sticky Footer (VF-006)', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);

    // VF-004: Кулинарные потери
    expect(textValues).toContain('Кулинарные потери выпечки');
    expect(textValues).toContain('Упёк в печи (влагопотери)');
    expect(textValues).toContain('Срезка купола и боков бисквита');

    // VF-005: Пресеты упаковки
    expect(textValues).toContain('Упаковка и тара');

    // VF-006: Чистый доход «В карман» в Sticky Footer
    expect(textValues).toContain('В карман (чистая прибыль):');
    expect(textValues).toContain(`4${NBSP}459.50${NBSP}₽`);
  });

  it('содержит кнопки "Назад" и "Сохранить", по нажатию на "Сохранить" отображается подтверждение', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;

    // Проверяем наличие кнопки Назад
    const backBtn = root.find(
      (node) =>
        (node.type as unknown as string) === 'Pressable' &&
        node.props.accessibilityLabel === 'Назад',
    );
    expect(backBtn).toBeDefined();

    // Проверяем наличие кнопок Сохранить
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);
    expect(textValues).toContain('Сохранить');

    // Нажимаем Сохранить
    const saveHeaderBtn = root.find(
      (node) =>
        (node.type as unknown as string) === 'Pressable' &&
        node.props.accessibilityLabel === 'Сохранить расчет',
    );
    expect(saveHeaderBtn).toBeDefined();

    await act(async () => {
      saveHeaderBtn.props.onPress();
    });

    const updatedTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const updatedTexts = updatedTextNodes.map((n) => n.props.children as string);
    expect(updatedTexts).toContain('Расчет десерта успешно сохранен!');
  });

  it('загружает реальный десерт по параметру dessertId и сохраняет его через saveDessertCalculation', async () => {
    vi.mocked(useLocalSearchParams).mockReturnValue({ dessertId: 'seed_dessert_velvet_cloud' });

    const mockDessert = {
      id: 'seed_dessert_velvet_cloud',
      userId: 'local_user',
      name: 'Шоколадный шифон с малиной',
      category: 'cake' as const,
      shapeType: 'round' as const,
      baseDiameterCm: 18,
      baseWidthCm: null,
      baseLengthCm: null,
      baseWeightKg: 2.0,
      weightBufferG: 150,
      packagingPresetCode: 'standard_cake_d24',
      packagingCostRub: 280,
      customDecorCostRub: 150,
      laborHours: 3.0,
      laborCostRub: 1350,
      overheadCostRub: 120,
      targetMarginPercent: 45,
      taxRatePercent: 4,
      previousCostPriceRub: null,
      calculatedCostPriceRub: 2450,
      recommendedSellingPriceRub: 4800,
      sellingPricePerKgRub: 2400,
      netProfitRub: 2158,
      pocketIncomeRub: 3508,
      photoUri: null,
      flavorDescription: 'Шоколадный бисквит и крем-чиз',
      isArchived: false,
      lastRepricedAt: null,
      createdAt: '2026-10-15T10:00:00.000Z',
      updatedAt: '2026-10-15T10:00:00.000Z',
      deletedAt: null,
    };

    vi.spyOn(dessertsRepo, 'getDessertDetailsById').mockResolvedValue({
      dessert: mockDessert,
      components: [
        {
          id: 'c_sponge',
          componentType: 'sub_recipe',
          subRecipeId: 'seed_sub_sponge_choc',
          ingredientId: null,
          title: 'Шоколадный шифоновый бисквит',
          quantityGOrUnits: 700,
          unitLabel: 'г',
          computedCostRub: 550,
          layerOrder: 1,
        },
      ],
      rawIngredientsCostRub: 550,
      primarySubRecipe: {
        id: 'seed_sub_sponge_choc',
        userId: 'local_user',
        name: 'Шоколадный шифоновый бисквит',
        category: 'sponge',
        bakeLossPct: 10,
        trimLossPct: 12,
        outputNetWeightG: 800,
        computedCostRub: 350,
        costPer100gRub: 43.75,
        isArchived: false,
        createdAt: '2026-10-15T10:00:00.000Z',
        updatedAt: '2026-10-15T10:00:00.000Z',
        deletedAt: null,
      },
    });

    const saveSpy = vi.spyOn(dessertsRepo, 'saveDessertCalculation').mockResolvedValue(mockDessert);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;
    const allTexts = root
      .findAll((node) => typeof node.props.children === 'string')
      .map((n) => n.props.children as string);

    expect(allTexts).toContain('Шоколадный шифон с малиной');
    expect(allTexts).toContain(`550.00${NBSP}₽`);

    const stickySaveBtn = root.find((node) => node.props.testID === 'sticky-footer-save-btn');
    await act(async () => {
      stickySaveBtn.props.onPress();
    });

    expect(saveSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        dessertId: 'seed_dessert_velvet_cloud',
        name: 'Шоколадный шифон с малиной',
        targetMarginPercent: 45,
        bakingLosses: expect.objectContaining({
          bakeLossPct: 10,
          trimLossPct: 12,
        }),
        subRecipeLossUpdate: null,
      }),
    );

    const afterSaveTexts = root
      .findAll((node) => typeof node.props.children === 'string')
      .map((n) => n.props.children as string);
    expect(afterSaveTexts).toContain('Сохранено ✓');
    expect(afterSaveTexts).toContain('Расчет десерта успешно сохранен!');
    expect(root.find((node) => node.props.testID === 'calculator-save-toast')).toBeDefined();
  });

  it('отображает сообщение об ошибке, если saveDessertCalculation завершился сбоем', async () => {
    vi.mocked(useLocalSearchParams).mockReturnValue({ dessertId: 'seed_dessert_velvet_cloud' });

    const mockDessert = {
      id: 'seed_dessert_velvet_cloud',
      userId: 'local_user',
      name: 'Шоколадный шифон с малиной',
      category: 'cake' as const,
      shapeType: 'round' as const,
      baseDiameterCm: 18,
      baseWidthCm: null,
      baseLengthCm: null,
      baseWeightKg: 2.0,
      weightBufferG: 150,
      packagingPresetCode: 'standard_cake_d24',
      packagingCostRub: 280,
      customDecorCostRub: 150,
      laborHours: 3.0,
      laborCostRub: 1350,
      overheadCostRub: 120,
      targetMarginPercent: 45,
      taxRatePercent: 4,
      previousCostPriceRub: null,
      calculatedCostPriceRub: 2450,
      recommendedSellingPriceRub: 4800,
      sellingPricePerKgRub: 2400,
      netProfitRub: 2158,
      pocketIncomeRub: 3508,
      photoUri: null,
      flavorDescription: 'Шоколадный бисквит и крем-чиз',
      isArchived: false,
      lastRepricedAt: null,
      createdAt: '2026-10-15T10:00:00.000Z',
      updatedAt: '2026-10-15T10:00:00.000Z',
      deletedAt: null,
    };

    vi.spyOn(dessertsRepo, 'getDessertDetailsById').mockResolvedValue({
      dessert: mockDessert,
      components: [],
      rawIngredientsCostRub: 550,
      primarySubRecipe: null,
    });
    vi.spyOn(dessertsRepo, 'saveDessertCalculation').mockRejectedValue(new Error('Ошибка БД'));

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const stickySaveBtn = renderer.root.find(
      (node) => node.props.testID === 'sticky-footer-save-btn',
    );
    await act(async () => {
      stickySaveBtn.props.onPress();
    });

    const texts = renderer.root
      .findAll((node) => typeof node.props.children === 'string')
      .map((n) => n.props.children as string);
    expect(texts).toContain('Не удалось сохранить расчёт: Ошибка БД');
  });

  it('отображает чипы весового допуска (VF-007) и передает выбранный буфер в saveDessertCalculation', async () => {
    vi.mocked(useLocalSearchParams).mockReturnValue({ dessertId: 'saved-des-id' });

    const mockDessert = {
      id: 'saved-des-id',
      userId: 'local_user',
      name: 'Торт Сникерс (2.0 кг, d=18 см)',
      category: 'cake' as const,
      shapeType: 'round' as const,
      baseDiameterCm: 18,
      baseWidthCm: null,
      baseLengthCm: null,
      baseWeightKg: 2.0,
      weightBufferG: 150,
      packagingPresetCode: 'standard_cake_d24',
      packagingCostRub: 280,
      customDecorCostRub: 0,
      laborHours: 3.5,
      laborCostRub: 1400,
      overheadCostRub: 150,
      targetMarginPercent: 50,
      taxRatePercent: 4,
      previousCostPriceRub: null,
      calculatedCostPriceRub: 2610.5,
      recommendedSellingPriceRub: 5250,
      sellingPricePerKgRub: 2625,
      netProfitRub: 2429.5,
      pocketIncomeRub: 3829.5,
      photoUri: null,
      flavorDescription: null,
      isArchived: false,
      lastRepricedAt: null,
      createdAt: '2026-11-19T10:00:00.000Z',
      updatedAt: '2026-11-19T10:00:00.000Z',
      deletedAt: null,
    };

    vi.spyOn(dessertsRepo, 'getDessertDetailsById').mockResolvedValue({
      dessert: mockDessert,
      components: [],
      rawIngredientsCostRub: 780.5,
      primarySubRecipe: null,
    });

    const saveSpy = vi.spyOn(dessertsRepo, 'saveDessertCalculation').mockResolvedValue(mockDessert);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const chip10 = renderer.root.find((node) => node.props.testID === 'weight-buffer-chip-10');
    const chip50 = renderer.root.find((node) => node.props.testID === 'weight-buffer-chip-50');
    const chip100 = renderer.root.find((node) => node.props.testID === 'weight-buffer-chip-100');
    const chip150 = renderer.root.find((node) => node.props.testID === 'weight-buffer-chip-150');
    const chip200 = renderer.root.find((node) => node.props.testID === 'weight-buffer-chip-200');

    expect(chip10).toBeDefined();
    expect(chip50).toBeDefined();
    expect(chip100).toBeDefined();
    expect(chip150).toBeDefined();
    expect(chip200).toBeDefined();
    expect(chip10.props.className).toContain('min-h-[48px]');
    expect(chip200.props.className).toContain('min-h-[48px]');

    // Переключаем на допуск 200 г (Ярусный)
    await act(async () => {
      chip200.props.onPress();
    });

    // Нажимаем "Смета клиенту" и проверяем сквозную передачу буфера 200 г
    const quoteBtn = renderer.root.find((node) => node.props.testID === 'sticky-footer-quote-btn');
    await act(async () => {
      quoteBtn.props.onPress();
    });
    expect(useRouter().push).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: '/quote/[orderId]',
        params: expect.objectContaining({
          orderId: 'dessert-saved-des-id',
          weightBufferG: '200',
        }),
      }),
    );

    // Нажимаем сохранить
    const saveBtn = renderer.root.find((node) => node.props.testID === 'sticky-footer-save-btn');
    await act(async () => {
      saveBtn.props.onPress();
    });

    expect(saveSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        weightBufferG: 200,
      }),
    );

    // Переключаем на допуск 10 г (Пирожные/капкейки) и проверяем сохранение 10 г
    await act(async () => {
      renderer.root.find((node) => node.props.testID === 'weight-buffer-chip-10').props.onPress();
    });
    await act(async () => {
      saveBtn.props.onPress();
    });
    expect(saveSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        weightBufferG: 10,
      }),
    );
  });

  it('открывает Pan Scaler с текущим диаметром формы и применяет смасштабированные параметры (VF-008)', async () => {
    const mockRouter = useRouter();
    vi.mocked(useLocalSearchParams).mockReturnValue({});

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const panScalerBtn = renderer.root.find(
      (node) => node.props.testID === 'calculator-open-pan-scaler-btn',
    );
    expect(panScalerBtn).toBeDefined();

    await act(async () => {
      panScalerBtn.props.onPress();
    });

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/pan-scaler',
      params: {
        sourceDiameter: '18',
        dessertId: undefined,
      },
    });
  });

  it('открывает чистую карточку создания нового десерта при mode=new без заглушки Сникерс и сохраняет новый рецепт', async () => {
    vi.mocked(useLocalSearchParams).mockReturnValue({ mode: 'new' });

    const createdDessert = {
      id: 'new_medovik_1',
      userId: 'local_user',
      name: 'Медовик домашний',
      category: 'cake' as const,
      shapeType: 'round' as const,
      baseDiameterCm: 20,
      baseWidthCm: null,
      baseLengthCm: null,
      baseWeightKg: 2.5,
      weightBufferG: 150,
      packagingPresetCode: 'standard_cake_d24',
      packagingCostRub: 280,
      customDecorCostRub: 0,
      laborHours: 2.5,
      laborCostRub: 1125,
      overheadCostRub: 0,
      targetMarginPercent: 50,
      taxRatePercent: 4,
      previousCostPriceRub: null,
      calculatedCostPriceRub: 2055,
      recommendedSellingPriceRub: 4500,
      sellingPricePerKgRub: 1800,
      netProfitRub: 2265,
      pocketIncomeRub: 3390,
      photoUri: null,
      flavorDescription: 'Сметанный крем и мед',
      isArchived: false,
      lastRepricedAt: null,
      createdAt: '2026-11-25T10:00:00.000Z',
      updatedAt: '2026-11-25T10:00:00.000Z',
      deletedAt: null,
    };
    const saveSpy = vi
      .spyOn(dessertsRepo, 'saveDessertCalculation')
      .mockResolvedValue(createdDessert);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;
    const allTexts = root
      .findAll((node) => typeof node.props.children === 'string')
      .map((n) => n.props.children as string);

    // Не должна показываться заглушка Сникерс
    expect(allTexts.join(' ')).not.toContain('Торт Сникерс');
    expect(allTexts).toContain('Новый десерт');
    expect(root.findByProps({ testID: 'dessert-creation-form' })).toBeDefined();

    // Попытка сохранить с пустым названием выводит ошибку валидации
    const saveBtn = root.findByProps({ testID: 'sticky-footer-save-btn' });
    await act(async () => {
      saveBtn.props.onPress();
    });
    expect(saveSpy).not.toHaveBeenCalled();

    const errTexts = root
      .findAll((node) => typeof node.props.children === 'string')
      .map((n) => n.props.children as string);
    expect(errTexts).toContain('Укажите название нового десерта');

    // Заполняем поля нового десерта и сохраняем
    await act(async () => {
      root
        .findByProps({ testID: 'calculator-dessert-name-input' })
        .props.onChangeText('Медовик домашний');
      root
        .findByProps({ testID: 'calculator-dessert-subtitle-input' })
        .props.onChangeText('Сметанный крем и мед');
      root.findByProps({ testID: 'calculator-weight-input' }).props.onChangeText('2.5');
      root.findByProps({ testID: 'calculator-diameter-input' }).props.onChangeText('20');
      root.findByProps({ testID: 'calculator-raw-cost-input' }).props.onChangeText('650');
    });

    await act(async () => {
      saveBtn.props.onPress();
    });

    expect(saveSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        dessertId: null,
        name: 'Медовик домашний',
        flavorDescription: 'Сметанный крем и мед',
        baseWeightKg: 2.5,
        baseDiameterCm: 20,
        rawIngredientsCostRub: 650,
      }),
    );

    const savedTexts = root
      .findAll((node) => typeof node.props.children === 'string')
      .map((n) => n.props.children as string);
    expect(savedTexts).toContain('Новый десерт добавлен в каталог!');
  });

  it('при создании нового десерта с 0 сырья корректно учитывает НПД 4% в цене продажи и отображает «В том числе налог НПД»', async () => {
    vi.mocked(useLocalSearchParams).mockReturnValue({ mode: 'new' });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;
    const taxRow = root.findByProps({ testID: 'npd-tax-included-row' });
    const taxRowTexts = taxRow
      .findAll((node) => (node.type as unknown as string) === 'Text')
      .map((t) =>
        Array.isArray(t.props.children) ? t.props.children.join('') : String(t.props.children),
      )
      .join(' ');

    expect(taxRowTexts).toContain(`В${NBSP}том числе налог НПД (4%):`);
    // При дефолтной ставке 450 ₽/ч * 2.5 ч = 1125 + 280 = 1405 ₽ -> цена 3100 ₽, налог 4% = 124 ₽
    expect(taxRowTexts).toContain(`124.00${NBSP}₽`);

    const allTexts = root
      .findAll((node) => typeof node.props.children === 'string')
      .map((n) => n.props.children as string);
    expect(allTexts).toContain(`1${NBSP}405.00${NBSP}₽`);
    expect(allTexts).toContain(`3${NBSP}100.00${NBSP}₽`);
  });

  it('разделяет контуры (бисквит в калькуляторе, крем/начинка в заготовке), исключает наслоение и сохраняет локальные потери', async () => {
    vi.mocked(useLocalSearchParams).mockReturnValue({ dessertId: 'dessert-multi-layer' });

    const mockDessert = {
      id: 'dessert-multi-layer',
      userId: 'local_user',
      name: 'Торт Малина-Пломбир',
      category: 'cake' as const,
      shapeType: 'round' as const,
      baseDiameterCm: 18,
      baseWidthCm: null,
      baseLengthCm: null,
      baseWeightKg: 2.0,
      weightBufferG: 150,
      packagingPresetCode: 'standard_cake_d24',
      packagingCostRub: 280,
      customDecorCostRub: 0,
      laborHours: 3.0,
      laborCostRub: 1350,
      overheadCostRub: 0,
      targetMarginPercent: 50,
      taxRatePercent: 4,
      previousCostPriceRub: null,
      calculatedCostPriceRub: 2630,
      recommendedSellingPriceRub: 5750,
      sellingPricePerKgRub: 2875,
      netProfitRub: 2890,
      pocketIncomeRub: 4240,
      photoUri: null,
      flavorDescription: null,
      isArchived: false,
      lastRepricedAt: null,
      createdAt: '2026-11-25T10:00:00.000Z',
      updatedAt: '2026-11-25T10:00:00.000Z',
      deletedAt: null,
    };

    const spongeSub = {
      id: 'sub_sponge_1',
      userId: 'local_user',
      name: 'Ванильный бисквит',
      category: 'sponge' as const,
      bakeLossPct: 10,
      trimLossPct: 12,
      outputNetWeightG: 792,
      computedCostRub: 396, // 50 ₽/100 г
      costPer100gRub: 50,
      isArchived: false,
      createdAt: '2026-11-25T10:00:00.000Z',
      updatedAt: '2026-11-25T10:00:00.000Z',
      deletedAt: null,
    };

    const creamSub = {
      id: 'sub_cream_1',
      userId: 'local_user',
      name: 'Заварной крем (уварка 9% / дежа 14%)',
      category: 'cream' as const,
      bakeLossPct: 9,
      trimLossPct: 14,
      outputNetWeightG: 783,
      computedCostRub: 500, // 63.86 ₽/100 г
      costPer100gRub: 63.86,
      isArchived: false,
      createdAt: '2026-11-25T10:00:00.000Z',
      updatedAt: '2026-11-25T10:00:00.000Z',
      deletedAt: null,
    };

    vi.spyOn(dessertsRepo, 'getDessertDetailsById').mockResolvedValue({
      dessert: mockDessert,
      components: [
        {
          id: 'comp_sponge',
          componentType: 'sub_recipe',
          subRecipeId: 'sub_sponge_1',
          ingredientId: null,
          title: spongeSub.name,
          quantityGOrUnits: 800,
          unitLabel: 'г',
          computedCostRub: 400,
          layerOrder: 1,
        },
        {
          id: 'comp_cream',
          componentType: 'sub_recipe',
          subRecipeId: 'sub_cream_1',
          ingredientId: null,
          title: creamSub.name,
          quantityGOrUnits: 600,
          unitLabel: 'г',
          computedCostRub: 383.16,
          layerOrder: 2,
        },
      ],
      rawIngredientsCostRub: 783.16,
      primarySubRecipe: spongeSub,
      linkedSubRecipes: [spongeSub, creamSub],
      dessertBakingLosses: { bakeLossPct: 15, trimLossPct: 15 },
    });

    const saveSpy = vi.spyOn(dessertsRepo, 'saveDessertCalculation').mockResolvedValue(mockDessert);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;
    const allTexts = extractAllText(root);
    const joinedTexts = allTexts.join('');

    // Восстановлены сохранённые локально потери десерта (15% / 15%) и показана заготовка крема с влагой 9% / дежой 14%
    expect(joinedTexts).toContain('Заготовки в составе (2):');
    expect(joinedTexts).toContain('влага 9% · дежа 14%');
    expect(joinedTexts).toContain(
      'Потери влаги для кремов и начинок настраиваются в карточке заготовки',
    );

    // Сумма сырья = бисквит пересчитан с 15/15 от сырого замеса 396₽/1000г (54.85 * 8 = 438.80) + крем БЕЗ наслоения (383.16) = 821.96 ₽
    expect(allTexts).toContain(`821.96${NBSP}₽`);

    // Нажатие на настройку слоя крема ведёт напрямую к карточке заготовки во вкладке Заготовки
    const editCreamBtn = root.findByProps({ testID: 'edit-layer-subrecipe-sub_cream_1' });
    expect(editCreamBtn.props.className).toContain('min-h-[48px]');
    await act(async () => {
      editCreamBtn.props.onPress();
    });
    expect(useRouter().push).toHaveBeenCalledWith({
      pathname: '/(tabs)/desserts',
      params: expect.objectContaining({
        segment: 'prep',
        editSubRecipeId: 'sub_cream_1',
        returnDessertId: 'dessert-multi-layer',
        returnTab: 'calculator',
      }),
    });

    // Сохранение передаёт bakingLosses локально и не мутирует общую заготовку
    await act(async () => {
      root.findByProps({ testID: 'sticky-footer-save-btn' }).props.onPress();
    });
    expect(saveSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        bakingLosses: { bakeLossPct: 15, trimLossPct: 15 },
        subRecipeLossUpdate: null,
      }),
    );
  });

  it('в новом десерте без заготовок применяет потери выпечки к ручному сырью и весу изделия без заглушки 700 г', async () => {
    vi.mocked(useLocalSearchParams).mockReturnValue({ mode: 'new' });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;
    await act(async () => {
      root.findByProps({ testID: 'calculator-weight-input' }).props.onChangeText('2.0');
      root.findByProps({ testID: 'calculator-raw-cost-input' }).props.onChangeText('650');
    });

    // Включаем пресет Бисквит (+10% / +12%): 650 * 1.2626 = 820.69 ₽ и выход от 2000 г (не 700 г)
    await act(async () => {
      root.findByProps({ testID: 'loss-preset-sponge' }).props.onPress();
    });

    const allTexts = extractAllText(root);
    expect(allTexts).toContain(`820.69${NBSP}₽`);
    expect(allTexts.join('')).toContain(`1584${NBSP}г из 2000${NBSP}г`);
  });

  it('динамически привязывает налог к ставке из настроек кондитера (22% НДС) и сохраняет его в десерт', async () => {
    useBakerySettingsStore.setState({
      settings: {
        id: 'settings_vat',
        userId: 'local_user',
        bakeryName: 'Пекарня НДС',
        chefName: 'Шеф',
        laborHourlyRateRub: 400.0,
        defaultTaxRatePercent: 22.0, // 22% НДС
        defaultPackagingCostRub: 280.0,
        defaultMarginPercent: 45.0,
        kitchenOverheadPercent: 5.0,
        sbpPhone: '+79991234567',
        sbpBankName: 'Т-Банк',
        sbpRecipientName: 'Шеф И.',
        bankAccount: null,
        bankBic: null,
        sbpPaymentUrl: null,
        currency: 'RUB',
        enableKeepAwake: true,
        createdAt: '2026-11-26T10:00:00.000Z',
        updatedAt: '2026-11-26T10:00:00.000Z',
      },
    });

    vi.mocked(useLocalSearchParams).mockReturnValue({ mode: 'new' });

    const saveSpy = vi.spyOn(dessertsRepo, 'saveDessertCalculation').mockResolvedValue({
      id: 'dessert_vat_1',
      userId: 'local_user',
      name: 'Бенто с НДС 22%',
      category: 'bento' as const,
      shapeType: 'round' as const,
      baseDiameterCm: 10,
      baseWidthCm: null,
      baseLengthCm: null,
      baseWeightKg: 0.5,
      weightBufferG: 50,
      packagingPresetCode: 'standard_cake_d24',
      packagingCostRub: 280,
      customDecorCostRub: 0,
      laborHours: 1.0,
      laborCostRub: 400,
      overheadCostRub: 0,
      targetMarginPercent: 45,
      taxRatePercent: 22,
      previousCostPriceRub: null,
      calculatedCostPriceRub: 1080,
      recommendedSellingPriceRub: 2500,
      sellingPricePerKgRub: 5000,
      netProfitRub: 870,
      pocketIncomeRub: 1270,
      photoUri: null,
      flavorDescription: null,
      isArchived: false,
      lastRepricedAt: null,
      createdAt: '2026-11-26T10:00:00.000Z',
      updatedAt: '2026-11-26T10:00:00.000Z',
      deletedAt: null,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;
    // Чип 1 отображает динамическую ставку 22%
    const chipText = root.findByProps({ testID: 'tax-mode-settings-chip' });
    expect(extractAllText(chipText)).toContain('Ставка 22%');

    // Проверяем строку налога в расчете (858.00 ₽ налога от 3900 ₽ при ставке 22%)
    const allTexts = extractAllText(root);
    expect(allTexts.join('')).toContain(`В${NBSP}том числе налог НПД (22%):`);
    expect(allTexts.join('')).toContain(`858.00${NBSP}₽`);

    // Нажимаем сохранить и проверяем, что taxRatePercent = 22 передан в репозиторий
    await act(async () => {
      root
        .findByProps({ testID: 'calculator-dessert-name-input' })
        .props.onChangeText('Бенто с НДС 22%');
    });

    await act(async () => {
      root.findByProps({ testID: 'sticky-footer-save-btn' }).props.onPress();
    });

    expect(saveSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        taxRatePercent: 22,
        targetMarginPercent: 45,
      }),
    );
  });

  it('автоподставляет prefillName в название нового десерта при переходе от голосового помощника', async () => {
    const mockRouter = useRouter();
    vi.mocked(useLocalSearchParams).mockReturnValue({
      mode: 'new',
      prefillName: 'Медовик с вишней',
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const nameInput = renderer.root.findByProps({ testID: 'calculator-dessert-name-input' });
    expect(nameInput.props.value).toBe('Медовик с вишней');
    if (typeof mockRouter.setParams === 'function') {
      expect(mockRouter.setParams).toHaveBeenCalledWith({ prefillName: undefined });
    }
  });
});

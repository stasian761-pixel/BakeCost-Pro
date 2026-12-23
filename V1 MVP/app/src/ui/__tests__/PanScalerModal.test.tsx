import PanScalerModal from '@/../app/pan-scaler';
import * as dessertsRepo from '@/core/repositories/desserts-repository';
import { usePanScalerStore } from '@/core/store/pan-scaler-store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';

function extractText(node: ReactTestRenderer.ReactTestInstance): string {
  const parts: string[] = [];
  for (const child of node.children) {
    if (typeof child === 'string' || typeof child === 'number') {
      parts.push(String(child));
    } else if (child && typeof child === 'object') {
      parts.push(extractText(child));
    }
  }
  return parts
    .join(' ')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

describe('PanScalerModal (Screen 5.1: Экспресс-скейлер форм Pan Scaler)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useLocalSearchParams).mockReturnValue({});
    vi.spyOn(dessertsRepo, 'getCatalogDesserts').mockResolvedValue([]);
    usePanScalerStore.getState().resetToDefault();
  });

  it('рендерит экспресс-скейлер с исходным 16 см и целевым 22 см, коэффициентом ×1.89 и таблицей', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<PanScalerModal />);
    });

    const root = renderer.root;
    const fullText = extractText(root);

    expect(fullText).toContain('Пересчет формы');
    expect(fullText).toContain('Экспресс-скейлер форм');
    expect(fullText).toContain('16 см');
    expect(fullText).toContain('22 см');
    expect(fullText).toContain('×1.89 (+89%)');
    expect(fullText).toContain('Мука пшеничная в/с');
    expect(fullText).toContain('227 г'); // 120 * 1.8906
    expect(fullText).toContain('8 шт целых (+15 г муки) или 416 г меланжа (C0)');
    expect(fullText).toContain('Применить к рецепту');
    expect(fullText).toContain('Скопировать список');
  });

  it('динамически пересчитывает коэффициент K при смене целевого диаметра на 18 см', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<PanScalerModal />);
    });

    const chip18 = renderer.root.findByProps({ testID: 'target-d-chip-18' });

    await act(async () => {
      chip18.props.onPress();
    });

    const fullText = extractText(renderer.root);
    expect(fullText).toContain('×1.27 (+27%)');
  });

  it('пересчитывает коэффициент K при уменьшении формы (20 см ➔ 16 см, AC-2)', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<PanScalerModal />);
    });

    const source20 = renderer.root.findByProps({ testID: 'source-d-chip-20' });
    const target16 = renderer.root.findByProps({ testID: 'target-d-chip-16' });

    await act(async () => {
      source20.props.onPress();
      target16.props.onPress();
    });

    const fullText = extractText(renderer.root);
    expect(fullText).toContain('×0.64 (-36%)');
  });

  it('переключает категорию яиц на C1 и режим отображения на меланж', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<PanScalerModal />);
    });

    const catC1 = renderer.root.findByProps({ testID: 'egg-cat-C1' });
    const modeMelange = renderer.root.findByProps({ testID: 'egg-mode-melange' });

    await act(async () => {
      catC1.props.onPress();
      modeMelange.props.onPress();
    });

    const fullText = extractText(renderer.root);
    expect(fullText).toContain('416 г меланжа (C1)');
    expect(fullText).toContain('9 шт целых');
  });

  it('при пустом каталоге передает mode=new и параметры диаметра в калькулятор по кнопке «Применить к рецепту»', async () => {
    const mockRouter = useRouter();
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<PanScalerModal />);
    });

    const applyBtn = renderer.root.findByProps({ testID: 'pan-scaler-apply-btn' });

    await act(async () => {
      applyBtn.props.onPress();
    });

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/(tabs)/calculator',
      params: {
        scaledDiameter: '22',
        scaledRatio: '1.8906',
        mode: 'new',
      },
    });
  });

  it('требует выбрать десерт из непустого каталога и пересчитывает реальный рецепт и цену для заказчика', async () => {
    const mockRouter = useRouter();
    const mockDessert: dessertsRepo.DessertRecord = {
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
      laborHours: 3.0,
      laborCostRub: 1350,
      overheadCostRub: 120,
      targetMarginPercent: 45,
      taxRatePercent: 4,
      previousCostPriceRub: null,
      calculatedCostPriceRub: 2600,
      recommendedSellingPriceRub: 5100,
      sellingPricePerKgRub: 2550,
      netProfitRub: 2296,
      pocketIncomeRub: 3646,
      photoUri: null,
      flavorDescription: 'Шоколадный торт',
      isArchived: false,
      lastRepricedAt: null,
      createdAt: '2026-10-15T10:00:00.000Z',
      updatedAt: '2026-10-15T10:00:00.000Z',
      deletedAt: null,
    };

    vi.spyOn(dessertsRepo, 'getCatalogDesserts').mockResolvedValue([mockDessert]);
    vi.spyOn(dessertsRepo, 'getDessertScalingBundle').mockResolvedValue({
      dessert: mockDessert,
      rawIngredientsCostRub: 700,
      recipeItems: [
        { id: 'ing_flour', name: 'Мука пшеничная', quantity: 180, unit: 'г' },
        { id: 'ing_eggs', name: 'Яйца C0', quantity: 4, unit: 'шт' },
      ],
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<PanScalerModal />);
    });

    const root = renderer.root;
    const applyBtn = root.findByProps({ testID: 'pan-scaler-apply-btn' });

    // 1. Без выбора десерта из непустого каталога НЕ уводит на заглушку, а просит выбрать десерт
    await act(async () => {
      applyBtn.props.onPress();
    });
    expect(mockRouter.push).not.toHaveBeenCalled();
    expect(root.findByProps({ testID: 'pan-scaler-picker-warning' })).toBeDefined();

    // 2. Выбираем реальный десерт из списка
    const pickBtn = root.findByProps({ testID: 'pan-scaler-pick-seed_dessert_velvet_cloud' });
    expect(pickBtn.props.className).toContain('min-h-[48px]');
    await act(async () => {
      await pickBtn.props.onPress();
    });

    const fullText = extractText(root);
    expect(fullText).toContain('Шоколадный шифон с малиной');
    expect(fullText).toContain('18 см'); // подтянулся реальный диаметр десерта
    expect(root.findByProps({ testID: 'pan-scaler-cost-preview' })).toBeDefined();

    // 3. Применяем расчёт — передаётся dessertId выбранного десерта!
    await act(async () => {
      applyBtn.props.onPress();
    });

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/(tabs)/calculator',
      params: {
        scaledDiameter: '22',
        scaledRatio: '1.4938',
        dessertId: 'seed_dessert_velvet_cloud',
      },
    });
  });

  it('копирует пересчитанный список ингредиентов по кнопке «Скопировать список»', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<PanScalerModal />);
    });

    const copyBtn = renderer.root.findByProps({ testID: 'pan-scaler-copy-btn' });

    await act(async () => {
      await copyBtn.props.onPress();
    });

    // На Web копирует в буфер обмена и показывает тост
    const copyToast = renderer.root.findByProps({ testID: 'pan-scaler-copy-toast' });
    expect(copyToast).toBeDefined();
    expect(extractText(copyToast)).toContain('Список ингредиентов скопирован');
  });

  it('обрабатывает голосовой voiceSaveMode (preview и save): показывает баннер и пробрасывает режим в калькулятор', async () => {
    const mockRouter = useRouter();
    vi.mocked(useLocalSearchParams).mockReturnValue({ voiceSaveMode: 'preview' });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<PanScalerModal />);
    });

    const banner = renderer.root.findByProps({ testID: 'pan-scaler-voice-mode-banner' });
    expect(extractText(banner)).toContain(
      'Режим проверки: расчёт показан без сохранения в основной рецепт',
    );
    if (typeof mockRouter.setParams === 'function') {
      expect(mockRouter.setParams).toHaveBeenCalledWith({ voiceSaveMode: undefined });
    }

    const applyBtn = renderer.root.findByProps({ testID: 'pan-scaler-apply-btn' });
    await act(async () => {
      applyBtn.props.onPress();
    });

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/(tabs)/calculator',
      params: {
        scaledDiameter: '22',
        scaledRatio: '1.8906',
        mode: 'new',
        voiceSaveMode: 'preview',
      },
    });

    // Проверяем также режим save
    vi.clearAllMocks();
    vi.mocked(useLocalSearchParams).mockReturnValue({ voiceSaveMode: 'save' });
    let saveRenderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      saveRenderer = ReactTestRenderer.create(<PanScalerModal />);
    });

    const saveBanner = saveRenderer.root.findByProps({ testID: 'pan-scaler-voice-mode-banner' });
    expect(extractText(saveBanner)).toContain(
      'Режим сохранения: примените пересчёт к выбранному десерту',
    );
    await act(async () => {
      saveRenderer.root.findByProps({ testID: 'pan-scaler-apply-btn' }).props.onPress();
    });
    expect(mockRouter.push).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: '/(tabs)/calculator',
        params: expect.objectContaining({ voiceSaveMode: 'save' }),
      }),
    );
  });

  it('не содержит запрещенного чистого черного цвета #000000', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<PanScalerModal />);
    });

    const json = JSON.stringify(renderer.toJSON());
    expect(json).not.toContain('"#000000"');
    expect(json).not.toContain("'#000000'");
  });
});

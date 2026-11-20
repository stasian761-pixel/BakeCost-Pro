import PanScalerModal from '@/../app/pan-scaler';
import { usePanScalerStore } from '@/core/store/pan-scaler-store';
import { useRouter } from 'expo-router';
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
    expect(fullText).toContain('Экспресс-скейлер форм (VF-008)');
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

  it('передает новые параметры диаметра и коэффициента в калькулятор по кнопке «Применить к рецепту»', async () => {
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
        dessertId: undefined,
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

import { parseKitchenVoiceCommand } from '@/core/services/voice-command-parser';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { describe, expect, it, vi } from 'vitest';
import { KitchenVoiceOverlay } from '../KitchenVoiceOverlay';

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

describe('KitchenVoiceOverlay Component (VF-013: Чисто голосовой режим без чата)', () => {
  it('отображает живую речь, Топ-подсказки (>= 56 dp), НЕ содержит текстовый чат и без #000000', () => {
    const parsed = parseKitchenVoiceCommand(
      'Слушай, у меня форма слишком маленькая, нужно этот торт сделать побольше под гостей',
    );

    const onSelectSuggestion = vi.fn();
    const onClose = vi.fn();

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <KitchenVoiceOverlay
          visible
          status="suggesting"
          liveTranscript={parsed.rawTranscript}
          spokenResponse={parsed.ttsResponse}
          errorMessage={null}
          suggestions={parsed.suggestions}
          onClose={onClose}
          onStopListening={vi.fn()}
          onRetryListening={vi.fn()}
          onSelectSuggestion={onSelectSuggestion}
        />,
      );
    });

    const root = renderer.root;
    const text = extractText(root);
    expect(text).toContain('Уточните, что именно открыть?');
    expect(text).toContain('Что я услышал');
    expect(text).toContain(parsed.rawTranscript);
    expect(text.toLowerCase()).not.toContain('скейлер');
    expect(text.toLowerCase()).not.toContain('геометр');

    // Текстовый чат удалён полностью
    expect(root.findAllByProps({ testID: 'voice-manual-input' })).toHaveLength(0);
    expect(root.findAllByProps({ testID: 'voice-manual-submit-btn' })).toHaveLength(0);

    // Проверка эргономики тач-таргетов >= 48 / 56 dp
    const closeBtn = root.findByProps({ testID: 'voice-overlay-close-btn' });
    expect(closeBtn.props.className).toContain('w-12 h-12');

    const suggestion0 = root.findByProps({ testID: 'voice-suggestion-btn-0' });
    expect(suggestion0.props.className).toContain('min-h-[56px]');

    const retryBtn = root.findByProps({ testID: 'voice-retry-listen-btn' });
    expect(retryBtn.props.className).toContain('min-h-[56px]');

    act(() => {
      suggestion0.props.onPress();
    });
    expect(onSelectSuggestion).toHaveBeenCalledWith(parsed.suggestions[0]);

    // Проверка запрета чистого чёрного цвета #000000
    const hasPureBlack = root.findAll((node) => {
      const p = node.props as {
        color?: string;
        className?: string;
        style?: Record<string, unknown>;
      };
      return Boolean(
        p.color === '#000000' ||
          (typeof p.className === 'string' && p.className.includes('#000000')) ||
          (p.style && JSON.stringify(p.style).includes('#000000')),
      );
    });
    expect(hasPureBlack).toHaveLength(0);
  });

  it('показывает подтверждение «сохранить в рецепт или проверить» на стадии confirm_save_or_preview', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <KitchenVoiceOverlay
          visible
          status="suggesting"
          dialogStage="confirm_save_or_preview"
          liveTranscript="увеличь торт"
          spokenResponse="Перезаполнить поля с сохранением в основной рецепт или просто заполнить поля для проверки?"
          errorMessage={null}
          suggestions={[
            {
              intent: 'NAVIGATE_PAN_RESCALE',
              confidence: 90,
              label: 'Просто заполнить поля для проверки',
              icon: 'ruler',
              params: { voiceSaveMode: 'preview' },
            },
            {
              intent: 'NAVIGATE_PAN_RESCALE',
              confidence: 90,
              label: 'Перезаполнить с сохранением в основной рецепт',
              icon: 'ruler',
              params: { voiceSaveMode: 'save' },
            },
          ]}
          onClose={vi.fn()}
          onStopListening={vi.fn()}
          onRetryListening={vi.fn()}
          onSelectSuggestion={vi.fn()}
        />,
      );
    });

    const text = extractText(renderer.root);
    expect(text).toContain('Сохранить в рецепт или проверить?');
    expect(text).toContain('Просто заполнить поля для проверки');
    expect(text).toContain('Перезаполнить с сохранением в основной рецепт');
  });

  it('показывает крупную кнопку остановки записи (>= 56 dp) во время слушания', () => {
    const onStop = vi.fn();

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <KitchenVoiceOverlay
          visible
          status="listening"
          liveTranscript=""
          volumeLevel={0.6}
          spokenResponse={null}
          errorMessage={null}
          suggestions={[]}
          onClose={vi.fn()}
          onStopListening={onStop}
          onRetryListening={vi.fn()}
          onSelectSuggestion={vi.fn()}
        />,
      );
    });

    const stopBtn = renderer.root.findByProps({ testID: 'voice-stop-record-btn' });
    expect(stopBtn.props.className).toContain('min-h-[56px]');
    expect(renderer.root.findByProps({ testID: 'voice-volume-meter' })).toBeDefined();
    act(() => {
      stopBtn.props.onPress();
    });
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it('показывает «Подключаю микрофон...» до готовности записи и заголовок «Результат расчёта» для устной математики', () => {
    let connectingRenderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      connectingRenderer = ReactTestRenderer.create(
        <KitchenVoiceOverlay
          visible
          status="listening"
          isMicReady={false}
          liveTranscript=""
          volumeLevel={0}
          spokenResponse={null}
          errorMessage={null}
          suggestions={[]}
          onClose={vi.fn()}
          onStopListening={vi.fn()}
          onRetryListening={vi.fn()}
          onSelectSuggestion={vi.fn()}
        />,
      );
    });
    expect(extractText(connectingRenderer.root)).toContain('Подключаю микрофон...');

    let resultRenderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      resultRenderer = ReactTestRenderer.create(
        <KitchenVoiceOverlay
          visible
          status="executed"
          executedIntent="ORAL_KITCHEN_MATH"
          liveTranscript="Сколько будет двести пятьдесят грамм умножить на полтора?"
          spokenResponse="250 умножить на 1.5, будет 375 грамм"
          errorMessage={null}
          suggestions={[]}
          onClose={vi.fn()}
          onStopListening={vi.fn()}
          onRetryListening={vi.fn()}
          onSelectSuggestion={vi.fn()}
        />,
      );
    });
    const text = extractText(resultRenderer.root);
    expect(text).toContain('Результат расчёта');
    expect(text).toContain('250 умножить на 1.5, будет 375 грамм');
  });
});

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

describe('KitchenVoiceOverlay Component (VF-013)', () => {
  it('отображает живую речь, Топ-подсказки со смыслом (>= 56 dp) и без запрещённого жаргона/цвета #000000', () => {
    const parsed = parseKitchenVoiceCommand(
      'Слушай, у меня форма слишком маленькая, нужно этот торт сделать побольше под гостей',
    );

    const onSelectSuggestion = vi.fn();
    const onSubmitManualText = vi.fn();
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
          onSubmitManualText={onSubmitManualText}
          onSelectSuggestion={onSelectSuggestion}
        />,
      );
    });

    const root = renderer.root;
    const text = extractText(root);
    expect(text).toContain('Уточните, что именно открыть?');
    expect(text).toContain('Пересчёт формы и яиц');
    expect(text.toLowerCase()).not.toContain('скейлер');
    expect(text.toLowerCase()).not.toContain('геометр');

    // Проверка эргономики тач-таргетов >= 48 / 56 dp
    const closeBtn = root.findByProps({ testID: 'voice-overlay-close-btn' });
    expect(closeBtn.props.className).toContain('w-12 h-12');

    const suggestion0 = root.findByProps({ testID: 'voice-suggestion-btn-0' });
    expect(suggestion0.props.className).toContain('min-h-[56px]');

    const retryBtn = root.findByProps({ testID: 'voice-retry-listen-btn' });
    expect(retryBtn.props.className).toContain('min-h-[56px]');

    // Тап по крупной предложенной кнопке
    act(() => {
      suggestion0.props.onPress();
    });
    expect(onSelectSuggestion).toHaveBeenCalledWith(parsed.suggestions[0]);

    // Поле ввода автоматически отображает распознанную речь
    const input = root.findByProps({ testID: 'voice-manual-input' });
    expect(input.props.value).toBe(parsed.rawTranscript);
    const sendBtn = root.findByProps({ testID: 'voice-manual-submit-btn' });
    expect(sendBtn.props.className).toContain('w-12 h-12');

    act(() => {
      input.props.onChangeText('Сколько стоит масло?');
    });
    act(() => {
      sendBtn.props.onPress();
    });
    expect(onSubmitManualText).toHaveBeenCalledWith('Сколько стоит масло?');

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

  it('показывает крупную кнопку остановки записи (>= 56 dp) во время слушания', () => {
    const onStop = vi.fn();

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <KitchenVoiceOverlay
          visible
          status="listening"
          liveTranscript=""
          spokenResponse={null}
          errorMessage={null}
          suggestions={[]}
          onClose={vi.fn()}
          onStopListening={onStop}
          onRetryListening={vi.fn()}
          onSubmitManualText={vi.fn()}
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
});

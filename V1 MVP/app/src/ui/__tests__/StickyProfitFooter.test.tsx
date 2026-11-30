import { StickyProfitFooter } from '@/ui/StickyProfitFooter';
import { NBSP } from '@/utils/currency';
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

describe('StickyProfitFooter (VF-006: Чистая прибыль В карман)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('отображает чистый доход "В карман", сумму заказчику с NBSP и крупные CTA >= 56dp', async () => {
    const onSave = vi.fn();
    const onCreateQuote = vi.fn();

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <StickyProfitFooter
          netPocketIncomeRub={4459.5}
          recommendedRetailPriceRub={5750}
          onSave={onSave}
          onCreateQuote={onCreateQuote}
        />,
      );
    });

    const root = renderer.root;
    const textValues = extractAllText(root);
    expect(textValues).toContain('В карман (чистая прибыль):');
    expect(textValues).toContain(`4${NBSP}459.50${NBSP}₽`);
    expect(textValues).toContain(`5${NBSP}750${NBSP}₽`);

    const saveBtn = root.find(
      (n) => typeof n.type === 'string' && n.props.testID === 'sticky-footer-save-btn',
    );
    const quoteBtn = root.find(
      (n) => typeof n.type === 'string' && n.props.testID === 'sticky-footer-quote-btn',
    );
    expect(saveBtn.props.className).toContain('min-h-[56px]');
    expect(quoteBtn.props.className).toContain('min-h-[56px]');

    await act(async () => {
      saveBtn.props.onPress();
    });
    expect(onSave).toHaveBeenCalledTimes(1);

    await act(async () => {
      quoteBtn.props.onPress();
    });
    expect(onCreateQuote).toHaveBeenCalledTimes(1);
  });

  it('скрывает кнопку сметы если showQuoteButton=false (режим кулинарных заготовок)', async () => {
    const onSave = vi.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <StickyProfitFooter
          netPocketIncomeRub={1200}
          recommendedRetailPriceRub={2000}
          onSave={onSave}
          showQuoteButton={false}
        />,
      );
    });

    const root = renderer.root;
    const saveBtn = root.find(
      (n) => typeof n.type === 'string' && n.props.testID === 'sticky-footer-save-btn',
    );
    expect(saveBtn).toBeDefined();

    const quoteBtns = root.findAll(
      (n) => typeof n.type === 'string' && n.props.testID === 'sticky-footer-quote-btn',
    );
    expect(quoteBtns.length).toBe(0);
  });
});

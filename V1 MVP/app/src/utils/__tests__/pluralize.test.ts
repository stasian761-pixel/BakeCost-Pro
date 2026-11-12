import { describe, expect, it } from 'vitest';
import { formatCountRu, pluralizeRu } from '../pluralize';

const CAKE_FORMS = ['торт', 'торта', 'тортов'] as const;
const SUB_RECIPE_FORMS = ['полуфабрикат', 'полуфабриката', 'полуфабрикатов'] as const;

describe('pluralize utils', () => {
  describe('pluralizeRu', () => {
    it('выбирает форму единственного числа для чисел, оканчивающихся на 1 (кроме 11)', () => {
      expect(pluralizeRu(1, CAKE_FORMS)).toBe('торт');
      expect(pluralizeRu(21, CAKE_FORMS)).toBe('торт');
      expect(pluralizeRu(101, CAKE_FORMS)).toBe('торт');
      expect(pluralizeRu(1001, SUB_RECIPE_FORMS)).toBe('полуфабрикат');
    });

    it('выбирает форму родительного падежа ед. ч. для чисел на 2, 3, 4 (кроме 12–14)', () => {
      expect(pluralizeRu(2, CAKE_FORMS)).toBe('торта');
      expect(pluralizeRu(3, CAKE_FORMS)).toBe('торта');
      expect(pluralizeRu(4, CAKE_FORMS)).toBe('торта');
      expect(pluralizeRu(22, CAKE_FORMS)).toBe('торта');
      expect(pluralizeRu(24, CAKE_FORMS)).toBe('торта');
      expect(pluralizeRu(103, SUB_RECIPE_FORMS)).toBe('полуфабриката');
    });

    it('выбирает форму множественного числа для 0, 5–20, 11–19 и круглых десятков/сотен', () => {
      expect(pluralizeRu(0, CAKE_FORMS)).toBe('тортов');
      expect(pluralizeRu(5, CAKE_FORMS)).toBe('тортов');
      expect(pluralizeRu(10, CAKE_FORMS)).toBe('тортов');
      expect(pluralizeRu(11, CAKE_FORMS)).toBe('тортов');
      expect(pluralizeRu(12, CAKE_FORMS)).toBe('тортов');
      expect(pluralizeRu(14, CAKE_FORMS)).toBe('тортов');
      expect(pluralizeRu(19, CAKE_FORMS)).toBe('тортов');
      expect(pluralizeRu(20, CAKE_FORMS)).toBe('тортов');
      expect(pluralizeRu(25, CAKE_FORMS)).toBe('тортов');
      expect(pluralizeRu(100, CAKE_FORMS)).toBe('тортов');
      expect(pluralizeRu(111, CAKE_FORMS)).toBe('тортов');
      expect(pluralizeRu(114, CAKE_FORMS)).toBe('тортов');
    });

    it('корректно обрабатывает отрицательные и дробные числа через Math.trunc и Math.abs', () => {
      expect(pluralizeRu(-1, CAKE_FORMS)).toBe('торт');
      expect(pluralizeRu(-2, CAKE_FORMS)).toBe('торта');
      expect(pluralizeRu(-5, CAKE_FORMS)).toBe('тортов');
      expect(pluralizeRu(-12, CAKE_FORMS)).toBe('тортов');
      expect(pluralizeRu(1.9, CAKE_FORMS)).toBe('торт');
      expect(pluralizeRu(2.7, CAKE_FORMS)).toBe('торта');
      expect(pluralizeRu(-11.4, CAKE_FORMS)).toBe('тортов');
    });
  });

  describe('formatCountRu', () => {
    it('возвращает число с корректно просклоненным существительным', () => {
      expect(formatCountRu(0, CAKE_FORMS)).toBe('0 тортов');
      expect(formatCountRu(1, CAKE_FORMS)).toBe('1 торт');
      expect(formatCountRu(3, CAKE_FORMS)).toBe('3 торта');
      expect(formatCountRu(11, CAKE_FORMS)).toBe('11 тортов');
      expect(formatCountRu(21, SUB_RECIPE_FORMS)).toBe('21 полуфабрикат');
    });
  });
});

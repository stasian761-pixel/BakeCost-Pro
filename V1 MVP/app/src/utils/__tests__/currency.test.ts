import { describe, expect, it } from 'vitest';
import { NBSP, formatCurrency, withNonBreakingRuble } from '../currency';

describe('currency utils', () => {
  describe('formatCurrency', () => {
    it('форматирует целые числа с двумя десятичными знаками по умолчанию', () => {
      const result = formatCurrency(3950);
      expect(result).toBe(`3${NBSP}950.00${NBSP}₽`);
      expect(result.includes(' ')).toBe(false);
    });

    it('форматирует числа с дробной частью и разделителями тысяч', () => {
      expect(formatCurrency(780.5, { decimals: 2 })).toBe(`780.50${NBSP}₽`);
      expect(formatCurrency(280, { decimals: 2 })).toBe(`280.00${NBSP}₽`);
      expect(formatCurrency(1575, { decimals: 2 })).toBe(`1${NBSP}575.00${NBSP}₽`);
      expect(formatCurrency(2635.5, { decimals: 2 })).toBe(`2${NBSP}635.50${NBSP}₽`);
      expect(formatCurrency(3950, { decimals: 2 })).toBe(`3${NBSP}950.00${NBSP}₽`);
    });

    it('корректно форматирует большие суммы с несколькими группами тысяч', () => {
      expect(formatCurrency(1234567.89, { decimals: 2 })).toBe(`1${NBSP}234${NBSP}567.89${NBSP}₽`);
    });

    it('поддерживает decimals: 0 без дробной части', () => {
      expect(formatCurrency(3950, { decimals: 0 })).toBe(`3${NBSP}950${NBSP}₽`);
      expect(formatCurrency(1975, { decimals: 0 })).toBe(`1${NBSP}975${NBSP}₽`);
      expect(formatCurrency(84300, { decimals: 0 })).toBe(`84${NBSP}300${NBSP}₽`);
    });

    it('поддерживает decimals: "auto"', () => {
      expect(formatCurrency(3950, { decimals: 'auto' })).toBe(`3${NBSP}950${NBSP}₽`);
      expect(formatCurrency(780.5, { decimals: 'auto' })).toBe(`780.50${NBSP}₽`);
    });

    it('поддерживает запятую в качестве разделителя', () => {
      expect(formatCurrency(3950.5, { decimals: 2, decimalSeparator: ',' })).toBe(
        `3${NBSP}950,50${NBSP}₽`,
      );
    });

    it('поддерживает отключение символа валюты', () => {
      expect(formatCurrency(3950, { decimals: 2, showSymbol: false })).toBe(`3${NBSP}950.00`);
    });

    it('поддерживает суффикс единицы измерения', () => {
      expect(formatCurrency(82, { decimals: 0, unitSuffix: '/ 100 г' })).toBe(
        `82${NBSP}₽ /${NBSP}100${NBSP}г`,
      );
      expect(formatCurrency(350, { decimals: 2, unitSuffix: '/кг' })).toBe(`350.00${NBSP}₽ /кг`);
    });

    it('корректно обрабатывает отрицательные числа и нули', () => {
      expect(formatCurrency(0, { decimals: 2 })).toBe(`0.00${NBSP}₽`);
      expect(formatCurrency(-1500, { decimals: 2 })).toBe(`-1${NBSP}500.00${NBSP}₽`);
    });

    it('безопасно обрабатывает некорректные числа (NaN, Infinity)', () => {
      expect(formatCurrency(Number.NaN)).toBe(`0.00${NBSP}₽`);
      expect(formatCurrency(Number.POSITIVE_INFINITY)).toBe(`0.00${NBSP}₽`);
    });
  });

  describe('withNonBreakingRuble', () => {
    it('заменяет пробелы в "3 950.00 ₽" на неразрывные пробелы', () => {
      const formatted = withNonBreakingRuble('3 950.00 ₽');
      expect(formatted).toBe(`3${NBSP}950.00${NBSP}₽`);
      expect(formatted.includes(' ')).toBe(false);
    });

    it('заменяет пробелы в "1 380 ₽" и "84 300 ₽"', () => {
      expect(withNonBreakingRuble('1 380 ₽')).toBe(`1${NBSP}380${NBSP}₽`);
      expect(withNonBreakingRuble('84 300 ₽')).toBe(`84${NBSP}300${NBSP}₽`);
    });

    it('заменяет пробелы в ценах с единицами измерения "82 ₽ / 100 г"', () => {
      expect(withNonBreakingRuble('82 ₽ / 100 г')).toBe(`82${NBSP}₽ / 100${NBSP}г`);
    });

    it('не ломает пустые или уже безопасные строки', () => {
      expect(withNonBreakingRuble('')).toBe('');
      expect(withNonBreakingRuble(`100${NBSP}₽`)).toBe(`100${NBSP}₽`);
    });
  });
});

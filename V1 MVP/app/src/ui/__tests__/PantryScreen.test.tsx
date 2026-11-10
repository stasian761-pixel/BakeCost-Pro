import PantryScreen from '@/../app/(tabs)/pantry';
import * as repo from '@/core/repositories/ingredients-repository';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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

describe('PantryScreen (Screen 2: Кладовая)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(repo, 'getPantryIngredients').mockResolvedValue(mockIngredients);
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
});

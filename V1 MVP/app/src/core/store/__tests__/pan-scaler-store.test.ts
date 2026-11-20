import { beforeEach, describe, expect, it } from 'vitest';
import { usePanScalerStore } from '../pan-scaler-store';

describe('usePanScalerStore', () => {
  beforeEach(() => {
    usePanScalerStore.getState().resetToDefault();
  });

  it('initializes with default 16 cm -> 22 cm round mold', () => {
    const state = usePanScalerStore.getState();
    expect(state.sourceD).toBe(16);
    expect(state.targetD).toBe(22);
    expect(state.summary.ratio).toBe(1.8906);
    expect(state.summary.displayRatioText).toBe('×1.89 (+89%)');
    expect(state.eggCategory).toBe('C0');
    expect(state.eggDisplayMode).toBe('whole');
    expect(state.scaledItems).toHaveLength(6);
  });

  it('recalculates ratio and items when target diameter changes', () => {
    usePanScalerStore.getState().setTargetDiameter(18);
    const state = usePanScalerStore.getState();
    expect(state.targetD).toBe(18);
    // (18 / 16)^2 = 1.2656
    expect(state.summary.ratio).toBe(1.2656);
    expect(state.summary.displayRatioText).toBe('×1.27 (+27%)');
  });

  it('recalculates ratio when downscaling (20 cm -> 16 cm)', () => {
    usePanScalerStore.getState().setSourceDiameter(20);
    usePanScalerStore.getState().setTargetDiameter(16);
    const state = usePanScalerStore.getState();
    expect(state.summary.ratio).toBe(0.64);
    expect(state.summary.displayRatioText).toBe('×0.64 (-36%)');
  });

  it('recalculates egg melange and recommendations when egg category changes', () => {
    usePanScalerStore.getState().setEggCategory('C1');
    const state = usePanScalerStore.getState();
    expect(state.eggCategory).toBe('C1');
    const eggItem = state.scaledItems.find((i) => i.isEgg);
    expect(eggItem?.eggRecommendation?.formattedTip).toContain('(C1)');
  });

  it('toggles egg display mode between whole and melange', () => {
    usePanScalerStore.getState().setEggDisplayMode('melange');
    expect(usePanScalerStore.getState().eggDisplayMode).toBe('melange');
    usePanScalerStore.getState().setEggDisplayMode('whole');
    expect(usePanScalerStore.getState().eggDisplayMode).toBe('whole');
  });

  it('loads custom recipe for scaling', () => {
    const customRecipe = [
      { id: 'c1', name: 'Бисквитная мука', quantity: 200, unit: 'г' },
      { id: 'c2', name: 'Яйца C0', quantity: 2, unit: 'шт' },
    ];
    usePanScalerStore.getState().loadRecipeForScaling(customRecipe, 'snickers-dessert', 18);
    const state = usePanScalerStore.getState();
    expect(state.activeDessertId).toBe('snickers-dessert');
    expect(state.sourceD).toBe(18);
    expect(state.activeRecipeItems).toHaveLength(2);
    expect(state.scaledItems).toHaveLength(2);
  });
});

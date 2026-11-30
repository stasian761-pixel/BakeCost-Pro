import {
  DEFAULT_PAN_SCALER_RECIPE,
  EGG_WEIGHTS,
  type EggCategory,
  type PanScalingSummary,
  type PanShape,
  type ScaledIngredient,
  computePanScalingSummary,
  isEggIngredient,
  scaleRecipe,
} from '@/core/services/pan-scaler';
import { create } from 'zustand';

export interface RecipeItemInput {
  id: string;
  name: string;
  quantity: number;
  unit: string;
}

export interface PanScalerState {
  sourceShape: PanShape;
  sourceD: number;
  sourceW: number;
  sourceH: number;

  targetShape: PanShape;
  targetD: number;
  targetW: number;
  targetH: number;

  eggCategory: EggCategory;
  eggDisplayMode: 'whole' | 'melange';

  activeRecipeItems: RecipeItemInput[];
  activeDessertId: string | null;

  summary: PanScalingSummary;
  scaledItems: ScaledIngredient[];

  totalOriginalWeightG: number;
  totalScaledWeightG: number;

  setSourceDiameter: (d: number) => void;
  setTargetDiameter: (d: number) => void;
  setSourceShape: (shape: PanShape) => void;
  setTargetShape: (shape: PanShape) => void;
  setSourceDimensions: (dim: {
    shape?: PanShape;
    d?: number;
    w?: number;
    h?: number;
  }) => void;
  setTargetDimensions: (dim: {
    shape?: PanShape;
    d?: number;
    w?: number;
    h?: number;
  }) => void;
  setEggCategory: (cat: EggCategory) => void;
  setEggDisplayMode: (mode: 'whole' | 'melange') => void;
  loadRecipeForScaling: (
    items: RecipeItemInput[],
    dessertId?: string | null,
    initialSourceD?: number,
  ) => void;
  resetToDefault: () => void;
  recalculate: () => void;
}

function calculateRecipeTotalWeight(
  items: RecipeItemInput[] | ScaledIngredient[],
  eggCategory: EggCategory,
  isScaled = false,
): number {
  const eggWeight = EGG_WEIGHTS[eggCategory];
  let total = 0;

  for (const item of items) {
    const isEgg = isScaled
      ? (item as ScaledIngredient).isEgg
      : isEggIngredient(item as RecipeItemInput);

    if (isEgg) {
      if (isScaled && (item as ScaledIngredient).eggRecommendation) {
        total += (item as ScaledIngredient).eggRecommendation?.melangeGrams ?? 0;
      } else {
        const qty = isScaled
          ? (item as ScaledIngredient).scaledQuantity
          : (item as RecipeItemInput).quantity;
        total += Math.round(qty * eggWeight);
      }
    } else {
      const qty = isScaled
        ? (item as ScaledIngredient).scaledQuantity
        : (item as RecipeItemInput).quantity;
      total += Math.round(qty);
    }
  }

  return total;
}

const INITIAL_SOURCE_D = 16;
const INITIAL_TARGET_D = 22;
const INITIAL_SOURCE_SHAPE: PanShape = 'round';
const INITIAL_TARGET_SHAPE: PanShape = 'round';
const INITIAL_EGG_CAT: EggCategory = 'C0';

const initialSummary = computePanScalingSummary(
  INITIAL_SOURCE_SHAPE,
  { d: INITIAL_SOURCE_D },
  INITIAL_TARGET_SHAPE,
  { d: INITIAL_TARGET_D },
);

const initialScaledItems = scaleRecipe(
  DEFAULT_PAN_SCALER_RECIPE,
  initialSummary.ratio,
  INITIAL_EGG_CAT,
);

const initialOrigWeight = calculateRecipeTotalWeight(
  DEFAULT_PAN_SCALER_RECIPE,
  INITIAL_EGG_CAT,
  false,
);
const initialScaledWeight = calculateRecipeTotalWeight(initialScaledItems, INITIAL_EGG_CAT, true);

export const usePanScalerStore = create<PanScalerState>((set, get) => ({
  sourceShape: INITIAL_SOURCE_SHAPE,
  sourceD: INITIAL_SOURCE_D,
  sourceW: INITIAL_SOURCE_D,
  sourceH: INITIAL_SOURCE_D,

  targetShape: INITIAL_TARGET_SHAPE,
  targetD: INITIAL_TARGET_D,
  targetW: INITIAL_TARGET_D,
  targetH: INITIAL_TARGET_D,

  eggCategory: INITIAL_EGG_CAT,
  eggDisplayMode: 'whole',

  activeRecipeItems: DEFAULT_PAN_SCALER_RECIPE,
  activeDessertId: null,

  summary: initialSummary,
  scaledItems: initialScaledItems,

  totalOriginalWeightG: initialOrigWeight,
  totalScaledWeightG: initialScaledWeight,

  setSourceDiameter: (d) => {
    set({ sourceD: d, sourceW: d, sourceH: d });
    get().recalculate();
  },

  setTargetDiameter: (d) => {
    set({ targetD: d, targetW: d, targetH: d });
    get().recalculate();
  },

  setSourceShape: (shape) => {
    set({ sourceShape: shape });
    get().recalculate();
  },

  setTargetShape: (shape) => {
    set({ targetShape: shape });
    get().recalculate();
  },

  setSourceDimensions: (dim) => {
    set((state) => ({
      sourceShape: dim.shape ?? state.sourceShape,
      sourceD: dim.d ?? state.sourceD,
      sourceW: dim.w ?? state.sourceW,
      sourceH: dim.h ?? state.sourceH,
    }));
    get().recalculate();
  },

  setTargetDimensions: (dim) => {
    set((state) => ({
      targetShape: dim.shape ?? state.targetShape,
      targetD: dim.d ?? state.targetD,
      targetW: dim.w ?? state.targetW,
      targetH: dim.h ?? state.targetH,
    }));
    get().recalculate();
  },

  setEggCategory: (cat) => {
    set({ eggCategory: cat });
    get().recalculate();
  },

  setEggDisplayMode: (mode) => {
    set({ eggDisplayMode: mode });
  },

  loadRecipeForScaling: (items, dessertId, initialSourceD) => {
    const nextItems = dessertId ? items : items.length > 0 ? items : DEFAULT_PAN_SCALER_RECIPE;
    set((state) => ({
      activeRecipeItems: nextItems,
      activeDessertId: dessertId ?? null,
      sourceD: initialSourceD ?? state.sourceD,
      sourceW: initialSourceD ?? state.sourceW,
      sourceH: initialSourceD ?? state.sourceH,
    }));
    get().recalculate();
  },

  resetToDefault: () => {
    set({
      sourceShape: INITIAL_SOURCE_SHAPE,
      sourceD: INITIAL_SOURCE_D,
      sourceW: INITIAL_SOURCE_D,
      sourceH: INITIAL_SOURCE_D,
      targetShape: INITIAL_TARGET_SHAPE,
      targetD: INITIAL_TARGET_D,
      targetW: INITIAL_TARGET_D,
      targetH: INITIAL_TARGET_D,
      eggCategory: INITIAL_EGG_CAT,
      eggDisplayMode: 'whole',
      activeRecipeItems: DEFAULT_PAN_SCALER_RECIPE,
      activeDessertId: null,
      summary: initialSummary,
      scaledItems: initialScaledItems,
      totalOriginalWeightG: initialOrigWeight,
      totalScaledWeightG: initialScaledWeight,
    });
  },

  recalculate: () => {
    const {
      sourceShape,
      sourceD,
      sourceW,
      sourceH,
      targetShape,
      targetD,
      targetW,
      targetH,
      eggCategory,
      activeRecipeItems,
    } = get();

    try {
      const summary = computePanScalingSummary(
        sourceShape,
        { d: sourceD, w: sourceW, h: sourceH },
        targetShape,
        { d: targetD, w: targetW, h: targetH },
      );

      const scaledItems = scaleRecipe(activeRecipeItems, summary.ratio, eggCategory);
      const totalOriginalWeightG = calculateRecipeTotalWeight(
        activeRecipeItems,
        eggCategory,
        false,
      );
      const totalScaledWeightG = calculateRecipeTotalWeight(scaledItems, eggCategory, true);

      set({
        summary,
        scaledItems,
        totalOriginalWeightG,
        totalScaledWeightG,
      });
    } catch {
      // In case of transient invalid dimensions
    }
  },
}));

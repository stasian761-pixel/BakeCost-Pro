import {
  type CatalogSubRecipeItem,
  type DessertDetailsView,
  type DessertRecord,
  type SaveDessertComponentInput,
  getCatalogDesserts,
  getCatalogSubRecipes,
  getDessertDetailsById,
  getSubRecipeById,
  saveDessertCalculation,
  updateSubRecipeLossesAndCascade,
} from '@/core/repositories/desserts-repository';
import { getOrdersWithInflation } from '@/core/repositories/orders-repository';
import {
  DEFAULT_BISCUIT_LOSS_CONFIG,
  type SubRecipeCategory,
  computeCulinaryLosses,
  inferRawBatchWeightFromNetOutput,
} from '@/core/services/culinary-loss-engine';
import {
  type PackagingBundleItem,
  type PackagingBundlePreset,
  calculatePackagingCost,
  createCustomPackagingItem,
  getAllPackagingPresets,
  getPackagingPreset,
  normalizePackagingPresetId,
} from '@/core/services/packaging-bundles';
import { resolveDynamicPackagingPresets } from '@/core/services/packaging-sync';
import { roundCurrency } from '@/core/services/pricing-math';
import { simulateProfit } from '@/core/services/profit-simulator';
import {
  DEFAULT_WEIGHT_TOLERANCE_GRAMS,
  WEIGHT_TOLERANCE_PRESETS,
  computeWeightToleranceSummary,
  getDefaultToleranceForCategory,
} from '@/core/services/weight-buffer';
import { useBakerySettingsStore } from '@/core/store/settings-store';
import {
  BetaWarningBanner,
  KitchenButton,
  KitchenCard,
  KitchenLossSliders,
  KitchenScreen,
  PackagingBundleSelector,
  StickyProfitFooter,
} from '@/ui';
import { NBSP, formatCurrency, withNonBreakingRuble } from '@/utils/currency';
import Slider from '@react-native-community/slider';
import dayjs from 'dayjs';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Cake,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  Layers,
  Minus,
  Plus,
  Save,
  Scale,
  Sliders,
  Trash2,
  TrendingUp,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

const DESSERT_CATEGORIES: readonly { id: DessertRecord['category']; label: string }[] = [
  { id: 'cake', label: 'Торт' },
  { id: 'bento', label: 'Бенто' },
  { id: 'cupcakes', label: 'Капкейки' },
  { id: 'cheesecake', label: 'Чизкейк' },
  { id: 'tart', label: 'Тарт' },
  { id: 'other', label: 'Другое' },
] as const;

interface DraftSubComponent {
  subRecipeId: string;
  name: string;
  category: SubRecipeCategory;
  quantityG: number;
  costPer100gRub: number;
  bakeLossPct: number;
  trimLossPct: number;
  rawBatchWeightG: number;
  batchCostRub: number;
  loadedBaselineCostRub?: number;
  loadedBaselineBakePct?: number;
  loadedBaselineTrimPct?: number;
}

function formatSubLayerLossSummary(
  category: SubRecipeCategory,
  bakeLossPct: number,
  trimLossPct: number,
): string {
  if (bakeLossPct <= 0 && trimLossPct <= 0) {
    return '0% потерь';
  }
  return category === 'sponge'
    ? `упёк ${bakeLossPct}% · срезка ${trimLossPct}%`
    : `влага ${bakeLossPct}% · дежа ${trimLossPct}%`;
}

const DEFAULT_TEMPLATE_DESSERT = {
  name: `Торт Сникерс (2.0${NBSP}кг, d=18${NBSP}см)`,
  subtitle: 'Арахисовый бисквит, соленая карамель, крем-чиз',
  baseRawIngredientsCost: 780.5,
  baseRawWeightG: 700,
  baseWeightKg: 2.0,
  baseDiameterCm: 18.0,
};

export type CalculatorTaxMode = 'settings' | 'b2b' | 'none';

function resolveTaxMode(ratePercent: number, settingsDefaultRate: number): CalculatorTaxMode {
  if (ratePercent <= 0.0) return 'none';
  if (Math.abs(ratePercent - settingsDefaultRate) < 0.01) return 'settings';
  if (Math.abs(ratePercent - 6.0) < 0.01 && Math.abs(settingsDefaultRate - 6.0) >= 0.01) {
    return 'b2b';
  }
  return 'settings';
}

function taxRateFromMode(mode: CalculatorTaxMode, settingsDefaultRate: number): number {
  if (mode === 'none') return 0.0;
  if (mode === 'b2b') {
    return Math.abs(settingsDefaultRate - 6.0) < 0.01 ? 4.0 : 6.0;
  }
  return settingsDefaultRate;
}

export default function CalculatorScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    dessertId?: string;
    orderId?: string;
    subRecipeId?: string;
    scaledDiameter?: string;
    scaledRatio?: string;
    mode?: string;
    voiceBakeLoss?: string;
    voiceTrimLoss?: string;
    voicePackagingPreset?: string;
    voiceMargin?: string;
    voiceSaveMode?: string;
    voiceFocus?: string;
    prefillName?: string;
  }>();
  const routeDessertId = typeof params.dessertId === 'string' ? params.dessertId : undefined;
  const routeOrderId = typeof params.orderId === 'string' ? params.orderId : undefined;
  const routeSubRecipeId = typeof params.subRecipeId === 'string' ? params.subRecipeId : undefined;
  const routeMode = typeof params.mode === 'string' ? params.mode : undefined;
  const routeScaledDiameter =
    typeof params.scaledDiameter === 'string' ? params.scaledDiameter : undefined;
  const routeScaledRatio = typeof params.scaledRatio === 'string' ? params.scaledRatio : undefined;

  // Настройки пекарни из SQLite/Zustand
  const settings = useBakerySettingsStore((state) => state.settings);
  const hourlyRate = settings?.laborHourlyRateRub ?? 450.0;
  const defaultNpdRate = settings?.defaultTaxRatePercent ?? 4.0;
  const defaultMargin = settings?.defaultMarginPercent ?? 50.0;
  const defaultOverhead = settings?.kitchenOverheadPercent ?? 5.0;
  const defaultPackagingCost = settings?.defaultPackagingCostRub ?? 280.0;

  const isInitialNewMode =
    routeMode === 'new' && !routeDessertId && !routeOrderId && !routeSubRecipeId;

  // 0. Метаданные загруженного десерта или карточки создания (VF-006 / Task 08)
  const [isCreateMode, setIsCreateMode] = useState<boolean>(isInitialNewMode);
  const [isEditingCard, setIsEditingCard] = useState<boolean>(isInitialNewMode);
  const [activeDessertId, setActiveDessertId] = useState<string | null>(null);
  const [dessertName, setDessertName] = useState<string>(
    isInitialNewMode ? '' : DEFAULT_TEMPLATE_DESSERT.name,
  );
  const [dessertSubtitle, setDessertSubtitle] = useState<string>(
    isInitialNewMode ? '' : DEFAULT_TEMPLATE_DESSERT.subtitle,
  );
  const [dessertCategory, setDessertCategory] = useState<DessertRecord['category']>('cake');
  const [baseWeightKg, setBaseWeightKg] = useState<number>(DEFAULT_TEMPLATE_DESSERT.baseWeightKg);
  const [weightInput, setWeightInput] = useState<string>(
    String(DEFAULT_TEMPLATE_DESSERT.baseWeightKg),
  );
  const [weightBufferG, setWeightBufferG] = useState<number>(DEFAULT_WEIGHT_TOLERANCE_GRAMS);
  const [baseDiameterCm, setBaseDiameterCm] = useState<number>(
    DEFAULT_TEMPLATE_DESSERT.baseDiameterCm,
  );
  const [diameterInput, setDiameterInput] = useState<string>(
    String(DEFAULT_TEMPLATE_DESSERT.baseDiameterCm),
  );
  const [loadedRawIngredientsCost, setLoadedRawIngredientsCost] = useState<number>(
    isInitialNewMode ? 0 : DEFAULT_TEMPLATE_DESSERT.baseRawIngredientsCost,
  );
  const [rawCostInput, setRawCostInput] = useState<string>(
    isInitialNewMode ? '0' : String(DEFAULT_TEMPLATE_DESSERT.baseRawIngredientsCost),
  );
  const [customDecorCostRub, setCustomDecorCostRub] = useState<number>(0);
  const [overheadCostRub, setOverheadCostRub] = useState<number>(0);

  // Каталог рецептов и полуфабрикатов для быстрого выбора и создания с нуля
  const [isCatalogPickerOpen, setIsCatalogPickerOpen] = useState<boolean>(false);
  const [catalogDesserts, setCatalogDesserts] = useState<DessertRecord[]>([]);
  const [availableSubRecipes, setAvailableSubRecipes] = useState<CatalogSubRecipeItem[]>([]);
  const [isSubRecipePickerOpen, setIsSubRecipePickerOpen] = useState<boolean>(false);
  const [draftComponents, setDraftComponents] = useState<DraftSubComponent[]>([]);
  const [preservedIngredientComponents, setPreservedIngredientComponents] = useState<
    SaveDessertComponentInput[]
  >([]);

  // 1. Контур выпечки бисквита в Калькуляторе (VF-004, локально за десертом)
  const [activeSubRecipeId, setActiveSubRecipeId] = useState<string | null>(null);
  const [subRecipeCategory, setSubRecipeCategory] = useState<SubRecipeCategory>(
    isInitialNewMode ? 'cream' : 'sponge',
  );
  const [bakeLossPct, setBakeLossPct] = useState<number>(
    isInitialNewMode ? 0 : DEFAULT_BISCUIT_LOSS_CONFIG.bakeLossPct,
  );
  const [trimLossPct, setTrimLossPct] = useState<number>(
    isInitialNewMode ? 0 : DEFAULT_BISCUIT_LOSS_CONFIG.trimLossPct,
  );
  const [initialSubLoss, setInitialSubLoss] = useState<{
    bake: number;
    trim: number;
    batchCostRub: number;
    rawBatchWeightG: number;
    qtyUsedInDessertG: number;
    loadedContributionRub: number;
  } | null>(null);

  // 2. Состояние упаковки (VF-005)
  const [packagingPresets, setPackagingPresets] = useState<PackagingBundlePreset[]>(() =>
    getAllPackagingPresets(),
  );
  const [selectedPresetId, setSelectedPresetId] = useState<string>('standard_cake_d24');
  const [activePackagingItemIds, setActivePackagingItemIds] = useState<string[]>([
    'p_box_d24',
    'p_base_d24',
    'p_ribbon',
    'p_bag',
    'p_sticker',
  ]);
  const [customPackagingItems, setCustomPackagingItems] = useState<PackagingBundleItem[]>([]);

  // 3. Состояние трудозатрат
  const [laborHours, setLaborHours] = useState<number>(3.5);

  // 4. Состояние симулятора маржи и налогов (VF-006)
  const [targetMarginPct, setTargetMarginPct] = useState<number>(defaultMargin);
  const [displayMarginPct, setDisplayMarginPct] = useState<number>(defaultMargin);
  const [taxMode, setTaxMode] = useState<CalculatorTaxMode>(
    resolveTaxMode(defaultNpdRate, defaultNpdRate),
  );

  useEffect(() => {
    setDisplayMarginPct(targetMarginPct);
  }, [targetMarginPct]);

  // Применение голосовых пресетов из VF-013 (упёк, срезка, упаковка, маржа)
  useEffect(() => {
    let appliedVoiceParam = false;

    if (params.voiceBakeLoss) {
      const bake = Number.parseFloat(params.voiceBakeLoss);
      if (Number.isFinite(bake) && bake >= 0 && bake <= 30) {
        setSubRecipeCategory('sponge');
        setBakeLossPct(bake);
        appliedVoiceParam = true;
      }
    }
    if (params.voiceTrimLoss) {
      const trim = Number.parseFloat(params.voiceTrimLoss);
      if (Number.isFinite(trim) && trim >= 0 && trim <= 30) {
        setSubRecipeCategory('sponge');
        setTrimLossPct(trim);
        appliedVoiceParam = true;
      }
    }
    if (params.voicePackagingPreset) {
      const preset = getPackagingPreset(params.voicePackagingPreset);
      setSelectedPresetId(preset.id);
      setActivePackagingItemIds(preset.items.filter((i) => i.isRequiredByDefault).map((i) => i.id));
      appliedVoiceParam = true;
    }
    if (params.voiceMargin) {
      const margin = Number.parseFloat(params.voiceMargin);
      if (Number.isFinite(margin) && margin >= 5 && margin <= 85) {
        setTargetMarginPct(margin);
        setDisplayMarginPct(margin);
        appliedVoiceParam = true;
      }
    }
    if (params.voiceFocus === 'flavor') {
      setIsEditingCard(true);
      appliedVoiceParam = true;
    } else if (params.voiceFocus === 'layers') {
      setIsSubRecipePickerOpen(true);
      appliedVoiceParam = true;
    }
    if (params.voiceSaveMode === 'preview') {
      setIsEditedDraft(true);
      setSaveToast('Режим проверки: поля заполнены без сохранения в основной рецепт');
      appliedVoiceParam = true;
    }

    if (appliedVoiceParam && typeof router.setParams === 'function') {
      router.setParams({
        voiceBakeLoss: undefined,
        voiceTrimLoss: undefined,
        voicePackagingPreset: undefined,
        voiceMargin: undefined,
        voiceSaveMode: undefined,
        voiceFocus: undefined,
      });
    }
  }, [
    params.voiceBakeLoss,
    params.voiceTrimLoss,
    params.voicePackagingPreset,
    params.voiceMargin,
    params.voiceSaveMode,
    params.voiceFocus,
    router,
  ]);

  const [isEditedDraft, setIsEditedDraft] = useState<boolean>(isInitialNewMode);

  const resetToNewDessertMode = useCallback(() => {
    setIsCreateMode(true);
    setIsEditingCard(true);
    setIsEditedDraft(true);
    setActiveDessertId(null);
    setActiveSubRecipeId(null);
    setInitialSubLoss(null);
    setSubRecipeCategory('cream');
    setBakeLossPct(0);
    setTrimLossPct(0);
    setDessertName('');
    setDessertSubtitle('');
    setDessertCategory('cake');
    setBaseWeightKg(2.0);
    setWeightInput('2.0');
    setWeightBufferG(DEFAULT_WEIGHT_TOLERANCE_GRAMS);
    setBaseDiameterCm(18);
    setDiameterInput('18');
    setLoadedRawIngredientsCost(0);
    setRawCostInput('0');
    setCustomDecorCostRub(0);
    setOverheadCostRub(0);
    setDraftComponents([]);
    setPreservedIngredientComponents([]);
    setIsCatalogPickerOpen(false);
    setIsSubRecipePickerOpen(false);
    setLaborHours(2.5);
    setTargetMarginPct(defaultMargin);
    setTaxMode('settings');
    setSelectedPresetId('standard_cake_d24');
    const preset = getPackagingPreset('standard_cake_d24');
    const packagingDelta = roundCurrency(defaultPackagingCost - 280);
    setCustomPackagingItems(
      packagingDelta > 0.5
        ? [createCustomPackagingItem('Пакет упаковки из настроек', packagingDelta)]
        : [],
    );
    setActivePackagingItemIds(preset.items.map((i) => i.id));
    setSaveToast(null);
    setSaveErrorToast(null);
  }, [defaultMargin, defaultPackagingCost]);

  const applyDessertDetails = useCallback(
    (details: DessertDetailsView, presetsList: readonly PackagingBundlePreset[]) => {
      const {
        dessert,
        components,
        rawIngredientsCostRub,
        primarySubRecipe,
        linkedSubRecipes,
        dessertBakingLosses,
      } = details;
      setIsCreateMode(false);
      setIsEditingCard(false);
      setIsEditedDraft(false);
      setActiveDessertId(dessert.id);
      setDessertName(dessert.name);
      setDessertSubtitle(dessert.flavorDescription ?? 'Рецепт из каталога');
      setDessertCategory(dessert.category);
      setBaseWeightKg(dessert.baseWeightKg);
      setWeightInput(String(dessert.baseWeightKg));
      setWeightBufferG(dessert.weightBufferG ?? getDefaultToleranceForCategory(dessert.category));
      const dCm = dessert.baseDiameterCm ?? 18;
      setBaseDiameterCm(dCm);
      setDiameterInput(String(dCm));
      setCustomDecorCostRub(dessert.customDecorCostRub);
      setOverheadCostRub(dessert.overheadCostRub);
      setLaborHours(dessert.laborHours);
      setTargetMarginPct(dessert.targetMarginPercent);
      setTaxMode(resolveTaxMode(dessert.taxRatePercent, defaultNpdRate));

      const normalizedPresetId = normalizePackagingPresetId(dessert.packagingPresetCode);
      setSelectedPresetId(normalizedPresetId);
      const matchedPreset =
        presetsList.find((p) => p.id === normalizedPresetId) ??
        getPackagingPreset(normalizedPresetId);
      const presetItemIds = matchedPreset.items.map((item) => item.id);
      const presetTotal = calculatePackagingCost(matchedPreset.items, presetItemIds);
      const deltaPkg = roundCurrency(dessert.packagingCostRub - presetTotal);

      if (deltaPkg > 0.5) {
        const extraItem = createCustomPackagingItem('Доп. расходники из рецепта', deltaPkg);
        setCustomPackagingItems([extraItem]);
        setActivePackagingItemIds([...presetItemIds, extraItem.id]);
      } else {
        setCustomPackagingItems([]);
        setActivePackagingItemIds(presetItemIds);
      }

      const subMap = new Map((linkedSubRecipes ?? []).map((sr) => [sr.id, sr]));
      if (primarySubRecipe && !subMap.has(primarySubRecipe.id)) {
        subMap.set(primarySubRecipe.id, primarySubRecipe);
      }

      const loadedSubDrafts: DraftSubComponent[] = [];
      const directIngredients: SaveDessertComponentInput[] = [];
      for (const comp of components) {
        if (comp.componentType === 'sub_recipe' && comp.subRecipeId) {
          const sr = subMap.get(comp.subRecipeId);
          const srCategory = (sr?.category ?? 'other') as SubRecipeCategory;
          const srBake = sr?.bakeLossPct ?? 0;
          const srTrim = sr?.trimLossPct ?? 0;
          const srRawWeight = sr
            ? Math.round(inferRawBatchWeightFromNetOutput(sr.outputNetWeightG, srBake, srTrim))
            : Math.round(comp.quantityGOrUnits);
          loadedSubDrafts.push({
            subRecipeId: comp.subRecipeId,
            name: sr?.name ?? comp.title,
            category: srCategory,
            quantityG: comp.quantityGOrUnits,
            costPer100gRub:
              sr?.costPer100gRub ??
              (comp.quantityGOrUnits > 0
                ? roundCurrency((comp.computedCostRub / comp.quantityGOrUnits) * 100)
                : 0),
            bakeLossPct: srBake,
            trimLossPct: srTrim,
            rawBatchWeightG: Math.max(1, srRawWeight),
            batchCostRub: sr?.computedCostRub ?? comp.computedCostRub,
            loadedBaselineCostRub: comp.computedCostRub,
            loadedBaselineBakePct: srBake,
            loadedBaselineTrimPct: srTrim,
          });
        } else if (comp.componentType === 'ingredient') {
          directIngredients.push({
            componentType: 'ingredient',
            subRecipeId: null,
            ingredientId: comp.ingredientId ?? null,
            quantityGOrUnits: comp.quantityGOrUnits,
            computedCostRub: comp.computedCostRub,
          });
        }
      }
      setDraftComponents(loadedSubDrafts);
      setPreservedIngredientComponents(directIngredients);

      const spongeDraftMatch = loadedSubDrafts.find((s) => s.category === 'sponge');
      const spongeSub = spongeDraftMatch
        ? (subMap.get(spongeDraftMatch.subRecipeId) ?? null)
        : primarySubRecipe?.category === 'sponge'
          ? primarySubRecipe
          : null;

      if (spongeSub) {
        const resolvedBake = dessertBakingLosses?.bakeLossPct ?? spongeSub.bakeLossPct;
        const resolvedTrim = dessertBakingLosses?.trimLossPct ?? spongeSub.trimLossPct;
        const updatedDrafts = loadedSubDrafts.map((item) =>
          item.category === 'sponge'
            ? {
                ...item,
                loadedBaselineBakePct: spongeSub.bakeLossPct,
                loadedBaselineTrimPct: spongeSub.trimLossPct,
              }
            : item,
        );
        setDraftComponents(updatedDrafts);
        setLoadedRawIngredientsCost(rawIngredientsCostRub);
        setRawCostInput(String(rawIngredientsCostRub));
        setActiveSubRecipeId(null);
        setInitialSubLoss(null);
        setSubRecipeCategory(resolvedBake > 0 || resolvedTrim > 0 ? 'sponge' : 'cream');
        setBakeLossPct(resolvedBake);
        setTrimLossPct(resolvedTrim);
      } else if (loadedSubDrafts.length === 0 && components.length === 0) {
        // Десерт с ручной стоимостью сырья без заготовок: восстанавливаем базу до потерь без двойного счёта
        const resolvedBake = dessertBakingLosses?.bakeLossPct ?? 0;
        const resolvedTrim = dessertBakingLosses?.trimLossPct ?? 0;
        const savedLossRatio =
          resolvedBake > 0 || resolvedTrim > 0
            ? computeCulinaryLosses(
                rawIngredientsCostRub,
                Math.max(100, dessert.baseWeightKg * 1000),
                {
                  bakeLossPct: resolvedBake,
                  trimLossPct: resolvedTrim,
                },
              ).lossMultiplier
            : 1;
        const baseManualCost =
          savedLossRatio > 1
            ? roundCurrency(rawIngredientsCostRub / savedLossRatio)
            : rawIngredientsCostRub;
        setLoadedRawIngredientsCost(baseManualCost);
        setRawCostInput(String(baseManualCost));
        setActiveSubRecipeId(null);
        setInitialSubLoss(null);
        setSubRecipeCategory(resolvedBake > 0 || resolvedTrim > 0 ? 'sponge' : 'cream');
        setBakeLossPct(resolvedBake);
        setTrimLossPct(resolvedTrim);
      } else {
        // Десерт только из кремовых/начиночных заготовок или прямых ингредиентов
        const resolvedBake = dessertBakingLosses?.bakeLossPct ?? 0;
        const resolvedTrim = dessertBakingLosses?.trimLossPct ?? 0;
        setLoadedRawIngredientsCost(rawIngredientsCostRub);
        setRawCostInput(String(rawIngredientsCostRub));
        setActiveSubRecipeId(null);
        setInitialSubLoss(null);
        setSubRecipeCategory(resolvedBake > 0 || resolvedTrim > 0 ? 'sponge' : 'cream');
        setBakeLossPct(resolvedBake);
        setTrimLossPct(resolvedTrim);
      }
    },
    [defaultNpdRate],
  );

  // Синхронизация цен упаковки с таблицей ingredients Кладовой + загрузка десерта/полуфабриката по route params
  useEffect(() => {
    let mounted = true;

    const applyPanScalingFromRoute = (baseWeight: number, baseRawCost: number) => {
      if (!routeScaledDiameter || !routeScaledRatio) return;
      const newD = Number.parseFloat(routeScaledDiameter);
      const ratio = Number.parseFloat(routeScaledRatio);
      if (!Number.isNaN(newD) && !Number.isNaN(ratio) && ratio > 0) {
        const scaledW = Number((baseWeight * ratio).toFixed(2));
        const scaledCost = roundCurrency(baseRawCost * ratio);
        setBaseDiameterCm(newD);
        setDiameterInput(String(newD));
        setBaseWeightKg(scaledW);
        setWeightInput(String(scaledW));
        setLoadedRawIngredientsCost(scaledCost);
        setRawCostInput(String(scaledCost));
        setSaveToast(`Форма масштабирована до ${newD} см (K = ${ratio})`);
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => {
          setSaveToast(null);
          toastTimerRef.current = null;
        }, 3000);
      }
    };

    async function hydrateCalculator() {
      if (routeMode === 'new' && !routeDessertId && !routeOrderId && !routeSubRecipeId) {
        isHydratingNewModeRef.current = true;
      }
      let currentPresets = getAllPackagingPresets();
      try {
        const livePresets = await resolveDynamicPackagingPresets();
        if (mounted && livePresets.length > 0) {
          currentPresets = livePresets;
          setPackagingPresets(livePresets);
        }
      } catch {
        // Fallback на статические пресеты
      }

      if (routeMode === 'new' && !routeDessertId && !routeOrderId && !routeSubRecipeId) {
        if (mounted) {
          resetToNewDessertMode();
          if (pendingVoicePrefillRef.current) {
            setDessertName(pendingVoicePrefillRef.current);
            pendingVoicePrefillRef.current = '';
          }
        }
        isHydratingNewModeRef.current = false;
        return;
      }

      if (routeDessertId) {
        const details = await getDessertDetailsById(routeDessertId);
        if (mounted && details) {
          applyDessertDetails(details, currentPresets);
          if (routeScaledDiameter && routeScaledRatio) {
            applyPanScalingFromRoute(details.dessert.baseWeightKg, details.rawIngredientsCostRub);
          }
        }
        return;
      }

      if (routeOrderId) {
        const allOrders = await getOrdersWithInflation();
        const found = allOrders.find((o) => o.order.id === routeOrderId);
        if (mounted && found) {
          if (found.order.dessertId) {
            const details = await getDessertDetailsById(found.order.dessertId);
            if (mounted && details) {
              applyDessertDetails(details, currentPresets);
              if (found.order.cakeWeightKg) {
                setBaseWeightKg(found.order.cakeWeightKg);
                setWeightInput(String(found.order.cakeWeightKg));
              }
              return;
            }
          }
          setDessertName(found.order.dessertTitleSnapshot ?? found.dessertName);
          if (found.order.cakeWeightKg) {
            setBaseWeightKg(found.order.cakeWeightKg);
            setWeightInput(String(found.order.cakeWeightKg));
          }
          if (found.order.decorNotes) {
            setDessertSubtitle(found.order.decorNotes);
          }
          return;
        }
      }

      if (routeSubRecipeId) {
        const sub = await getSubRecipeById(routeSubRecipeId);
        if (mounted && sub) {
          const rawBatchWeightG = Math.round(
            inferRawBatchWeightFromNetOutput(
              sub.outputNetWeightG,
              sub.bakeLossPct,
              sub.trimLossPct,
            ),
          );
          setIsCreateMode(false);
          setActiveDessertId(null);
          setActiveSubRecipeId(sub.id);
          setSubRecipeCategory(sub.category);
          setBakeLossPct(sub.bakeLossPct);
          setTrimLossPct(sub.trimLossPct);
          setDessertName(sub.name);
          setDessertSubtitle('Режим настройки кулинарных потерь заготовки');
          setLoadedRawIngredientsCost(sub.computedCostRub);
          setRawCostInput(String(sub.computedCostRub));
          setInitialSubLoss({
            bake: sub.bakeLossPct,
            trim: sub.trimLossPct,
            batchCostRub: sub.computedCostRub,
            rawBatchWeightG,
            qtyUsedInDessertG: sub.outputNetWeightG,
            loadedContributionRub: sub.computedCostRub,
          });
        }
        return;
      }

      if (routeScaledDiameter && routeScaledRatio) {
        applyPanScalingFromRoute(
          DEFAULT_TEMPLATE_DESSERT.baseWeightKg,
          DEFAULT_TEMPLATE_DESSERT.baseRawIngredientsCost,
        );
        return;
      }

      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        try {
          const raw = window.localStorage.getItem('bakecost_saved_calculation');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (typeof parsed.activeDessertId === 'string' && parsed.activeDessertId) {
              const restoredDetails = await getDessertDetailsById(parsed.activeDessertId);
              if (mounted && restoredDetails) {
                applyDessertDetails(restoredDetails, currentPresets);
                return;
              }
            }
            if (mounted) {
              if (
                typeof parsed.subRecipeCategory === 'string' &&
                ['sponge', 'cream', 'confit', 'caramel', 'crunch', 'syrup', 'other'].includes(
                  parsed.subRecipeCategory,
                )
              ) {
                setSubRecipeCategory(parsed.subRecipeCategory as SubRecipeCategory);
              }
              if (typeof parsed.bakeLossPct === 'number') setBakeLossPct(parsed.bakeLossPct);
              if (typeof parsed.trimLossPct === 'number') setTrimLossPct(parsed.trimLossPct);
              if (parsed.selectedPresetId) setSelectedPresetId(parsed.selectedPresetId);
              if (Array.isArray(parsed.activePackagingItemIds)) {
                setActivePackagingItemIds(parsed.activePackagingItemIds);
              }
              if (typeof parsed.laborHours === 'number') setLaborHours(parsed.laborHours);
              if (typeof parsed.targetMarginPct === 'number') {
                setTargetMarginPct(parsed.targetMarginPct);
              }
              if (parsed.taxMode) setTaxMode(parsed.taxMode);
            }
          }
        } catch {
          // ignore
        }
      }
    }

    void hydrateCalculator();

    return () => {
      mounted = false;
      isHydratingNewModeRef.current = false;
    };
  }, [
    routeMode,
    routeDessertId,
    routeOrderId,
    routeSubRecipeId,
    routeScaledDiameter,
    routeScaledRatio,
    applyDessertDetails,
    resetToNewDessertMode,
  ]);

  const isHydratingNewModeRef = useRef<boolean>(false);
  const pendingVoicePrefillRef = useRef<string>('');

  useEffect(() => {
    const prefill = typeof params.prefillName === 'string' ? params.prefillName.trim() : '';
    if (prefill && !routeDessertId && !routeOrderId && !routeSubRecipeId) {
      if (isHydratingNewModeRef.current) {
        pendingVoicePrefillRef.current = prefill;
      }
      setIsCreateMode(true);
      setIsEditingCard(true);
      setDessertName(prefill);
      if (typeof router.setParams === 'function') {
        router.setParams({ prefillName: undefined });
      }
    }
  }, [params.prefillName, routeDessertId, routeOrderId, routeSubRecipeId, router]);

  const hasMountedCalculatorRef = useRef<boolean>(false);

  // Синхронизация заготовок после возврата со вкладки «Десерты → Заготовки» (обновляет потери крема/начинок)
  useFocusEffect(
    useCallback(() => {
      if (!hasMountedCalculatorRef.current) {
        hasMountedCalculatorRef.current = true;
        return;
      }
      let active = true;
      void (async () => {
        try {
          const freshSubs = await getCatalogSubRecipes();
          if (!active) return;
          setAvailableSubRecipes(freshSubs);
          const freshMap = new Map(freshSubs.map((s) => [s.id, s]));
          setDraftComponents((prev) => {
            if (prev.length === 0) return prev;
            let changed = false;
            const next = prev.map((comp) => {
              const updatedSub = freshMap.get(comp.subRecipeId);
              if (!updatedSub) return comp;
              const rawW = Math.max(
                1,
                Math.round(
                  inferRawBatchWeightFromNetOutput(
                    updatedSub.outputNetWeightG,
                    updatedSub.bakeLossPct,
                    updatedSub.trimLossPct,
                  ),
                ),
              );
              const nextCostRub = roundCurrency((updatedSub.costPer100gRub / 100) * comp.quantityG);
              if (
                updatedSub.costPer100gRub !== comp.costPer100gRub ||
                updatedSub.bakeLossPct !== comp.bakeLossPct ||
                updatedSub.trimLossPct !== comp.trimLossPct ||
                updatedSub.computedCostRub !== comp.batchCostRub ||
                updatedSub.name !== comp.name
              ) {
                changed = true;
              }
              return {
                ...comp,
                name: updatedSub.name,
                category: updatedSub.category,
                costPer100gRub: updatedSub.costPer100gRub,
                bakeLossPct: updatedSub.bakeLossPct,
                trimLossPct: updatedSub.trimLossPct,
                rawBatchWeightG: rawW,
                batchCostRub: updatedSub.computedCostRub,
                // Для кремов/начинок (Контур 2) сбрасываем baseline-кэш, чтобы подтянуть новую цену из заготовки
                loadedBaselineCostRub:
                  updatedSub.category === 'sponge' ? comp.loadedBaselineCostRub : nextCostRub,
                loadedBaselineBakePct:
                  updatedSub.category === 'sponge'
                    ? comp.loadedBaselineBakePct
                    : updatedSub.bakeLossPct,
                loadedBaselineTrimPct:
                  updatedSub.category === 'sponge'
                    ? comp.loadedBaselineTrimPct
                    : updatedSub.trimLossPct,
              };
            });
            return changed ? next : prev;
          });
        } catch {
          // ignore refresh errors on offline mock environments
        }
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  // Тактильный отклик
  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  // Расчет стоимости упаковки (VF-005)
  const currentPreset = useMemo(
    () =>
      packagingPresets.find((preset) => preset.id === selectedPresetId) ??
      getPackagingPreset(selectedPresetId),
    [packagingPresets, selectedPresetId],
  );
  const packagingCost = useMemo(() => {
    return calculatePackagingCost(
      [...currentPreset.items, ...customPackagingItems],
      activePackagingItemIds,
    );
  }, [currentPreset, customPackagingItems, activePackagingItemIds]);

  // Переключение пресета упаковки
  const handleSelectPreset = (presetId: string) => {
    triggerHaptic();
    setSelectedPresetId(presetId);
    const preset = packagingPresets.find((p) => p.id === presetId) ?? getPackagingPreset(presetId);
    setActivePackagingItemIds([
      ...preset.items.map((item) => item.id),
      ...customPackagingItems.map((item) => item.id),
    ]);
  };

  // Добавление пользовательского расходника упаковки
  const handleAddCustomPackagingItem = (name: string, priceRub: number) => {
    const newItem = createCustomPackagingItem(name, priceRub);
    setCustomPackagingItems((prev) => [...prev, newItem]);
    setActivePackagingItemIds((prev) => [...prev, newItem.id]);
  };

  // Переключение отдельного предмета упаковки в чеклисте
  const handleTogglePackagingItem = (itemId: string) => {
    triggerHaptic();
    setActivePackagingItemIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId],
    );
  };

  const computeDraftLayerCostRub = useCallback(
    (comp: DraftSubComponent, ovenBakePct: number, ovenTrimPct: number): number => {
      // Контур 2 (крем/начинка): потери уже учтены в карточке заготовки, без наслоения
      if (comp.category !== 'sponge') {
        if (comp.loadedBaselineCostRub !== undefined) {
          return comp.loadedBaselineCostRub;
        }
        return roundCurrency((comp.costPer100gRub / 100) * comp.quantityG);
      }
      // Контур 1 (бисквит): пересчитываем от сырого замеса заготовки с локальными процентами десерта
      if (
        comp.loadedBaselineCostRub !== undefined &&
        ovenBakePct === comp.loadedBaselineBakePct &&
        ovenTrimPct === comp.loadedBaselineTrimPct
      ) {
        return comp.loadedBaselineCostRub;
      }
      const spongeRes = computeCulinaryLosses(comp.batchCostRub, comp.rawBatchWeightG, {
        bakeLossPct: ovenBakePct,
        trimLossPct: ovenTrimPct,
      });
      return roundCurrency((spongeRes.costPer100gRub / 100) * comp.quantityG);
    },
    [],
  );

  // Пересчёт стоимости сырья и полезного выхода без наслоения между Заготовками и Калькулятором
  const {
    effectiveRawIngredientsCost,
    slidersRawCostRub,
    slidersRawWeightG,
    slidersSubtitle,
    slidersOverrideDeltaRub,
  } = useMemo(() => {
    if (initialSubLoss) {
      const updatedLoss = computeCulinaryLosses(
        initialSubLoss.batchCostRub,
        initialSubLoss.rawBatchWeightG,
        { bakeLossPct, trimLossPct },
      );
      if (bakeLossPct === initialSubLoss.bake && trimLossPct === initialSubLoss.trim) {
        return {
          effectiveRawIngredientsCost: loadedRawIngredientsCost,
          slidersRawCostRub: initialSubLoss.batchCostRub,
          slidersRawWeightG: initialSubLoss.rawBatchWeightG,
          slidersSubtitle: undefined,
          slidersOverrideDeltaRub: undefined,
        };
      }
      const liveContribution = activeDessertId
        ? roundCurrency((updatedLoss.costPer100gRub / 100) * initialSubLoss.qtyUsedInDessertG)
        : updatedLoss.netCostRub;
      const otherLayersCost = roundCurrency(
        Math.max(0, loadedRawIngredientsCost - initialSubLoss.loadedContributionRub),
      );
      return {
        effectiveRawIngredientsCost: roundCurrency(otherLayersCost + liveContribution),
        slidersRawCostRub: initialSubLoss.batchCostRub,
        slidersRawWeightG: initialSubLoss.rawBatchWeightG,
        slidersSubtitle: undefined,
        slidersOverrideDeltaRub: undefined,
      };
    }

    if (draftComponents.length > 0) {
      const directCost = roundCurrency(
        preservedIngredientComponents.reduce((sum, item) => sum + item.computedCostRub, 0),
      );
      const layersCost = roundCurrency(
        draftComponents.reduce(
          (sum, comp) => sum + computeDraftLayerCostRub(comp, bakeLossPct, trimLossPct),
          0,
        ),
      );
      const totalRaw = roundCurrency(directCost + layersCost);

      const spongeLayers = draftComponents.filter((comp) => comp.category === 'sponge');
      if (spongeLayers.length > 0) {
        const spongeRawWeight = spongeLayers.reduce((sum, comp) => sum + comp.rawBatchWeightG, 0);
        const spongeRawCost = spongeLayers.reduce((sum, comp) => sum + comp.batchCostRub, 0);
        const zeroSpongeCost = roundCurrency(
          spongeLayers.reduce((sum, comp) => sum + computeDraftLayerCostRub(comp, 0, 0), 0),
        );
        const currentSpongeCost = roundCurrency(
          spongeLayers.reduce(
            (sum, comp) => sum + computeDraftLayerCostRub(comp, bakeLossPct, trimLossPct),
            0,
          ),
        );
        return {
          effectiveRawIngredientsCost: totalRaw,
          slidersRawCostRub: roundCurrency(spongeRawCost),
          slidersRawWeightG: Math.max(1, Math.round(spongeRawWeight)),
          slidersSubtitle: `Бисквит: ${spongeLayers.map((s) => s.name).join(', ')}`,
          slidersOverrideDeltaRub: roundCurrency(Math.max(0, currentSpongeCost - zeroSpongeCost)),
        };
      }

      return {
        effectiveRawIngredientsCost: totalRaw,
        slidersRawCostRub: 0,
        slidersRawWeightG: Math.max(100, Math.round(baseWeightKg * 1000)),
        slidersSubtitle: 'Кремы и начинки (влагопотери в карточках заготовок)',
        slidersOverrideDeltaRub: 0,
      };
    }

    // Эталонный превью-режим без активного десерта и без mode=new
    const isTemplatePreview =
      !activeDessertId && !isCreateMode && !routeSubRecipeId && !isEditedDraft;
    if (isTemplatePreview) {
      const templateLoss = computeCulinaryLosses(
        loadedRawIngredientsCost,
        DEFAULT_TEMPLATE_DESSERT.baseRawWeightG,
        { bakeLossPct, trimLossPct },
      );
      if (
        bakeLossPct === DEFAULT_BISCUIT_LOSS_CONFIG.bakeLossPct &&
        trimLossPct === DEFAULT_BISCUIT_LOSS_CONFIG.trimLossPct
      ) {
        return {
          effectiveRawIngredientsCost: loadedRawIngredientsCost,
          slidersRawCostRub: loadedRawIngredientsCost,
          slidersRawWeightG: DEFAULT_TEMPLATE_DESSERT.baseRawWeightG,
          slidersSubtitle: undefined,
          slidersOverrideDeltaRub: templateLoss.deltaRub,
        };
      }
      const baselineMultiplier = computeCulinaryLosses(
        loadedRawIngredientsCost,
        DEFAULT_TEMPLATE_DESSERT.baseRawWeightG,
        DEFAULT_BISCUIT_LOSS_CONFIG,
      ).lossMultiplier;
      const baseCost = roundCurrency(loadedRawIngredientsCost / Math.max(1, baselineMultiplier));
      const adjustedCost = roundCurrency(baseCost * templateLoss.lossMultiplier);
      return {
        effectiveRawIngredientsCost: adjustedCost,
        slidersRawCostRub: baseCost,
        slidersRawWeightG: DEFAULT_TEMPLATE_DESSERT.baseRawWeightG,
        slidersSubtitle: undefined,
        slidersOverrideDeltaRub: roundCurrency(Math.max(0, adjustedCost - baseCost)),
      };
    }

    // Десерт с ручной стоимостью сырья без заготовок: применяем потери выпечки 1 раз
    const targetWeightG = Math.max(100, Math.round(baseWeightKg * 1000));
    const manualLoss = computeCulinaryLosses(loadedRawIngredientsCost, targetWeightG, {
      bakeLossPct,
      trimLossPct,
    });
    const finalManualCost = roundCurrency(loadedRawIngredientsCost * manualLoss.lossMultiplier);
    return {
      effectiveRawIngredientsCost: finalManualCost,
      slidersRawCostRub: loadedRawIngredientsCost,
      slidersRawWeightG: targetWeightG,
      slidersSubtitle:
        bakeLossPct > 0 || trimLossPct > 0
          ? 'Пересчёт от веса десерта и ручной стоимости сырья'
          : 'Режим без выпечки (0% потерь)',
      slidersOverrideDeltaRub: roundCurrency(
        Math.max(0, finalManualCost - loadedRawIngredientsCost),
      ),
    };
  }, [
    activeDessertId,
    isCreateMode,
    routeSubRecipeId,
    isEditedDraft,
    initialSubLoss,
    draftComponents,
    preservedIngredientComponents,
    computeDraftLayerCostRub,
    loadedRawIngredientsCost,
    bakeLossPct,
    trimLossPct,
    baseWeightKg,
  ]);

  // Расчет финансовой модели десерта и симулятора прибыли (VF-006)
  const activeTaxRate = taxRateFromMode(taxMode, defaultNpdRate);
  const profitResult = useMemo(() => {
    const costPrimeRub =
      effectiveRawIngredientsCost + packagingCost + customDecorCostRub + overheadCostRub;
    return simulateProfit(
      {
        costPrimeRub,
        laborHours,
        hourlyRateRub: hourlyRate,
        targetMarginPct,
        isNpdTaxEnabled: taxMode !== 'none',
        isB2BClient: activeTaxRate === 6.0,
        customTaxRatePercent: activeTaxRate,
      },
      baseWeightKg,
    );
  }, [
    effectiveRawIngredientsCost,
    packagingCost,
    customDecorCostRub,
    overheadCostRub,
    laborHours,
    hourlyRate,
    targetMarginPct,
    taxMode,
    activeTaxRate,
    baseWeightKg,
  ]);

  const toleranceSummary = useMemo(
    () => computeWeightToleranceSummary(baseWeightKg, weightBufferG),
    [baseWeightKg, weightBufferG],
  );

  // 5. Состояние сохранения расчета
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [saveErrorToast, setSaveErrorToast] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const justSavedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (justSavedTimerRef.current) clearTimeout(justSavedTimerRef.current);
    };
  }, []);

  const handleToggleCatalogPicker = async () => {
    triggerHaptic();
    const nextOpen = !isCatalogPickerOpen;
    setIsCatalogPickerOpen(nextOpen);
    if (nextOpen && catalogDesserts.length === 0) {
      const list = await getCatalogDesserts();
      setCatalogDesserts(list);
    }
  };

  const handleSelectCatalogDessert = async (dessertId: string) => {
    triggerHaptic();
    const details = await getDessertDetailsById(dessertId);
    if (details) {
      applyDessertDetails(details, packagingPresets);
      setIsCatalogPickerOpen(false);
    }
  };

  const syncDraftRawCost = (
    nextDrafts: DraftSubComponent[],
    nextBakePct = bakeLossPct,
    nextTrimPct = trimLossPct,
  ) => {
    const directCost = roundCurrency(
      preservedIngredientComponents.reduce((acc, item) => acc + item.computedCostRub, 0),
    );
    const layersSum = roundCurrency(
      nextDrafts.reduce(
        (acc, item) => acc + computeDraftLayerCostRub(item, nextBakePct, nextTrimPct),
        0,
      ),
    );
    const sum = roundCurrency(directCost + layersSum);
    setLoadedRawIngredientsCost(sum);
    setRawCostInput(String(sum));
    setIsEditedDraft(true);
  };

  const handleToggleSubRecipePicker = async () => {
    triggerHaptic();
    const nextOpen = !isSubRecipePickerOpen;
    setIsSubRecipePickerOpen(nextOpen);
    if (nextOpen && availableSubRecipes.length === 0) {
      try {
        const list = await getCatalogSubRecipes();
        setAvailableSubRecipes(list);
      } catch {
        // ignore
      }
    }
  };

  const handleAddDraftSubRecipe = (sub: CatalogSubRecipeItem) => {
    triggerHaptic();
    const existingIdx = draftComponents.findIndex((c) => c.subRecipeId === sub.id);
    let nextBake = bakeLossPct;
    let nextTrim = trimLossPct;
    let nextDrafts: DraftSubComponent[];
    if (existingIdx !== -1) {
      nextDrafts = draftComponents.map((c, idx) =>
        idx === existingIdx ? { ...c, quantityG: c.quantityG + 200 } : c,
      );
    } else {
      const hadSponge = draftComponents.some((c) => c.category === 'sponge');
      const inferredRawW = Math.max(
        1,
        Math.round(
          inferRawBatchWeightFromNetOutput(sub.outputNetWeightG, sub.bakeLossPct, sub.trimLossPct),
        ),
      );
      if (sub.category === 'sponge' && !hadSponge && bakeLossPct === 0 && trimLossPct === 0) {
        nextBake = sub.bakeLossPct;
        nextTrim = sub.trimLossPct;
        setBakeLossPct(sub.bakeLossPct);
        setTrimLossPct(sub.trimLossPct);
        setSubRecipeCategory('sponge');
      }
      nextDrafts = [
        ...draftComponents,
        {
          subRecipeId: sub.id,
          name: sub.name,
          category: sub.category as SubRecipeCategory,
          quantityG: Math.min(500, Math.max(100, sub.outputNetWeightG)),
          costPer100gRub: sub.costPer100gRub,
          bakeLossPct: sub.bakeLossPct,
          trimLossPct: sub.trimLossPct,
          rawBatchWeightG: inferredRawW,
          batchCostRub: sub.computedCostRub,
          loadedBaselineBakePct: sub.bakeLossPct,
          loadedBaselineTrimPct: sub.trimLossPct,
        },
      ];
    }
    setDraftComponents(nextDrafts);
    syncDraftRawCost(nextDrafts, nextBake, nextTrim);
  };

  const handleUpdateDraftSubQty = (subRecipeId: string, deltaG: number) => {
    triggerHaptic();
    const nextDrafts = draftComponents.map((c) =>
      c.subRecipeId === subRecipeId ? { ...c, quantityG: Math.max(50, c.quantityG + deltaG) } : c,
    );
    setDraftComponents(nextDrafts);
    syncDraftRawCost(nextDrafts);
  };

  const handleRemoveDraftSub = (subRecipeId: string) => {
    triggerHaptic();
    const nextDrafts = draftComponents.filter((c) => c.subRecipeId !== subRecipeId);
    setDraftComponents(nextDrafts);
    syncDraftRawCost(nextDrafts);
  };

  const handleSaveCalculation = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveErrorToast(null);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    if (justSavedTimerRef.current) {
      clearTimeout(justSavedTimerRef.current);
      justSavedTimerRef.current = null;
    }

    const trimmedName = dessertName.trim();
    if ((isCreateMode || isEditedDraft) && !activeDessertId && !activeSubRecipeId && !trimmedName) {
      setSaveErrorToast('Укажите название нового десерта');
      toastTimerRef.current = setTimeout(() => {
        setSaveErrorToast(null);
        toastTimerRef.current = null;
      }, 3500);
      setIsSaving(false);
      return;
    }

    try {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }

      let createdNewDessert = false;
      let resolvedDessertId = activeDessertId;

      if (activeDessertId || isCreateMode || isEditedDraft) {
        const wasCreatingNew = !activeDessertId;
        const subComponentInputs: SaveDessertComponentInput[] = draftComponents.map((c) => ({
          componentType: 'sub_recipe',
          subRecipeId: c.subRecipeId,
          ingredientId: null,
          quantityGOrUnits: c.quantityG,
          computedCostRub: computeDraftLayerCostRub(c, bakeLossPct, trimLossPct),
        }));
        const allComponentInputs = [...subComponentInputs, ...preservedIngredientComponents];
        const componentInputs: SaveDessertComponentInput[] | undefined =
          allComponentInputs.length > 0 ? allComponentInputs : undefined;

        const saved = await saveDessertCalculation({
          dessertId: activeDessertId,
          name: trimmedName || 'Авторский десерт',
          category: dessertCategory,
          flavorDescription: dessertSubtitle.trim() || null,
          baseWeightKg,
          weightBufferG,
          baseDiameterCm,
          rawIngredientsCostRub: effectiveRawIngredientsCost,
          packagingPresetCode: selectedPresetId,
          packagingCostRub: packagingCost,
          customDecorCostRub,
          laborHours,
          laborCostRub: profitResult.laborCostRub,
          overheadCostRub,
          targetMarginPercent: targetMarginPct,
          taxRatePercent: activeTaxRate,
          components: componentInputs,
          bakingLosses: {
            bakeLossPct,
            trimLossPct,
          },
          subRecipeLossUpdate: null,
        });

        resolvedDessertId = saved.id;
        createdNewDessert = wasCreatingNew;
        setActiveDessertId(saved.id);
        setDessertName(saved.name);
        setIsCreateMode(false);
        setIsEditingCard(false);
        setIsEditedDraft(false);

        if (draftComponents.length > 0) {
          setDraftComponents((prev) =>
            prev.map((c) => ({
              ...c,
              loadedBaselineCostRub: computeDraftLayerCostRub(c, bakeLossPct, trimLossPct),
              loadedBaselineBakePct: c.category === 'sponge' ? bakeLossPct : c.bakeLossPct,
              loadedBaselineTrimPct: c.category === 'sponge' ? trimLossPct : c.trimLossPct,
            })),
          );
          setLoadedRawIngredientsCost(effectiveRawIngredientsCost);
        }
        if (initialSubLoss) {
          const updatedLoss = computeCulinaryLosses(
            initialSubLoss.batchCostRub,
            initialSubLoss.rawBatchWeightG,
            { bakeLossPct, trimLossPct },
          );
          setInitialSubLoss({
            ...initialSubLoss,
            bake: bakeLossPct,
            trim: trimLossPct,
            loadedContributionRub: roundCurrency(
              (updatedLoss.costPer100gRub / 100) * initialSubLoss.qtyUsedInDessertG,
            ),
          });
        }
      } else if (activeSubRecipeId) {
        const updatedResult = await updateSubRecipeLossesAndCascade({
          subRecipeId: activeSubRecipeId,
          bakeLossPct,
          trimLossPct,
          category: subRecipeCategory,
        });
        setLoadedRawIngredientsCost(updatedResult.subRecipe.computedCostRub);
        setInitialSubLoss((prev) =>
          prev
            ? {
                ...prev,
                bake: bakeLossPct,
                trim: trimLossPct,
                loadedContributionRub: updatedResult.subRecipe.computedCostRub,
              }
            : prev,
        );
      }

      setJustSaved(true);
      justSavedTimerRef.current = setTimeout(() => {
        setJustSaved(false);
        justSavedTimerRef.current = null;
      }, 2200);

      setSaveToast(
        createdNewDessert ? 'Новый десерт добавлен в каталог!' : 'Расчет десерта успешно сохранен!',
      );
      toastTimerRef.current = setTimeout(() => {
        setSaveToast(null);
        toastTimerRef.current = null;
      }, 3000);

      // Сохраняем черновик в localStorage для Web
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        try {
          const savedCalc = {
            activeDessertId: resolvedDessertId,
            weightBufferG,
            subRecipeCategory,
            bakeLossPct,
            trimLossPct,
            selectedPresetId,
            activePackagingItemIds,
            laborHours,
            targetMarginPct,
            taxMode,
            recommendedPrice: profitResult.recommendedRetailPriceRub,
            netPocketIncome: profitResult.netPocketIncomeRub,
            updatedAt: dayjs().toISOString(),
          };
          window.localStorage.setItem('bakecost_saved_calculation', JSON.stringify(savedCalc));
        } catch (err) {
          console.warn('Не удалось сохранить расчет в localStorage:', err);
        }
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Неизвестная ошибка';
      console.error('[Calculator] Ошибка сохранения расчёта:', error);
      setSaveErrorToast(`Не удалось сохранить расчёт: ${errorMessage}`);
      toastTimerRef.current = setTimeout(() => {
        setSaveErrorToast(null);
        toastTimerRef.current = null;
      }, 4500);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <KitchenScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 196 }}
        className="px-0"
      >
        {/* Навигационная панель калькулятора: Назад + Заголовок + Сохранить */}
        <View className="flex-row items-center justify-between mb-3 pt-1">
          <Pressable
            onPress={() => {
              triggerHaptic();
              if (router.canGoBack()) {
                router.back();
              } else {
                router.push('/(tabs)/desserts');
              }
            }}
            accessibilityRole="button"
            accessibilityLabel="Назад"
            className="w-12 h-12 rounded-xl bg-white/85 border border-[rgba(88,80,72,0.15)] items-center justify-center shadow-sm active:scale-95"
          >
            <ArrowLeft size={20} color="#34302B" />
          </Pressable>

          <View className="flex-1 px-3">
            <Text className="text-[11px] font-semibold text-[#526D4E] uppercase tracking-wider font-display">
              {isCreateMode && !activeDessertId ? 'Создание карточки' : 'Расчет себестоимости'}
            </Text>
            <Text className="text-xl font-bold text-[#34302B] font-display">
              {isCreateMode && !activeDessertId ? 'Новый десерт' : 'Калькулятор десерта'}
            </Text>
          </View>

          <Pressable
            onPress={handleSaveCalculation}
            accessibilityRole="button"
            accessibilityLabel="Сохранить расчет"
            className="min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#526D4E] flex-row items-center gap-1.5 shadow-sm active:scale-95"
          >
            <Save size={18} color="#FFFFFF" />
            <Text className="text-xs font-bold text-white font-display">
              {justSaved ? 'Сохранено ✓' : 'Сохранить'}
            </Text>
          </Pressable>
        </View>

        {/* Ненавязчивый баннер срока бета-теста (за 5 дней до окончания) */}
        <BetaWarningBanner />

        {/* Сводная карточка создания / редактирования десерта */}
        <KitchenCard className="mb-4 bg-white/85 shadow-sm border border-[rgba(88,80,72,0.1)]">
          {isEditingCard ? (
            <View testID="dessert-creation-form" className="gap-3 mb-3">
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-bold text-[#C4552D] uppercase tracking-wider font-display">
                  {activeDessertId ? 'Редактирование карточки' : 'Карточка нового десерта'}
                </Text>
                {!isCreateMode && (
                  <Pressable
                    testID="calculator-done-editing-btn"
                    onPress={() => {
                      triggerHaptic();
                      setIsEditingCard(false);
                    }}
                    className="min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-95"
                    accessibilityRole="button"
                    accessibilityLabel="Свернуть параметры десерта"
                  >
                    <Text className="text-xs font-bold text-[#34302B]">Готово</Text>
                  </Pressable>
                )}
              </View>

              <View>
                <Text className="text-xs font-semibold text-[#34302B] mb-1">
                  Название десерта *
                </Text>
                <TextInput
                  testID="calculator-dessert-name-input"
                  value={dessertName}
                  onChangeText={(val) => {
                    setDessertName(val);
                    setIsEditedDraft(true);
                  }}
                  placeholder="Например: Медовик классический"
                  placeholderTextColor="#9CA3AF"
                  className="min-h-[48px] w-full rounded-xl border border-[rgba(88,80,72,0.2)] bg-white px-4 text-sm font-semibold text-[#34302B]"
                />
              </View>

              <View>
                <Text className="text-xs font-semibold text-[#34302B] mb-1">
                  Описание вкуса и начинки
                </Text>
                <TextInput
                  testID="calculator-dessert-subtitle-input"
                  value={dessertSubtitle}
                  onChangeText={(val) => {
                    setDessertSubtitle(val);
                    setIsEditedDraft(true);
                  }}
                  placeholder="Медовые коржи, сметанный крем, чернослив"
                  placeholderTextColor="#9CA3AF"
                  className="min-h-[48px] w-full rounded-xl border border-[rgba(88,80,72,0.2)] bg-white px-4 text-sm text-[#34302B]"
                />
              </View>

              <View>
                <Text className="text-xs font-semibold text-[#34302B] mb-1.5">Категория</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}
                >
                  {DESSERT_CATEGORIES.map((cat) => {
                    const isCatSelected = dessertCategory === cat.id;
                    return (
                      <Pressable
                        key={cat.id}
                        testID={`calculator-category-chip-${cat.id}`}
                        onPress={() => {
                          triggerHaptic();
                          setDessertCategory(cat.id);
                          setWeightBufferG(getDefaultToleranceForCategory(cat.id));
                          setIsEditedDraft(true);
                        }}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isCatSelected }}
                        className={`min-h-[48px] px-3.5 rounded-xl border items-center justify-center active:scale-95 ${
                          isCatSelected
                            ? 'bg-[#C4552D] border-[#C4552D]'
                            : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.15)]'
                        }`}
                      >
                        <Text
                          className={`text-xs font-semibold ${
                            isCatSelected ? 'text-[#FCFBF9]' : 'text-[#34302B]'
                          }`}
                        >
                          {cat.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Text className="text-xs font-semibold text-[#34302B] mb-1">Вес (кг)</Text>
                  <TextInput
                    testID="calculator-weight-input"
                    value={weightInput}
                    onChangeText={(val) => {
                      setWeightInput(val);
                      const parsed = Number.parseFloat(val.replace(',', '.'));
                      if (!Number.isNaN(parsed) && parsed > 0) {
                        setBaseWeightKg(parsed);
                        setIsEditedDraft(true);
                      }
                    }}
                    keyboardType="numeric"
                    placeholder="2.0"
                    placeholderTextColor="#9CA3AF"
                    className="min-h-[48px] w-full rounded-xl border border-[rgba(88,80,72,0.2)] bg-white px-4 text-sm font-bold text-[#34302B]"
                  />
                </View>

                <View className="flex-1">
                  <Text className="text-xs font-semibold text-[#34302B] mb-1">Диаметр (см)</Text>
                  <TextInput
                    testID="calculator-diameter-input"
                    value={diameterInput}
                    onChangeText={(val) => {
                      setDiameterInput(val);
                      const parsed = Number.parseFloat(val.replace(',', '.'));
                      if (!Number.isNaN(parsed) && parsed >= 6) {
                        setBaseDiameterCm(parsed);
                        setIsEditedDraft(true);
                      }
                    }}
                    keyboardType="numeric"
                    placeholder="18"
                    placeholderTextColor="#9CA3AF"
                    className="min-h-[48px] w-full rounded-xl border border-[rgba(88,80,72,0.2)] bg-white px-4 text-sm font-bold text-[#34302B]"
                  />
                </View>
              </View>

              {/* Состав из заготовок (опционально) + Прямой ввод стоимости сырья */}
              <View className="rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.12)] p-3 gap-2.5">
                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-row items-center gap-1.5 flex-1">
                    <Layers size={15} color="#C4552D" />
                    <Text className="text-xs font-bold text-[#34302B]">
                      Сырье и заготовки из базы
                    </Text>
                  </View>
                  <Pressable
                    testID="calculator-add-subrecipe-btn"
                    onPress={() => {
                      void handleToggleSubRecipePicker();
                    }}
                    className="min-h-[48px] px-3 rounded-xl bg-white border border-[rgba(88,80,72,0.15)] flex-row items-center gap-1 active:scale-95"
                    accessibilityRole="button"
                    accessibilityLabel="Добавить заготовку из базы"
                  >
                    <Plus size={14} color="#C4552D" />
                    <Text className="text-xs font-semibold text-[#C4552D]">Заготовка</Text>
                  </Pressable>
                </View>

                {isSubRecipePickerOpen && (
                  <View className="gap-1.5">
                    {availableSubRecipes.length === 0 ? (
                      <Text className="text-xs text-[#7F776E]">Заготовки не найдены</Text>
                    ) : (
                      availableSubRecipes.map((sub) => (
                        <Pressable
                          key={sub.id}
                          testID={`pick-subrecipe-${sub.id}`}
                          onPress={() => handleAddDraftSubRecipe(sub)}
                          className="min-h-[48px] px-3 py-2 rounded-xl bg-white border border-[rgba(88,80,72,0.12)] flex-row items-center justify-between active:scale-98"
                          accessibilityRole="button"
                          accessibilityLabel={`Добавить заготовку ${sub.name}`}
                        >
                          <View className="flex-1 mr-2">
                            <Text className="text-xs font-semibold text-[#34302B]">{sub.name}</Text>
                            <Text className="text-[11px] text-[#7F776E]">
                              {formatSubLayerLossSummary(
                                sub.category as SubRecipeCategory,
                                sub.bakeLossPct,
                                sub.trimLossPct,
                              )}{' '}
                              · выход {sub.outputNetWeightG} г
                            </Text>
                          </View>
                          <Text className="text-xs font-bold text-[#4E8657]">
                            {formatCurrency(sub.costPer100gRub, { decimals: 'auto' })}/100г
                          </Text>
                        </Pressable>
                      ))
                    )}
                  </View>
                )}

                {draftComponents.map((comp) => {
                  const layerCost = computeDraftLayerCostRub(comp, bakeLossPct, trimLossPct);
                  const lossBadge =
                    comp.category === 'sponge'
                      ? formatSubLayerLossSummary(comp.category, bakeLossPct, trimLossPct)
                      : formatSubLayerLossSummary(
                          comp.category,
                          comp.bakeLossPct,
                          comp.trimLossPct,
                        );
                  return (
                    <View
                      key={comp.subRecipeId}
                      className="rounded-xl bg-white border border-[rgba(88,80,72,0.12)] p-2.5 flex-row items-center justify-between gap-2"
                    >
                      <View className="flex-1">
                        <Text className="text-xs font-semibold text-[#34302B]" numberOfLines={1}>
                          {comp.name}
                        </Text>
                        <Text className="text-[11px] text-[#7F776E]">
                          {comp.quantityG} г · {formatCurrency(layerCost, { decimals: 2 })} ·{' '}
                          {lossBadge}
                        </Text>
                      </View>
                      <View className="flex-row items-center gap-1.5">
                        <Pressable
                          testID={`edit-layer-subrecipe-${comp.subRecipeId}`}
                          onPress={() => {
                            triggerHaptic();
                            router.push({
                              pathname: '/(tabs)/desserts',
                              params: {
                                segment: 'prep',
                                editSubRecipeId: comp.subRecipeId,
                                returnDessertId: activeDessertId ?? undefined,
                                returnTab: 'calculator',
                                openToken: String(Date.now()),
                              },
                            });
                          }}
                          className="w-12 h-12 rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center"
                          accessibilityRole="button"
                          accessibilityLabel={`Настроить потери заготовки ${comp.name}`}
                        >
                          <Sliders size={14} color="#C4552D" />
                        </Pressable>
                        <Pressable
                          onPress={() => handleUpdateDraftSubQty(comp.subRecipeId, -50)}
                          className="w-12 h-12 rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center"
                          accessibilityRole="button"
                          accessibilityLabel={`Уменьшить ${comp.name}`}
                        >
                          <Minus size={14} color="#34302B" />
                        </Pressable>
                        <Pressable
                          onPress={() => handleUpdateDraftSubQty(comp.subRecipeId, 50)}
                          className="w-12 h-12 rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center"
                          accessibilityRole="button"
                          accessibilityLabel={`Увеличить ${comp.name}`}
                        >
                          <Plus size={14} color="#34302B" />
                        </Pressable>
                        <Pressable
                          onPress={() => handleRemoveDraftSub(comp.subRecipeId)}
                          className="w-12 h-12 rounded-xl bg-[#FFF5EC] border border-[#E8CBB5] items-center justify-center"
                          accessibilityRole="button"
                          accessibilityLabel={`Удалить ${comp.name}`}
                        >
                          <Trash2 size={14} color="#C4552D" />
                        </Pressable>
                      </View>
                    </View>
                  );
                })}

                <View>
                  <Text className="text-xs font-semibold text-[#34302B] mb-1">
                    Стоимость сырья (₽)
                  </Text>
                  <TextInput
                    testID="calculator-raw-cost-input"
                    value={rawCostInput}
                    onChangeText={(val) => {
                      setRawCostInput(val);
                      const parsed = Number.parseFloat(val.replace(',', '.'));
                      if (!Number.isNaN(parsed) && parsed >= 0) {
                        setLoadedRawIngredientsCost(roundCurrency(parsed));
                        setIsEditedDraft(true);
                      } else if (val.trim() === '') {
                        setLoadedRawIngredientsCost(0);
                      }
                    }}
                    keyboardType="numeric"
                    placeholder="Например: 850"
                    placeholderTextColor="#9CA3AF"
                    className="min-h-[48px] w-full rounded-xl border border-[rgba(88,80,72,0.2)] bg-white px-4 text-sm font-bold text-[#34302B]"
                  />
                </View>
              </View>
            </View>
          ) : (
            <View className="flex-row items-start justify-between gap-2">
              <View className="flex-1 mr-1">
                <Text className="text-lg font-bold text-[#34302B] font-display">{dessertName}</Text>
                <Text className="text-xs text-[#7F776E] mt-0.5 font-sans">{dessertSubtitle}</Text>
              </View>
              <View className="items-end gap-1.5 shrink-0" style={{ flexShrink: 0 }}>
                <View
                  className="rounded-full bg-[#FAF7F2] px-2.5 py-1 border border-[rgba(88,80,72,0.12)] shrink-0"
                  style={{ flexShrink: 0 }}
                >
                  <Text className="text-xs font-semibold text-[#526D4E] font-display">
                    {withNonBreakingRuble(`${profitResult.pricePerKgRub} ₽/кг`)}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {!isEditingCard && (
            <View className="flex-row gap-2 mt-3">
              <Pressable
                testID="calculator-edit-card-btn"
                onPress={() => {
                  triggerHaptic();
                  setIsEditingCard(true);
                }}
                accessibilityRole="button"
                accessibilityLabel="Редактировать параметры десерта"
                className="flex-1 min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.12)] flex-row items-center justify-center gap-1.5 active:scale-95"
              >
                <Edit3 size={15} color="#34302B" />
                <Text className="text-xs font-semibold text-[#34302B] font-display">
                  Редактировать
                </Text>
              </Pressable>
              <Pressable
                testID="calculator-new-dessert-btn"
                onPress={() => {
                  triggerHaptic();
                  resetToNewDessertMode();
                }}
                accessibilityRole="button"
                accessibilityLabel="Создать новый десерт с нуля"
                className="flex-1 min-h-[48px] px-3 rounded-xl bg-[#FFF5EC] border border-[#E8CBB5] flex-row items-center justify-center gap-1.5 active:scale-95"
              >
                <Plus size={15} color="#C4552D" />
                <Text className="text-xs font-semibold text-[#C4552D] font-display">
                  Новый десерт
                </Text>
              </Pressable>
            </View>
          )}

          {/* Кнопка быстрого выбора реального рецепта из каталога SQLite/Web */}
          <Pressable
            testID="calculator-catalog-picker-toggle"
            onPress={() => {
              void handleToggleCatalogPicker();
            }}
            accessibilityRole="button"
            accessibilityLabel="Выбрать рецепт из каталога"
            className="min-h-[48px] mt-3 px-3 rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.12)] flex-row items-center justify-between"
          >
            <View className="flex-row items-center gap-2">
              <Cake size={16} color="#C4552D" />
              <Text className="text-xs font-semibold text-[#34302B] font-display">
                {activeDessertId ? 'Загружен рецепт из каталога' : 'Загрузить рецепт из каталога'}
              </Text>
            </View>
            {isCatalogPickerOpen ? (
              <ChevronUp size={16} color="#7F776E" />
            ) : (
              <ChevronDown size={16} color="#7F776E" />
            )}
          </Pressable>

          {isCatalogPickerOpen && (
            <View className="mt-2 gap-1.5">
              {catalogDesserts.length === 0 ? (
                <Text className="text-xs text-[#7F776E] px-1 py-2 font-sans">
                  В каталоге пока нет сохранённых десертов
                </Text>
              ) : (
                catalogDesserts.map((item) => {
                  const isCurrent = activeDessertId === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      testID={`catalog-pick-${item.id}`}
                      onPress={() => {
                        void handleSelectCatalogDessert(item.id);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Выбрать десерт: ${item.name}`}
                      className={`min-h-[48px] px-3 py-2 rounded-xl border flex-row items-center justify-between ${
                        isCurrent
                          ? 'bg-[#C4552D] border-[#C4552D]'
                          : 'bg-white border-[rgba(88,80,72,0.12)]'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold font-display flex-1 mr-2 ${
                          isCurrent ? 'text-[#FCFBF9]' : 'text-[#34302B]'
                        }`}
                      >
                        {item.name}
                      </Text>
                      <Text
                        className={`text-xs font-semibold font-display ${
                          isCurrent ? 'text-[#FCFBF9]' : 'text-[#4E8657]'
                        }`}
                      >
                        {formatCurrency(item.recommendedSellingPriceRub, { decimals: 0 })}
                      </Text>
                    </Pressable>
                  );
                })
              )}
            </View>
          )}

          {/* Кнопка открытия экспресс-скейлера форм (Pan Scaler, VF-008) */}
          <Pressable
            testID="calculator-open-pan-scaler-btn"
            onPress={() => {
              triggerHaptic();
              router.push({
                pathname: '/pan-scaler',
                params: {
                  sourceDiameter: baseDiameterCm.toString(),
                  dessertId: activeDessertId ?? undefined,
                },
              });
            }}
            accessibilityRole="button"
            accessibilityLabel={`Пересчитать форму (текущий диаметр ${baseDiameterCm} см)`}
            className="min-h-[48px] mt-2 px-3 rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.12)] flex-row items-center justify-between active:scale-98"
          >
            <View className="flex-row items-center gap-2">
              <Scale size={16} color="#D97706" />
              <Text className="text-xs font-semibold text-[#34302B] font-display">
                Пересчет формы (Pan Scaler, d={baseDiameterCm}
                {NBSP}см)
              </Text>
            </View>
            <ArrowRight size={16} color="#7F776E" />
          </Pressable>

          {/* Состав заготовок рецепта (быстрый переход к настройке влаги кремов и начинок) */}
          {!isEditingCard && draftComponents.length > 0 && (
            <View
              testID="calculator-loaded-subrecipes"
              className="mt-2 rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.1)] p-2.5 gap-1.5"
            >
              <Text className="text-[11px] font-bold text-[#7F776E] uppercase">
                Заготовки в составе ({draftComponents.length}):
              </Text>
              {draftComponents.map((comp) => {
                const layerCost = computeDraftLayerCostRub(comp, bakeLossPct, trimLossPct);
                const lossLabel =
                  comp.category === 'sponge'
                    ? formatSubLayerLossSummary(comp.category, bakeLossPct, trimLossPct)
                    : formatSubLayerLossSummary(comp.category, comp.bakeLossPct, comp.trimLossPct);
                return (
                  <View
                    key={comp.subRecipeId}
                    className="flex-row items-center justify-between gap-2 bg-white rounded-lg px-2.5 py-1.5 border border-[rgba(88,80,72,0.08)]"
                  >
                    <View className="flex-1 mr-1">
                      <Text className="text-xs font-semibold text-[#34302B]" numberOfLines={1}>
                        {comp.name}
                      </Text>
                      <Text className="text-[11px] text-[#7F776E]">
                        {comp.quantityG} г · {formatCurrency(layerCost, { decimals: 2 })} ·{' '}
                        {lossLabel}
                      </Text>
                    </View>
                    <Pressable
                      testID={`edit-layer-subrecipe-${comp.subRecipeId}`}
                      onPress={() => {
                        triggerHaptic();
                        router.push({
                          pathname: '/(tabs)/desserts',
                          params: {
                            segment: 'prep',
                            editSubRecipeId: comp.subRecipeId,
                            returnDessertId: activeDessertId ?? undefined,
                            returnTab: 'calculator',
                            openToken: String(Date.now()),
                          },
                        });
                      }}
                      className="min-w-[48px] min-h-[48px] px-2.5 rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] flex-row items-center justify-center gap-1 active:scale-95"
                      accessibilityRole="button"
                      accessibilityLabel={`Настроить потери влаги для ${comp.name}`}
                    >
                      <Sliders size={14} color="#C4552D" />
                      <Text className="text-[11px] font-semibold text-[#C4552D]">Слой</Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}

          <View className="h-[1px] bg-[rgba(88,80,72,0.1)] my-3" />

          {/* Строки калькуляции */}
          <View className="space-y-2">
            <View className="flex-row justify-between items-baseline py-1 gap-2">
              <Text className="text-sm text-[#7F776E] flex-1 mr-2 font-sans">
                {bakeLossPct > 0 || trimLossPct > 0
                  ? `Сырье (с${NBSP}упёком${NBSP}${bakeLossPct}% и${NBSP}срезкой${NBSP}${trimLossPct}%):`
                  : draftComponents.some(
                        (c) => c.category !== 'sponge' && (c.bakeLossPct > 0 || c.trimLossPct > 0),
                      )
                    ? 'Сырье (потери учтены в заготовках):'
                    : `Сырье (с${NBSP}упёком${NBSP}${bakeLossPct}% и${NBSP}срезкой${NBSP}${trimLossPct}%):`}
              </Text>
              <View className="shrink-0" style={{ flexShrink: 0 }}>
                <Text className="text-sm font-semibold text-[#34302B] font-display">
                  {formatCurrency(effectiveRawIngredientsCost, { decimals: 2 })}
                </Text>
              </View>
            </View>

            <View className="flex-row justify-between items-baseline py-1 gap-2">
              <Text className="text-sm text-[#7F776E] flex-1 mr-2 font-sans">
                Упаковочный сет (коробка{NBSP}+{NBSP}лента):
              </Text>
              <View className="shrink-0" style={{ flexShrink: 0 }}>
                <Text className="text-sm font-semibold text-[#34302B] font-display">
                  {formatCurrency(packagingCost, { decimals: 2 })}
                </Text>
              </View>
            </View>

            {(customDecorCostRub > 0 || overheadCostRub > 0) && (
              <View className="flex-row justify-between items-baseline py-1 gap-2">
                <Text className="text-sm text-[#7F776E] flex-1 mr-2 font-sans">
                  Декор и{NBSP}накладные:
                </Text>
                <View className="shrink-0" style={{ flexShrink: 0 }}>
                  <Text className="text-sm font-semibold text-[#34302B] font-display">
                    {formatCurrency(customDecorCostRub + overheadCostRub, { decimals: 2 })}
                  </Text>
                </View>
              </View>
            )}

            <View className="flex-row justify-between items-baseline py-1 gap-2">
              <Text className="text-sm text-[#7F776E] flex-1 mr-2 font-sans">
                Работа ({laborHours}
                {NBSP}ч × {hourlyRate}
                {NBSP}₽/ч):
              </Text>
              <View className="shrink-0" style={{ flexShrink: 0 }}>
                <Text className="text-sm font-semibold text-[#34302B] font-display">
                  {formatCurrency(profitResult.laborCostRub, { decimals: 2 })}
                </Text>
              </View>
            </View>
          </View>

          <View className="h-[1px] bg-[rgba(88,80,72,0.1)] my-3" />

          {/* Итоги базовой себестоимости и розничной цены */}
          <View className="flex-row justify-between items-baseline py-1 gap-2">
            <Text className="text-base font-bold text-[#34302B] flex-1 mr-2 font-display">
              Себестоимость:
            </Text>
            <View className="shrink-0" style={{ flexShrink: 0 }}>
              <Text className="text-xl font-bold text-[#34302B] font-display">
                {formatCurrency(profitResult.totalBaseCostRub, { decimals: 2 })}
              </Text>
            </View>
          </View>

          <View className="flex-row justify-between items-baseline mt-1 gap-2">
            <Text className="text-base font-bold text-[#4E8657] flex-1 mr-2 font-display">
              Цена продажи (маржа{NBSP}
              {Math.round(targetMarginPct)}%):
            </Text>
            <View className="shrink-0" style={{ flexShrink: 0 }}>
              <Text className="text-2xl font-extrabold text-[#4E8657] font-display">
                {formatCurrency(profitResult.recommendedRetailPriceRub, { decimals: 2 })}
              </Text>
            </View>
          </View>

          {taxMode !== 'none' && (
            <View
              testID="npd-tax-included-row"
              className="flex-row justify-between items-baseline mt-1.5 pt-1.5 border-t border-[rgba(88,80,72,0.06)] gap-2"
            >
              <Text className="text-xs text-[#7F776E] flex-1 mr-2 font-sans">
                В{NBSP}том числе налог НПД ({profitResult.taxRatePercent}%):
              </Text>
              <View className="shrink-0" style={{ flexShrink: 0 }}>
                <Text className="text-xs font-semibold text-[#C4552D] font-display">
                  {formatCurrency(profitResult.taxAmountRub, { decimals: 2 })}
                </Text>
              </View>
            </View>
          )}
        </KitchenCard>

        {/* БЛОК 1: Кулинарные потери выпечки бисквита (VF-004, Контур 1) */}
        <KitchenLossSliders
          bakeLossPct={bakeLossPct}
          trimLossPct={trimLossPct}
          rawCostRub={slidersRawCostRub}
          rawBatchWeightGrams={slidersRawWeightG}
          category={subRecipeCategory}
          subtitle={slidersSubtitle}
          overrideDeltaRub={slidersOverrideDeltaRub}
          onBakeLossChange={setBakeLossPct}
          onTrimLossChange={setTrimLossPct}
          onSelectCategoryPreset={(cat, config) => {
            setSubRecipeCategory(cat);
            setBakeLossPct(config.bakeLossPct);
            setTrimLossPct(config.trimLossPct);
          }}
        />

        {/* БЛОК: Технологический допуск веса ручной работы (VF-007) */}
        <KitchenCard className="mb-4 bg-white/80 border border-[rgba(88,80,72,0.1)]">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2">
              <View className="w-8 h-8 rounded-lg bg-[#D97706]/10 items-center justify-center">
                <Scale size={18} color="#D97706" />
              </View>
              <Text className="text-base font-bold text-[#34302B] font-display">
                Допуск ручной работы (±буфер)
              </Text>
            </View>
            <View className="rounded-full bg-[#D97706]/15 px-2.5 py-0.5 border border-[#D97706]/30">
              <Text className="text-xs font-bold text-[#D97706] font-display">
                ±{weightBufferG}
                {NBSP}г
              </Text>
            </View>
          </View>

          <Text className="text-xs text-[#7F776E] mb-3 font-sans">
            Защита кондитера от претензий при погрешности на весах:
          </Text>

          {/* Чипы выбора допуска веса (тач-таргеты >= 48x48, единая линейка 10..200 г) */}
          <View className="flex-row flex-wrap gap-2">
            {WEIGHT_TOLERANCE_PRESETS.map((grams) => {
              const isSelected = weightBufferG === grams;
              const suffixLabel =
                grams === 10
                  ? ' (Пирожные)'
                  : grams === 50
                    ? ' (Бенто)'
                    : grams === 100
                      ? ' (Мини-торт)'
                      : grams === 150
                        ? ' (Стандарт)'
                        : grams === 200
                          ? ' (Ярусный)'
                          : '';
              return (
                <Pressable
                  key={grams}
                  testID={`weight-buffer-chip-${grams}`}
                  onPress={() => {
                    triggerHaptic();
                    setWeightBufferG(grams);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`Допуск веса ${grams} грамм${suffixLabel}`}
                  className={`min-h-[48px] flex-grow rounded-xl border items-center justify-center px-3 py-2 active:scale-95 ${
                    isSelected
                      ? 'bg-[#C4552D] border-[#C4552D]'
                      : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.12)]'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold font-display ${
                      isSelected ? 'text-[#FCFBF9]' : 'text-[#34302B]'
                    }`}
                  >
                    ±{grams}
                    {NBSP}г{suffixLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Информационный дисклеймер */}
          <View className="mt-3 p-2.5 rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.08)]">
            <Text className="text-[11px] text-[#7F776E] font-sans">
              ⚖️ {toleranceSummary.displayToleranceText} ({toleranceSummary.minWeightKg}–
              {toleranceSummary.maxWeightKg}
              {NBSP}кг)
            </Text>
            <Text className="text-[11px] text-[#526D4E] font-sans mt-0.5 font-medium">
              🛡️ Страховая масса сырья (+5%): {toleranceSummary.costEvaluationWeightKg}
              {NBSP}кг
            </Text>
          </View>
        </KitchenCard>

        {/* БЛОК 2: Пресеты упаковки и тары (VF-005) */}
        <PackagingBundleSelector
          presets={packagingPresets}
          selectedPresetId={selectedPresetId}
          activeItemIds={activePackagingItemIds}
          customItems={customPackagingItems}
          onSelectPreset={handleSelectPreset}
          onToggleItem={handleTogglePackagingItem}
          onAddCustomItem={handleAddCustomPackagingItem}
        />

        {/* БЛОК 3: Трудозатраты кондитера */}
        <KitchenCard className="mb-4 bg-white/80 border border-[rgba(88,80,72,0.1)]">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <View className="w-8 h-8 rounded-lg bg-[#34302B]/10 items-center justify-center">
                <Clock size={18} color="#34302B" />
              </View>
              <Text className="text-base font-bold text-[#34302B] font-display">
                Оплата времени работы
              </Text>
            </View>
            <Text className="text-sm font-bold text-[#34302B] font-display">
              {formatCurrency(profitResult.laborCostRub, { decimals: 0 })}
            </Text>
          </View>

          <View className="flex-row items-center justify-between bg-[#FAF7F2] p-3 rounded-xl border border-[rgba(88,80,72,0.08)]">
            <View>
              <Text className="text-xs text-[#7F776E] font-sans">Почасовая ставка шефа:</Text>
              <Text className="text-sm font-bold text-[#34302B] font-display mt-0.5">
                {withNonBreakingRuble(`${hourlyRate} ₽/час`)}
              </Text>
            </View>

            {/* Степпер часов работы с тач-таргетами >= 48x48 */}
            <View className="flex-row items-center gap-3">
              <Pressable
                onPress={() => {
                  triggerHaptic();
                  setLaborHours((prev) => Math.max(0.5, Number((prev - 0.5).toFixed(1))));
                }}
                accessibilityRole="button"
                accessibilityLabel="Уменьшить время работы на 30 минут"
                className="w-12 h-12 rounded-xl bg-white border border-[rgba(88,80,72,0.15)] items-center justify-center shadow-sm active:scale-90"
              >
                <Minus size={18} color="#34302B" />
              </Pressable>

              <Text className="text-base font-extrabold text-[#34302B] font-display min-w-[50px] text-center">
                {laborHours}
                {NBSP}ч
              </Text>

              <Pressable
                onPress={() => {
                  triggerHaptic();
                  setLaborHours((prev) => Math.min(24, Number((prev + 0.5).toFixed(1))));
                }}
                accessibilityRole="button"
                accessibilityLabel="Увеличить время работы на 30 минут"
                className="w-12 h-12 rounded-xl bg-white border border-[rgba(88,80,72,0.15)] items-center justify-center shadow-sm active:scale-90"
              >
                <Plus size={18} color="#34302B" />
              </Pressable>
            </View>
          </View>
        </KitchenCard>

        {/* БЛОК 4: Маржа и налог самозанятого (VF-006) */}
        <KitchenCard className="mb-4 bg-white/80 border border-[rgba(88,80,72,0.1)]">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <View className="w-8 h-8 rounded-lg bg-[#4E8657]/10 items-center justify-center">
                <TrendingUp size={18} color="#4E8657" />
              </View>
              <Text className="text-base font-bold text-[#34302B] font-display">
                Целевая маржа и налог НПД
              </Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <Pressable
                testID="margin-decrement-btn"
                onPress={() => {
                  const next = Math.max(20, Math.round(displayMarginPct) - 1);
                  setDisplayMarginPct(next);
                  setTargetMarginPct(next);
                  triggerHaptic();
                }}
                accessibilityRole="button"
                accessibilityLabel="Уменьшить маржу на 1%"
                hitSlop={8}
                className="w-8 h-8 rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
              >
                <Minus size={14} color="#34302B" />
              </Pressable>
              <View className="rounded-full bg-[#4E8657]/15 px-2.5 py-0.5 border border-[#4E8657]/30 min-w-[46px] items-center">
                <Text
                  testID="margin-badge"
                  className="text-xs font-bold text-[#4E8657] font-display"
                >
                  {Math.round(displayMarginPct)}%
                </Text>
              </View>
              <Pressable
                testID="margin-increment-btn"
                onPress={() => {
                  const next = Math.min(80, Math.round(displayMarginPct) + 1);
                  setDisplayMarginPct(next);
                  setTargetMarginPct(next);
                  triggerHaptic();
                }}
                accessibilityRole="button"
                accessibilityLabel="Увеличить маржу на 1%"
                hitSlop={8}
                className="w-8 h-8 rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
              >
                <Plus size={14} color="#34302B" />
              </Pressable>
            </View>
          </View>

          {/* Слайдер целевой маржи (20% .. 80%) */}
          <View className="mb-4">
            <View className="flex-row justify-between items-center mb-1">
              <Text className="text-xs font-medium text-[#7F776E] font-sans">
                Слайдер маржинальности
              </Text>
              <Text className="text-xs text-[#7F776E] font-sans">Рекомендовано: 40%–60%</Text>
            </View>
            <Slider
              testID="margin-slider"
              minimumValue={20}
              maximumValue={80}
              step={1}
              value={targetMarginPct}
              onValueChange={(val) => {
                setDisplayMarginPct(Math.round(val));
              }}
              onSlidingComplete={(val) => {
                const rounded = Math.round(val);
                setDisplayMarginPct(rounded);
                setTargetMarginPct(rounded);
                triggerHaptic();
              }}
              minimumTrackTintColor="#4E8657"
              maximumTrackTintColor="rgba(88,80,72,0.15)"
              thumbTintColor="#4E8657"
              accessibilityLabel="Слайдер целевой маржи"
              accessibilityRole="adjustable"
            />
          </View>

          {/* Переключатель налога НПД */}
          <View className="space-y-1.5">
            <Text className="text-xs font-medium text-[#7F776E] font-sans mb-1">
              Налоговый режим (приложение «Мой налог»):
            </Text>
            {(() => {
              const primaryTaxRate = defaultNpdRate;
              const alternateTaxRate = Math.abs(defaultNpdRate - 6.0) < 0.01 ? 4.0 : 6.0;
              const primaryTaxLabel =
                primaryTaxRate === 4.0 ? 'Физлица 4%' : `Ставка ${primaryTaxRate}%`;
              const alternateTaxLabel = primaryTaxRate === 6.0 ? 'Физлица 4%' : 'Юрлица 6%';
              return (
                <View className="flex-row gap-2">
                  <Pressable
                    testID="tax-mode-settings-chip"
                    onPress={() => {
                      triggerHaptic();
                      setTaxMode('settings');
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Ставка налога ${primaryTaxRate}%`}
                    className={`flex-1 min-h-[48px] rounded-xl border items-center justify-center p-2 active:scale-95 ${
                      taxMode === 'settings'
                        ? 'bg-[#526D4E] border-[#526D4E]'
                        : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.15)]'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold font-display ${
                        taxMode === 'settings' ? 'text-white' : 'text-[#34302B]'
                      }`}
                    >
                      {primaryTaxLabel}
                    </Text>
                  </Pressable>

                  <Pressable
                    testID="tax-mode-b2b-chip"
                    onPress={() => {
                      triggerHaptic();
                      setTaxMode('b2b');
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Ставка налога ${alternateTaxRate}%`}
                    className={`flex-1 min-h-[48px] rounded-xl border items-center justify-center p-2 active:scale-95 ${
                      taxMode === 'b2b'
                        ? 'bg-[#526D4E] border-[#526D4E]'
                        : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.15)]'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold font-display ${
                        taxMode === 'b2b' ? 'text-white' : 'text-[#34302B]'
                      }`}
                    >
                      {alternateTaxLabel}
                    </Text>
                  </Pressable>

                  <Pressable
                    testID="tax-mode-none-chip"
                    onPress={() => {
                      triggerHaptic();
                      setTaxMode('none');
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Без налога 0%"
                    className={`flex-1 min-h-[48px] rounded-xl border items-center justify-center p-2 active:scale-95 ${
                      taxMode === 'none'
                        ? 'bg-[#7F776E] border-[#7F776E]'
                        : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.15)]'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold font-display ${
                        taxMode === 'none' ? 'text-white' : 'text-[#34302B]'
                      }`}
                    >
                      Без налога
                    </Text>
                  </Pressable>
                </View>
              );
            })()}
          </View>
        </KitchenCard>

        {/* Кнопка открытия карточки десерта */}
        {activeDessertId ? (
          <View className="mb-2">
            <KitchenButton
              title="Открыть карточку десерта"
              variant="secondary"
              size="large"
              icon={<ArrowRight color="#34302B" size={20} />}
              onPress={() => router.push(`/dessert/${activeDessertId}`)}
            />
          </View>
        ) : null}
      </ScrollView>

      {/* Плавающее уведомление о сохранении / ошибке (всегда видно поверх скролла над футером) */}
      {(saveToast || saveErrorToast) && (
        <View
          testID="calculator-save-toast"
          accessibilityLiveRegion="polite"
          className={`absolute left-0 right-0 z-40 rounded-xl p-3 border flex-row items-center gap-2 shadow-lg ${
            saveErrorToast ? 'bg-[#FFF5EC] border-[#C4552D]/40' : 'bg-[#CAE6CF] border-[#4E8657]/40'
          }`}
          style={{ bottom: 184, zIndex: 40 }}
        >
          {saveErrorToast ? (
            <AlertTriangle size={18} color="#9A3F1F" />
          ) : (
            <Check size={18} color="#2A5932" />
          )}
          <Text
            className={`text-xs font-semibold font-sans flex-1 ${
              saveErrorToast ? 'text-[#9A3F1F]' : 'text-[#2A5932]'
            }`}
          >
            {saveErrorToast ?? saveToast}
          </Text>
        </View>
      )}

      {/* ЗАКРЕПЛЕННЫЙ НИЖНИЙ БЛОК (Sticky Footer, VF-006) */}
      <StickyProfitFooter
        netPocketIncomeRub={profitResult.netPocketIncomeRub}
        recommendedRetailPriceRub={profitResult.recommendedRetailPriceRub}
        isSaving={isSaving}
        saveLabel={justSaved ? 'Сохранено ✓' : 'Сохранить'}
        showQuoteButton={!(activeSubRecipeId && !activeDessertId)}
        onSave={() => {
          void handleSaveCalculation();
        }}
        onCreateQuote={() => {
          triggerHaptic();
          const targetId =
            routeOrderId ?? (activeDessertId ? `dessert-${activeDessertId}` : 'order-draft');
          router.push({
            pathname: '/quote/[orderId]',
            params: {
              orderId: targetId,
              weightBufferG: String(weightBufferG),
              baseWeightKg: String(baseWeightKg),
              diameterCm: String(baseDiameterCm),
              agreedPrice: String(profitResult.recommendedRetailPriceRub),
              ...(dessertName.trim() ? { dessertTitle: dessertName.trim() } : {}),
            },
          });
        }}
      />
    </KitchenScreen>
  );
}

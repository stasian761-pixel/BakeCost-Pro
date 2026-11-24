import {
  type DessertDetailsView,
  type DessertRecord,
  getCatalogDesserts,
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
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Cake,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Minus,
  Plus,
  Save,
  Scale,
  TrendingUp,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';

const DEFAULT_TEMPLATE_DESSERT = {
  name: `Торт Сникерс (2.0${NBSP}кг, d=18${NBSP}см)`,
  subtitle: 'Арахисовый бисквит, соленая карамель, крем-чиз',
  baseRawIngredientsCost: 780.5,
  baseRawWeightG: 700,
  baseWeightKg: 2.0,
  baseDiameterCm: 18.0,
};

function resolveTaxMode(ratePercent: number): 'b2c' | 'b2b' | 'none' {
  if (ratePercent >= 6.0) return 'b2b';
  if (ratePercent <= 0.0) return 'none';
  return 'b2c';
}

function taxRateFromMode(mode: 'b2c' | 'b2b' | 'none'): number {
  if (mode === 'b2b') return 6.0;
  if (mode === 'none') return 0.0;
  return 4.0;
}

export default function CalculatorScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    dessertId?: string;
    orderId?: string;
    subRecipeId?: string;
    scaledDiameter?: string;
    scaledRatio?: string;
  }>();
  const routeDessertId = typeof params.dessertId === 'string' ? params.dessertId : undefined;
  const routeOrderId = typeof params.orderId === 'string' ? params.orderId : undefined;
  const routeSubRecipeId = typeof params.subRecipeId === 'string' ? params.subRecipeId : undefined;

  // Настройки пекарни из SQLite/Zustand
  const settings = useBakerySettingsStore((state) => state.settings);
  const hourlyRate = settings?.laborHourlyRateRub ?? 450.0;
  const defaultNpdRate = settings?.defaultTaxRatePercent ?? 4.0;

  // 0. Метаданные загруженного десерта или шаблона (VF-006 / Task 08)
  const [activeDessertId, setActiveDessertId] = useState<string | null>(null);
  const [dessertName, setDessertName] = useState<string>(DEFAULT_TEMPLATE_DESSERT.name);
  const [dessertSubtitle, setDessertSubtitle] = useState<string>(DEFAULT_TEMPLATE_DESSERT.subtitle);
  const [dessertCategory, setDessertCategory] = useState<DessertRecord['category']>('cake');
  const [baseWeightKg, setBaseWeightKg] = useState<number>(DEFAULT_TEMPLATE_DESSERT.baseWeightKg);
  const [weightBufferG, setWeightBufferG] = useState<number>(DEFAULT_WEIGHT_TOLERANCE_GRAMS);
  const [baseDiameterCm, setBaseDiameterCm] = useState<number>(
    DEFAULT_TEMPLATE_DESSERT.baseDiameterCm,
  );
  const [loadedRawIngredientsCost, setLoadedRawIngredientsCost] = useState<number>(
    DEFAULT_TEMPLATE_DESSERT.baseRawIngredientsCost,
  );
  const [customDecorCostRub, setCustomDecorCostRub] = useState<number>(0);
  const [overheadCostRub, setOverheadCostRub] = useState<number>(0);

  // Каталог рецептов для быстрого переключения прямо в калькуляторе
  const [isCatalogPickerOpen, setIsCatalogPickerOpen] = useState<boolean>(false);
  const [catalogDesserts, setCatalogDesserts] = useState<DessertRecord[]>([]);

  // 1. Состояние потерь выпечки и привязанного полуфабриката (VF-004)
  const [activeSubRecipeId, setActiveSubRecipeId] = useState<string | null>(null);
  const [subRecipeCategory, setSubRecipeCategory] = useState<SubRecipeCategory>('sponge');
  const [bakeLossPct, setBakeLossPct] = useState<number>(DEFAULT_BISCUIT_LOSS_CONFIG.bakeLossPct);
  const [trimLossPct, setTrimLossPct] = useState<number>(DEFAULT_BISCUIT_LOSS_CONFIG.trimLossPct);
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
  const [targetMarginPct, setTargetMarginPct] = useState<number>(50.0);
  const [displayMarginPct, setDisplayMarginPct] = useState<number>(50.0);
  const [taxMode, setTaxMode] = useState<'b2c' | 'b2b' | 'none'>(resolveTaxMode(defaultNpdRate));

  useEffect(() => {
    setDisplayMarginPct(targetMarginPct);
  }, [targetMarginPct]);

  const applyDessertDetails = useCallback(
    (details: DessertDetailsView, presetsList: readonly PackagingBundlePreset[]) => {
      const { dessert, components, rawIngredientsCostRub, primarySubRecipe } = details;
      setActiveDessertId(dessert.id);
      setDessertName(dessert.name);
      setDessertSubtitle(dessert.flavorDescription ?? 'Рецепт из каталога');
      setDessertCategory(dessert.category);
      setBaseWeightKg(dessert.baseWeightKg);
      setWeightBufferG(dessert.weightBufferG ?? getDefaultToleranceForCategory(dessert.category));
      setBaseDiameterCm(dessert.baseDiameterCm ?? 18);
      setLoadedRawIngredientsCost(rawIngredientsCostRub);
      setCustomDecorCostRub(dessert.customDecorCostRub);
      setOverheadCostRub(dessert.overheadCostRub);
      setLaborHours(dessert.laborHours);
      setTargetMarginPct(dessert.targetMarginPercent);
      setTaxMode(resolveTaxMode(dessert.taxRatePercent));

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

      if (primarySubRecipe) {
        const rawBatchWeightG = Math.round(
          inferRawBatchWeightFromNetOutput(
            primarySubRecipe.outputNetWeightG,
            primarySubRecipe.bakeLossPct,
            primarySubRecipe.trimLossPct,
          ),
        );
        const linkedComps = components.filter((c) => c.subRecipeId === primarySubRecipe.id);
        const qtyUsedInDessertG = linkedComps.reduce((sum, c) => sum + c.quantityGOrUnits, 0);
        const loadedContributionRub = roundCurrency(
          linkedComps.reduce((sum, c) => sum + c.computedCostRub, 0),
        );

        setActiveSubRecipeId(primarySubRecipe.id);
        setSubRecipeCategory(primarySubRecipe.category);
        setBakeLossPct(primarySubRecipe.bakeLossPct);
        setTrimLossPct(primarySubRecipe.trimLossPct);
        setInitialSubLoss({
          bake: primarySubRecipe.bakeLossPct,
          trim: primarySubRecipe.trimLossPct,
          batchCostRub: primarySubRecipe.computedCostRub,
          rawBatchWeightG,
          qtyUsedInDessertG,
          loadedContributionRub,
        });
      } else {
        setActiveSubRecipeId(null);
        setInitialSubLoss(null);
      }
    },
    [],
  );

  // Синхронизация цен упаковки с таблицей ingredients Кладовой + загрузка десерта/полуфабриката по route params
  useEffect(() => {
    let mounted = true;

    async function hydrateCalculator() {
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

      if (routeDessertId) {
        const details = await getDessertDetailsById(routeDessertId);
        if (mounted && details) {
          applyDessertDetails(details, currentPresets);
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
              }
              return;
            }
          }
          setDessertName(found.order.dessertTitleSnapshot ?? found.dessertName);
          if (found.order.cakeWeightKg) {
            setBaseWeightKg(found.order.cakeWeightKg);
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
          setActiveDessertId(null);
          setActiveSubRecipeId(sub.id);
          setSubRecipeCategory(sub.category);
          setBakeLossPct(sub.bakeLossPct);
          setTrimLossPct(sub.trimLossPct);
          setDessertName(sub.name);
          setDessertSubtitle('Режим настройки кулинарных потерь заготовки');
          setLoadedRawIngredientsCost(sub.computedCostRub);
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
    };
  }, [routeDessertId, routeOrderId, routeSubRecipeId, applyDessertDetails]);

  // Обработка параметров масштабирования формы из Pan Scaler (VF-008)
  useEffect(() => {
    if (params.scaledDiameter && params.scaledRatio) {
      const newD = Number.parseFloat(params.scaledDiameter);
      const ratio = Number.parseFloat(params.scaledRatio);
      if (!Number.isNaN(newD) && !Number.isNaN(ratio) && ratio > 0) {
        setBaseDiameterCm(newD);
        setBaseWeightKg((prev) => Number((prev * ratio).toFixed(2)));
        setLoadedRawIngredientsCost((prev) => roundCurrency(prev * ratio));
        setSaveToast(`Форма масштабирована до ${newD} см (K = ${ratio})`);
        toastTimerRef.current = setTimeout(() => {
          setSaveToast(null);
          toastTimerRef.current = null;
        }, 3000);
      }
    }
  }, [params.scaledDiameter, params.scaledRatio]);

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

  // Пересчёт стоимости сырья с учётом живого изменения потерь активного полуфабриката
  const effectiveRawIngredientsCost = useMemo(() => {
    if (!initialSubLoss) {
      return loadedRawIngredientsCost;
    }
    if (bakeLossPct === initialSubLoss.bake && trimLossPct === initialSubLoss.trim) {
      return loadedRawIngredientsCost;
    }
    const updatedLoss = computeCulinaryLosses(
      initialSubLoss.batchCostRub,
      initialSubLoss.rawBatchWeightG,
      { bakeLossPct, trimLossPct },
    );
    const liveContribution = activeDessertId
      ? roundCurrency((updatedLoss.costPer100gRub / 100) * initialSubLoss.qtyUsedInDessertG)
      : updatedLoss.netCostRub;
    const otherLayersCost = roundCurrency(
      Math.max(0, loadedRawIngredientsCost - initialSubLoss.loadedContributionRub),
    );
    return roundCurrency(otherLayersCost + liveContribution);
  }, [activeDessertId, initialSubLoss, loadedRawIngredientsCost, bakeLossPct, trimLossPct]);

  const slidersRawCostRub = initialSubLoss ? initialSubLoss.batchCostRub : loadedRawIngredientsCost;
  const slidersRawWeightG = initialSubLoss
    ? initialSubLoss.rawBatchWeightG
    : DEFAULT_TEMPLATE_DESSERT.baseRawWeightG;

  // Расчет финансовой модели десерта и симулятора прибыли (VF-006)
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
        isB2BClient: taxMode === 'b2b',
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

    try {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }

      if (activeDessertId) {
        const saved = await saveDessertCalculation({
          dessertId: activeDessertId,
          name: dessertName,
          category: dessertCategory,
          flavorDescription: dessertSubtitle,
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
          taxRatePercent: taxRateFromMode(taxMode),
          subRecipeLossUpdate: activeSubRecipeId
            ? {
                subRecipeId: activeSubRecipeId,
                bakeLossPct,
                trimLossPct,
                category: subRecipeCategory,
              }
            : null,
        });
        setLoadedRawIngredientsCost(
          roundCurrency(
            Math.max(
              0,
              saved.calculatedCostPriceRub -
                saved.packagingCostRub -
                saved.customDecorCostRub -
                saved.laborCostRub -
                saved.overheadCostRub,
            ),
          ),
        );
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

      setSaveToast('Расчет десерта успешно сохранен!');
      toastTimerRef.current = setTimeout(() => {
        setSaveToast(null);
        toastTimerRef.current = null;
      }, 3000);

      // Сохраняем черновик в localStorage для Web
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        try {
          const savedCalc = {
            activeDessertId,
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
              Расчет себестоимости
            </Text>
            <Text className="text-xl font-bold text-[#34302B] font-display">
              Калькулятор десерта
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

        {/* Сводная карточка десерта */}
        <KitchenCard className="mb-4 bg-white/85 shadow-sm border border-[rgba(88,80,72,0.1)]">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-2">
              <Text className="text-lg font-bold text-[#34302B] font-display">{dessertName}</Text>
              <Text className="text-xs text-[#7F776E] mt-0.5 font-sans">{dessertSubtitle}</Text>
            </View>
            <View
              className="rounded-full bg-[#FAF7F2] px-2.5 py-1 border border-[rgba(88,80,72,0.12)] shrink-0"
              style={{ flexShrink: 0 }}
            >
              <Text className="text-xs font-semibold text-[#526D4E] font-display">
                {withNonBreakingRuble(`${profitResult.pricePerKgRub} ₽/кг`)}
              </Text>
            </View>
          </View>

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

          <View className="h-[1px] bg-[rgba(88,80,72,0.1)] my-3" />

          {/* Строки калькуляции */}
          <View className="space-y-2">
            <View className="flex-row justify-between items-baseline py-1 gap-2">
              <Text className="text-sm text-[#7F776E] flex-1 mr-2 font-sans">
                Сырье (с{NBSP}упёком{NBSP}
                {bakeLossPct}% и{NBSP}срезкой{NBSP}
                {trimLossPct}%):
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

            {taxMode !== 'none' && (
              <View className="flex-row justify-between items-baseline py-1 gap-2">
                <Text className="text-sm text-[#7F776E] flex-1 mr-2 font-sans">
                  Налог НПД ({profitResult.taxRatePercent}%):
                </Text>
                <View className="shrink-0" style={{ flexShrink: 0 }}>
                  <Text className="text-sm font-semibold text-[#C4552D] font-display">
                    {formatCurrency(profitResult.taxAmountRub, { decimals: 2 })}
                  </Text>
                </View>
              </View>
            )}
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
        </KitchenCard>

        {/* БЛОК 1: Кулинарные потери выпечки (VF-004) */}
        <KitchenLossSliders
          bakeLossPct={bakeLossPct}
          trimLossPct={trimLossPct}
          rawCostRub={slidersRawCostRub}
          rawBatchWeightGrams={slidersRawWeightG}
          category={subRecipeCategory}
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

          {/* Чипы выбора допуска веса (тач-таргеты >= 48x48) */}
          <View className="flex-row gap-2">
            {dessertCategory === 'bento' ? (
              <Pressable
                testID="weight-buffer-chip-50"
                onPress={() => {
                  triggerHaptic();
                  setWeightBufferG(50);
                }}
                accessibilityRole="button"
                accessibilityLabel="Допуск веса 50 грамм для бенто"
                className={`flex-1 min-h-[48px] rounded-xl border items-center justify-center px-3 py-2 ${
                  weightBufferG === 50
                    ? 'bg-[#C4552D] border-[#C4552D]'
                    : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.12)]'
                }`}
              >
                <Text
                  className={`text-xs font-bold font-display ${
                    weightBufferG === 50 ? 'text-[#FCFBF9]' : 'text-[#34302B]'
                  }`}
                >
                  ±50{NBSP}г (Бенто)
                </Text>
              </Pressable>
            ) : (
              <>
                <Pressable
                  testID="weight-buffer-chip-100"
                  onPress={() => {
                    triggerHaptic();
                    setWeightBufferG(100);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Допуск веса 100 грамм"
                  className={`flex-1 min-h-[48px] rounded-xl border items-center justify-center px-2 py-2 ${
                    weightBufferG === 100
                      ? 'bg-[#C4552D] border-[#C4552D]'
                      : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.12)]'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold font-display ${
                      weightBufferG === 100 ? 'text-[#FCFBF9]' : 'text-[#34302B]'
                    }`}
                  >
                    ±100{NBSP}г
                  </Text>
                </Pressable>

                <Pressable
                  testID="weight-buffer-chip-150"
                  onPress={() => {
                    triggerHaptic();
                    setWeightBufferG(150);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Допуск веса 150 грамм стандарт"
                  className={`flex-1 min-h-[48px] rounded-xl border items-center justify-center px-2 py-2 ${
                    weightBufferG === 150
                      ? 'bg-[#C4552D] border-[#C4552D]'
                      : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.12)]'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold font-display ${
                      weightBufferG === 150 ? 'text-[#FCFBF9]' : 'text-[#34302B]'
                    }`}
                  >
                    ±150{NBSP}г (Стандарт)
                  </Text>
                </Pressable>

                <Pressable
                  testID="weight-buffer-chip-200"
                  onPress={() => {
                    triggerHaptic();
                    setWeightBufferG(200);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Допуск веса 200 грамм ярусный"
                  className={`flex-1 min-h-[48px] rounded-xl border items-center justify-center px-2 py-2 ${
                    weightBufferG === 200
                      ? 'bg-[#C4552D] border-[#C4552D]'
                      : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.12)]'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold font-display ${
                      weightBufferG === 200 ? 'text-[#FCFBF9]' : 'text-[#34302B]'
                    }`}
                  >
                    ±200{NBSP}г (Ярусный)
                  </Text>
                </Pressable>
              </>
            )}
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
                <Text testID="margin-badge" className="text-xs font-bold text-[#4E8657] font-display">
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
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => {
                  triggerHaptic();
                  setTaxMode('b2c');
                }}
                accessibilityRole="button"
                accessibilityLabel="Налог НПД для физлиц 4%"
                className={`flex-1 min-h-[48px] rounded-xl border items-center justify-center p-2 active:scale-95 ${
                  taxMode === 'b2c'
                    ? 'bg-[#526D4E] border-[#526D4E]'
                    : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.15)]'
                }`}
              >
                <Text
                  className={`text-xs font-bold font-display ${
                    taxMode === 'b2c' ? 'text-white' : 'text-[#34302B]'
                  }`}
                >
                  Физлица 4%
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  triggerHaptic();
                  setTaxMode('b2b');
                }}
                accessibilityRole="button"
                accessibilityLabel="Налог НПД для юрлиц 6%"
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
                  Юрлица 6%
                </Text>
              </Pressable>

              <Pressable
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
          router.push(
            `/quote/${routeOrderId ?? (activeDessertId ? `dessert-${activeDessertId}` : 'order-draft')}`,
          );
        }}
      />
    </KitchenScreen>
  );
}

import {
  type DessertRecord,
  type DessertScalingBundle,
  getCatalogDesserts,
  getDessertScalingBundle,
} from '@/core/repositories/desserts-repository';
import {
  type EggCategory,
  STANDARD_DIAMETER_PRESETS,
  computeScaledDessertFinancials,
} from '@/core/services/pan-scaler';
import { usePanScalerStore } from '@/core/store/pan-scaler-store';
import { KitchenButton, KitchenCard, KitchenScreen } from '@/ui';
import { NBSP, formatCurrency } from '@/utils/currency';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  Cake,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Copy,
  Egg,
  Info,
  Scale,
  Sparkles,
  Square,
  Zap,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, Text, View } from 'react-native';

export default function PanScalerModal() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    sourceDiameter?: string;
    dessertId?: string;
    voiceSaveMode?: string;
  }>();
  const routeDessertId = typeof params.dessertId === 'string' ? params.dessertId : undefined;

  const {
    sourceShape,
    sourceD,
    targetShape,
    targetD,
    eggCategory,
    eggDisplayMode,
    activeDessertId,
    summary,
    scaledItems,
    totalOriginalWeightG,
    totalScaledWeightG,
    setSourceDiameter,
    setTargetDiameter,
    setSourceShape,
    setTargetShape,
    setEggCategory,
    setEggDisplayMode,
    loadRecipeForScaling,
  } = usePanScalerStore();

  const [catalogDesserts, setCatalogDesserts] = useState<DessertRecord[]>([]);
  const [selectedBundle, setSelectedBundle] = useState<DessertScalingBundle | null>(null);
  const [isDessertPickerOpen, setIsDessertPickerOpen] = useState<boolean>(!routeDessertId);
  const [pickerWarning, setPickerWarning] = useState<string | null>(null);
  const [copyToast, setCopyToast] = useState<string | null>(null);
  const [isApplied, setIsApplied] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [voiceSaveMode, setVoiceSaveMode] = useState<'preview' | 'save' | null>(null);

  useEffect(() => {
    if (params.voiceSaveMode === 'preview' || params.voiceSaveMode === 'save') {
      setVoiceSaveMode(params.voiceSaveMode);
      if (typeof router.setParams === 'function') {
        router.setParams({ voiceSaveMode: undefined });
      }
    }
  }, [params.voiceSaveMode, router]);

  const handleSelectDessert = useCallback(
    async (dessertId: string) => {
      try {
        const bundle = await getDessertScalingBundle(dessertId);
        if (bundle) {
          setSelectedBundle(bundle);
          setPickerWarning(null);
          setIsDessertPickerOpen(false);
          const initialD = bundle.dessert.baseDiameterCm ?? 18;
          loadRecipeForScaling(bundle.recipeItems, bundle.dessert.id, initialD);
        }
      } catch (err) {
        console.warn('[PanScalerModal] Ошибка загрузки десерта:', err);
      }
    },
    [loadRecipeForScaling],
  );

  // Загрузка списка десертов из базы и выбранного десерта по params.dessertId
  useEffect(() => {
    let mounted = true;

    async function hydrateDesserts() {
      try {
        const list = await getCatalogDesserts();
        if (!mounted) return;
        setCatalogDesserts(list);

        if (routeDessertId) {
          await handleSelectDessert(routeDessertId);
        } else if (params.sourceDiameter) {
          const parsedD = Number.parseFloat(params.sourceDiameter);
          if (!Number.isNaN(parsedD) && parsedD >= 5 && parsedD <= 100) {
            setSourceDiameter(parsedD);
          }
        }
      } catch (err) {
        console.warn('[PanScalerModal] Ошибка загрузки каталога:', err);
      }
    }

    void hydrateDesserts();

    return () => {
      mounted = false;
    };
  }, [routeDessertId, params.sourceDiameter, setSourceDiameter, handleSelectDessert]);

  const scaledFinancials = useMemo(() => {
    if (!selectedBundle) return null;
    const d = selectedBundle.dessert;
    return computeScaledDessertFinancials({
      baseWeightKg: d.baseWeightKg,
      rawIngredientsCostRub: selectedBundle.rawIngredientsCostRub,
      packagingCostRub: d.packagingCostRub,
      customDecorCostRub: d.customDecorCostRub,
      laborCostRub: d.laborCostRub,
      overheadCostRub: d.overheadCostRub,
      targetMarginPercent: d.targetMarginPercent,
      taxRatePercent: d.taxRatePercent,
      currentSellingPriceRub: d.recommendedSellingPriceRub,
      ratio: summary.ratio,
    });
  }, [selectedBundle, summary.ratio]);

  const triggerLightHaptic = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const triggerSuccessHaptic = () => {
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  // Копирование пересчитанного списка ингредиентов
  const handleCopyList = async () => {
    triggerLightHaptic();
    const titlePrefix = selectedBundle ? `${selectedBundle.dessert.name} — ` : '';
    const header = `📋 ${titlePrefix}Рецепт для формы ${targetD}${NBSP}см (K = ${summary.ratio}):\n`;
    const rows = scaledItems
      .map((item) => {
        if (item.isEgg && eggDisplayMode === 'melange' && item.eggRecommendation) {
          return `• ${item.name}: ${item.eggRecommendation.melangeGrams}${NBSP}г меланжа`;
        }
        if (item.isEgg && item.eggRecommendation) {
          const extra =
            item.eggRecommendation.extraFlourGrams > 0
              ? ` (+${item.eggRecommendation.extraFlourGrams} г муки)`
              : '';
          return `• ${item.name}: ${item.scaledQuantity}${NBSP}шт${extra}`;
        }
        return `• ${item.name}: ${item.scaledQuantity}${NBSP}${item.unit}`;
      })
      .join('\n');

    const priceLine =
      selectedBundle && scaledFinancials
        ? `\nВес торта: ~${scaledFinancials.scaledWeightKg}${NBSP}кг · Ориент. цена: ${formatCurrency(scaledFinancials.scaledSellingPriceRub, { decimals: 0 })}`
        : '';
    const fullText = `${header}${rows}\nИтоговая масса замеса: ~${totalScaledWeightG}${NBSP}г${priceLine}`;

    setCopyToast('Список ингредиентов скопирован!');
    setIsCopied(true);
    setTimeout(() => {
      setCopyToast(null);
      setIsCopied(false);
    }, 2500);

    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.navigator?.clipboard) {
      try {
        await window.navigator.clipboard.writeText(fullText);
        return;
      } catch {
        // Fallback to share
      }
    }

    try {
      await Share.share({ message: fullText });
    } catch {
      // Ignore
    }
  };

  // Применить пересчет к выбранному десерту в калькуляторе
  const handleApplyToDessert = () => {
    const resolvedDessertId = routeDessertId ?? selectedBundle?.dessert.id ?? activeDessertId;

    if (!resolvedDessertId && catalogDesserts.length > 0) {
      triggerLightHaptic();
      setIsDessertPickerOpen(true);
      setPickerWarning('Сначала выберите десерт из базы, к которому применить пересчет');
      return;
    }

    setIsApplied(true);
    triggerSuccessHaptic();
    router.push({
      pathname: '/(tabs)/calculator',
      params: {
        scaledDiameter: targetD.toString(),
        scaledRatio: summary.ratio.toString(),
        ...(resolvedDessertId ? { dessertId: resolvedDessertId } : { mode: 'new' }),
        ...(voiceSaveMode ? { voiceSaveMode } : {}),
      },
    });
  };

  return (
    <KitchenScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={{ width: '100%' }}
        contentContainerStyle={{ paddingBottom: 64, width: '100%' }}
      >
        {/* Заголовок модального окна */}
        <View className="flex-row items-center justify-between mb-3 pt-1">
          <Pressable
            testID="pan-scaler-close-btn"
            onPress={() => {
              triggerLightHaptic();
              if (typeof router.canGoBack === 'function' && router.canGoBack()) {
                router.back();
              } else {
                router.replace('/(tabs)/calculator');
              }
            }}
            accessibilityRole="button"
            accessibilityLabel="Закрыть пересчет формы"
            className="w-12 h-12 rounded-xl bg-white/85 border border-[rgba(88,80,72,0.15)] items-center justify-center shadow-sm active:scale-95"
          >
            <ArrowLeft size={20} color="#34302B" />
          </Pressable>

          <View className="flex-1 px-3">
            <Text className="text-[11px] font-semibold text-[#C4552D] uppercase tracking-wider font-display">
              Экспресс-скейлер форм
            </Text>
            <Text className="text-xl font-bold text-[#34302B] font-display">Пересчет формы</Text>
          </View>
        </View>

        {/* 0. Выбор десерта из базы для пересчета стоимости и рецепта */}
        <KitchenCard
          testID="pan-scaler-dessert-selector"
          className="mb-4 bg-white/90 shadow-sm border border-[rgba(88,80,72,0.12)]"
        >
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2 flex-1 mr-2">
              <Cake size={16} color="#C4552D" />
              <Text className="text-xs font-bold text-[#7F776E] uppercase tracking-wide font-display">
                Десерт из базы
              </Text>
            </View>
            {selectedBundle && (
              <View className="rounded-full bg-[#EEF6F0] border border-[#8AC095] px-2.5 py-0.5">
                <Text className="text-[11px] font-bold text-[#35633D]">
                  {formatCurrency(selectedBundle.dessert.recommendedSellingPriceRub, {
                    decimals: 0,
                  })}
                </Text>
              </View>
            )}
          </View>

          <Pressable
            testID="pan-scaler-dessert-picker-btn"
            onPress={() => {
              triggerLightHaptic();
              setIsDessertPickerOpen((prev) => !prev);
            }}
            accessibilityRole="button"
            accessibilityLabel="Выбрать десерт для пересчета формы"
            className="min-h-[48px] px-3.5 py-2 rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] flex-row items-center justify-between active:scale-98"
          >
            <View className="flex-1 mr-2">
              <Text className="text-sm font-bold text-[#34302B] font-display" numberOfLines={1}>
                {selectedBundle
                  ? selectedBundle.dessert.name
                  : 'Выберите десерт из вашего каталога'}
              </Text>
              <Text className="text-[11px] text-[#7F776E] mt-0.5" numberOfLines={1}>
                {selectedBundle
                  ? `База: ${selectedBundle.dessert.baseWeightKg} кг · d=${selectedBundle.dessert.baseDiameterCm ?? 18} см`
                  : 'Подтянем реальные ингредиенты и пересчитаем цену'}
              </Text>
            </View>
            {isDessertPickerOpen ? (
              <ChevronUp size={18} color="#7F776E" />
            ) : (
              <ChevronDown size={18} color="#7F776E" />
            )}
          </Pressable>

          {pickerWarning && (
            <View
              testID="pan-scaler-picker-warning"
              className="mt-2.5 p-2.5 rounded-xl bg-[#FFF5EC] border border-[#E8CBB5] flex-row items-center gap-2"
            >
              <AlertTriangle size={15} color="#C4552D" />
              <Text className="text-xs font-semibold text-[#9A3F1F] flex-1">{pickerWarning}</Text>
            </View>
          )}

          {isDessertPickerOpen && (
            <View testID="pan-scaler-dessert-list" className="mt-2.5 gap-1.5">
              {catalogDesserts.length === 0 ? (
                <Text className="text-xs text-[#7F776E] px-1 py-2">
                  В каталоге пока нет сохранённых десертов
                </Text>
              ) : (
                catalogDesserts.map((item) => {
                  const isSelected = selectedBundle?.dessert.id === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      testID={`pan-scaler-pick-${item.id}`}
                      onPress={() => {
                        triggerLightHaptic();
                        void handleSelectDessert(item.id);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Выбрать для пересчета: ${item.name}`}
                      className={`min-h-[48px] px-3 py-2 rounded-xl border flex-row items-center justify-between active:scale-98 ${
                        isSelected
                          ? 'bg-[#C4552D] border-[#C4552D]'
                          : 'bg-white border-[rgba(88,80,72,0.12)]'
                      }`}
                    >
                      <View className="flex-1 mr-2">
                        <Text
                          className={`text-xs font-bold font-display ${
                            isSelected ? 'text-[#FCFBF9]' : 'text-[#34302B]'
                          }`}
                          numberOfLines={1}
                        >
                          {item.name}
                        </Text>
                        <Text
                          className={`text-[11px] ${
                            isSelected ? 'text-[#FCFBF9]/85' : 'text-[#7F776E]'
                          }`}
                        >
                          {item.baseWeightKg} кг · d={item.baseDiameterCm ?? 18} см
                        </Text>
                      </View>
                      <Text
                        className={`text-xs font-bold font-display ${
                          isSelected ? 'text-[#FCFBF9]' : 'text-[#4E8657]'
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
        </KitchenCard>

        {/* 1. Блок исходной формы (D₁) */}
        <KitchenCard className="mb-4 bg-white/85 shadow-sm border border-[rgba(88,80,72,0.1)]">
          <View className="flex-row items-center justify-between mb-2">
            <Text
              className="text-xs font-bold text-[#7F776E] uppercase tracking-wide font-display flex-1 mr-2"
              numberOfLines={1}
            >
              Исходная форма (D₁ — базовый рецепт)
            </Text>
            <View className="rounded-full bg-[#FAF7F2] px-2.5 py-0.5 border border-[rgba(88,80,72,0.12)]">
              <Text className="text-xs font-bold text-[#34302B] font-display">
                {sourceD}
                {NBSP}см
              </Text>
            </View>
          </View>

          {/* Переключатель формы (Круг / Квадрат) */}
          <View className="flex-row gap-2 mb-3">
            <Pressable
              testID="source-shape-round"
              onPress={() => {
                triggerLightHaptic();
                setSourceShape('round');
              }}
              accessibilityRole="button"
              accessibilityLabel="Круглая исходная форма"
              className={`flex-1 min-h-[48px] rounded-xl border flex-row items-center justify-center gap-2 ${
                sourceShape === 'round'
                  ? 'bg-[#34302B] border-[#34302B]'
                  : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.12)]'
              }`}
            >
              <Circle size={16} color={sourceShape === 'round' ? '#FCFBF9' : '#34302B'} />
              <Text
                className={`text-xs font-bold font-display ${
                  sourceShape === 'round' ? 'text-white' : 'text-[#34302B]'
                }`}
              >
                Круг
              </Text>
            </Pressable>

            <Pressable
              testID="source-shape-square"
              onPress={() => {
                triggerLightHaptic();
                setSourceShape('square');
              }}
              accessibilityRole="button"
              accessibilityLabel="Квадратная исходная форма"
              className={`flex-1 min-h-[48px] rounded-xl border flex-row items-center justify-center gap-2 ${
                sourceShape === 'square'
                  ? 'bg-[#34302B] border-[#34302B]'
                  : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.12)]'
              }`}
            >
              <Square size={16} color={sourceShape === 'square' ? '#FCFBF9' : '#34302B'} />
              <Text
                className={`text-xs font-bold font-display ${
                  sourceShape === 'square' ? 'text-white' : 'text-[#34302B]'
                }`}
              >
                Квадрат
              </Text>
            </Pressable>
          </View>

          {/* Чипсы диаметров исходной формы */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
          >
            {STANDARD_DIAMETER_PRESETS.map((d) => {
              const isSelected = sourceD === d;
              return (
                <Pressable
                  key={`source-d-${d}`}
                  testID={`source-d-chip-${d}`}
                  onPress={() => {
                    triggerLightHaptic();
                    setSourceDiameter(d);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Исходный диаметр ${d} сантиметров`}
                  className={`min-w-[56px] min-h-[48px] px-3.5 rounded-xl border items-center justify-center active:scale-95 ${
                    isSelected
                      ? 'bg-[#C4552D] border-[#C4552D]'
                      : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.15)]'
                  }`}
                >
                  <Text
                    className={`text-sm font-bold font-display ${
                      isSelected ? 'text-white' : 'text-[#34302B]'
                    }`}
                  >
                    {d}
                    {NBSP}см
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </KitchenCard>

        {/* 2. Блок целевой формы (D₂) */}
        <KitchenCard className="mb-4 bg-white/85 shadow-sm border border-[rgba(88,80,72,0.1)]">
          <View className="flex-row items-center justify-between mb-2">
            <Text
              className="text-xs font-bold text-[#7F776E] uppercase tracking-wide font-display flex-1 mr-2"
              numberOfLines={1}
            >
              Целевая форма (D₂ — на какую пересчитать)
            </Text>
            <View className="rounded-full bg-[#FAF7F2] px-2.5 py-0.5 border border-[rgba(88,80,72,0.12)] shrink-0">
              <Text className="text-xs font-bold text-[#526D4E] font-display">
                {targetD}
                {NBSP}см
              </Text>
            </View>
          </View>

          {/* Переключатель формы (Круг / Квадрат) */}
          <View className="flex-row gap-2 mb-3">
            <Pressable
              testID="target-shape-round"
              onPress={() => {
                triggerLightHaptic();
                setTargetShape('round');
              }}
              accessibilityRole="button"
              accessibilityLabel="Круглая целевая форма"
              className={`flex-1 min-h-[48px] rounded-xl border flex-row items-center justify-center gap-2 ${
                targetShape === 'round'
                  ? 'bg-[#526D4E] border-[#526D4E]'
                  : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.12)]'
              }`}
            >
              <Circle size={16} color={targetShape === 'round' ? '#FCFBF9' : '#34302B'} />
              <Text
                className={`text-xs font-bold font-display ${
                  targetShape === 'round' ? 'text-white' : 'text-[#34302B]'
                }`}
              >
                Круг
              </Text>
            </Pressable>

            <Pressable
              testID="target-shape-square"
              onPress={() => {
                triggerLightHaptic();
                setTargetShape('square');
              }}
              accessibilityRole="button"
              accessibilityLabel="Квадратная целевая форма"
              className={`flex-1 min-h-[48px] rounded-xl border flex-row items-center justify-center gap-2 ${
                targetShape === 'square'
                  ? 'bg-[#526D4E] border-[#526D4E]'
                  : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.12)]'
              }`}
            >
              <Square size={16} color={targetShape === 'square' ? '#FCFBF9' : '#34302B'} />
              <Text
                className={`text-xs font-bold font-display ${
                  targetShape === 'square' ? 'text-white' : 'text-[#34302B]'
                }`}
              >
                Квадрат
              </Text>
            </Pressable>
          </View>

          {/* Чипсы диаметров целевой формы */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
          >
            {STANDARD_DIAMETER_PRESETS.map((d) => {
              const isSelected = targetD === d;
              return (
                <Pressable
                  key={`target-d-${d}`}
                  testID={`target-d-chip-${d}`}
                  onPress={() => {
                    triggerLightHaptic();
                    setTargetDiameter(d);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Целевой диаметр ${d} сантиметров`}
                  className={`min-w-[56px] min-h-[48px] px-3.5 rounded-xl border items-center justify-center active:scale-95 ${
                    isSelected
                      ? 'bg-[#526D4E] border-[#526D4E]'
                      : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.15)]'
                  }`}
                >
                  <View className="flex-row items-center gap-1">
                    {d === 22 && isSelected && <Sparkles size={12} color="#FFFFFF" />}
                    <Text
                      className={`text-sm font-bold font-display ${
                        isSelected ? 'text-white' : 'text-[#34302B]'
                      }`}
                    >
                      {d}
                      {NBSP}см
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </KitchenCard>

        {/* 3. Карточка коэффициента масштабирования */}
        <KitchenCard className="mb-4 bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)]">
          <View className="flex-row items-center justify-between mb-1">
            <View className="flex-row items-center gap-2 flex-1 mr-2">
              <Zap size={20} color="#C4552D" />
              <Text
                className="text-sm font-bold text-[#34302B] uppercase font-display flex-1"
                numberOfLines={2}
              >
                Коэффициент K (площадь форм)
              </Text>
            </View>
            <View className="shrink-0" style={{ flexShrink: 0 }}>
              <Text
                testID="pan-scaler-ratio-badge"
                className="text-2xl font-black text-[#C4552D] font-display"
              >
                {summary.displayRatioText}
              </Text>
            </View>
          </View>

          <View className="h-[1px] bg-[rgba(88,80,72,0.1)] my-2" />

          <View className="flex-row justify-between items-center py-1">
            <Text className="text-xs text-[#7F776E] font-sans">Площадь выпечки:</Text>
            <Text className="text-xs font-bold text-[#34302B] font-display">
              {summary.sourceAreaCm2}
              {NBSP}см² ➔ {summary.targetAreaCm2}
              {NBSP}см²
            </Text>
          </View>

          <View className="flex-row justify-between items-center py-1">
            <Text className="text-xs text-[#7F776E] font-sans">Масса замеса (сырье):</Text>
            <Text
              testID="pan-scaler-weight-diff"
              className="text-xs font-bold text-[#526D4E] font-display"
            >
              Было: {totalOriginalWeightG}
              {NBSP}г ➔ Стало: {totalScaledWeightG}
              {NBSP}г
            </Text>
          </View>

          {selectedBundle && scaledFinancials && (
            <View
              testID="pan-scaler-cost-preview"
              className="mt-2 pt-2.5 border-t border-[rgba(88,80,72,0.12)] gap-1.5"
            >
              <View className="flex-row justify-between items-center">
                <Text className="text-xs text-[#7F776E] font-sans">Вес торта заказчику:</Text>
                <Text className="text-xs font-bold text-[#34302B] font-display">
                  {selectedBundle.dessert.baseWeightKg}
                  {NBSP}кг ➔ {scaledFinancials.scaledWeightKg}
                  {NBSP}кг
                </Text>
              </View>
              <View className="flex-row justify-between items-center">
                <Text className="text-xs text-[#7F776E] font-sans">Новая себестоимость:</Text>
                <Text className="text-xs font-bold text-[#34302B] font-display">
                  {formatCurrency(selectedBundle.dessert.calculatedCostPriceRub, { decimals: 0 })} ➔{' '}
                  {formatCurrency(scaledFinancials.scaledCostPriceRub, { decimals: 0 })}
                </Text>
              </View>
              <View className="flex-row justify-between items-center">
                <Text className="text-xs font-bold text-[#34302B] font-sans">
                  Пересчет цены клиенту:
                </Text>
                <Text className="text-sm font-black text-[#4E8657] font-display">
                  {formatCurrency(scaledFinancials.scaledSellingPriceRub, { decimals: 0 })} (
                  {scaledFinancials.priceDeltaRub >= 0 ? '+' : ''}
                  {formatCurrency(scaledFinancials.priceDeltaRub, { decimals: 0 })})
                </Text>
              </View>
            </View>
          )}
        </KitchenCard>

        {/* 4. Конвертер яиц Smart Egg Converter (VF-008) */}
        <KitchenCard className="mb-4 bg-white/85 shadow-sm border border-[rgba(88,80,72,0.1)]">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2">
              <Egg size={18} color="#D97706" />
              <Text className="text-sm font-bold text-[#34302B] font-display">
                Умный конвертер яиц
              </Text>
            </View>
            <Text className="text-xs font-bold text-[#D97706] font-display">
              {eggCategory} ({eggCategory === 'C0' ? '55' : eggCategory === 'C1' ? '48' : '42'}
              {NBSP}г)
            </Text>
          </View>

          {/* Выбор категории яиц C0 / C1 / C2 */}
          <View className="flex-row gap-2 mb-3">
            {(['C0', 'C1', 'C2'] as EggCategory[]).map((cat) => {
              const isSelected = eggCategory === cat;
              return (
                <Pressable
                  key={cat}
                  testID={`egg-cat-${cat}`}
                  onPress={() => {
                    triggerLightHaptic();
                    setEggCategory(cat);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Категория яиц ${cat}`}
                  className={`flex-1 min-h-[48px] rounded-xl border items-center justify-center active:scale-95 ${
                    isSelected
                      ? 'bg-[#D97706] border-[#D97706]'
                      : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.12)]'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold font-display ${
                      isSelected ? 'text-white' : 'text-[#34302B]'
                    }`}
                  >
                    {cat} ({cat === 'C0' ? '55' : cat === 'C1' ? '48' : '42'} г)
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Переключатель режима: Целые штуки или Меланж */}
          <View className="flex-row gap-2">
            <Pressable
              testID="egg-mode-whole"
              onPress={() => {
                triggerLightHaptic();
                setEggDisplayMode('whole');
              }}
              accessibilityRole="button"
              accessibilityLabel="Отображать яйца целыми штуками"
              className={`flex-1 min-h-[48px] rounded-xl border items-center justify-center active:scale-95 ${
                eggDisplayMode === 'whole'
                  ? 'bg-[#34302B] border-[#34302B]'
                  : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.12)]'
              }`}
            >
              <Text
                className={`text-xs font-bold font-display ${
                  eggDisplayMode === 'whole' ? 'text-white' : 'text-[#34302B]'
                }`}
              >
                ● Целые штуки (шт)
              </Text>
            </Pressable>

            <Pressable
              testID="egg-mode-melange"
              onPress={() => {
                triggerLightHaptic();
                setEggDisplayMode('melange');
              }}
              accessibilityRole="button"
              accessibilityLabel="Отображать яйца точным меланжем в граммах"
              className={`flex-1 min-h-[48px] rounded-xl border items-center justify-center active:scale-95 ${
                eggDisplayMode === 'melange'
                  ? 'bg-[#34302B] border-[#34302B]'
                  : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.12)]'
              }`}
            >
              <Text
                className={`text-xs font-bold font-display ${
                  eggDisplayMode === 'melange' ? 'text-white' : 'text-[#34302B]'
                }`}
              >
                ○ Точный меланж (г)
              </Text>
            </Pressable>
          </View>
        </KitchenCard>

        {/* 5. Таблица пересчитанных ингредиентов */}
        <KitchenCard className="mb-4 bg-white/90 shadow-sm border border-[rgba(88,80,72,0.1)]">
          <View className="flex-row items-center justify-between pb-2 mb-2 border-b border-[rgba(88,80,72,0.1)]">
            <Text className="text-xs font-bold text-[#7F776E] uppercase font-display flex-1">
              Ингредиент
            </Text>
            <Text className="text-xs font-bold text-[#7F776E] uppercase font-display w-20 text-right">
              Было ({sourceD}см)
            </Text>
            <Text className="text-xs font-bold text-[#526D4E] uppercase font-display w-24 text-right">
              Стало ({targetD}см)
            </Text>
          </View>

          {scaledItems.length === 0 ? (
            <View testID="pan-scaler-empty-items" className="py-4 items-center">
              <Text className="text-xs text-[#7F776E] text-center font-sans">
                У выбранного десерта не указан послойный состав — пересчитаны вес и стоимость торта
                по коэффициенту K.
              </Text>
            </View>
          ) : (
            scaledItems.map((item) => {
              const isMelangeMode = item.isEgg && eggDisplayMode === 'melange';
              const displayScaled =
                isMelangeMode && item.eggRecommendation
                  ? `${item.eggRecommendation.melangeGrams}${NBSP}г`
                  : `${item.scaledQuantity}${NBSP}${item.unit}`;

              return (
                <View
                  key={item.id}
                  testID={`scaled-row-${item.id}`}
                  className="py-2 border-b border-[rgba(88,80,72,0.06)]"
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="text-sm font-semibold text-[#34302B] font-display flex-1 mr-2">
                      {item.name}
                    </Text>
                    <Text className="text-sm text-[#7F776E] font-sans w-20 text-right">
                      {item.originalQuantity}
                      {NBSP}
                      {item.unit}
                    </Text>
                    <Text className="text-base font-bold text-[#526D4E] font-display w-24 text-right">
                      {displayScaled}
                    </Text>
                  </View>

                  {/* Умная подсказка по яйцам */}
                  {item.isEgg && item.eggRecommendation && (
                    <View
                      testID="egg-recommendation-badge"
                      className="mt-1.5 p-2 rounded-lg bg-[#FAF7F2] border border-[#D97706]/30 flex-row items-center gap-1.5"
                    >
                      <Info size={14} color="#D97706" />
                      <Text className="text-xs font-medium text-[#8F4E00] font-sans flex-1">
                        💡 {item.eggRecommendation.formattedTip}
                      </Text>
                    </View>
                  )}
                </View>
              );
            })
          )}
        </KitchenCard>

        {/* Баннер голосового режима (черновик / сохранение в рецепт) */}
        {voiceSaveMode && (
          <View
            testID="pan-scaler-voice-mode-banner"
            className="mb-4 p-3 rounded-xl bg-[#FFF5EC] border border-[#E8CBB5] flex-row items-center gap-2"
          >
            <Scale size={18} color="#C4552D" />
            <Text className="text-xs font-semibold text-[#9A3F1F] font-sans flex-1">
              {voiceSaveMode === 'save'
                ? 'Режим сохранения: примените пересчёт к выбранному десерту'
                : 'Режим проверки: расчёт показан без сохранения в основной рецепт'}
            </Text>
          </View>
        )}

        {/* Уведомление о копировании */}
        {copyToast && (
          <View
            testID="pan-scaler-copy-toast"
            className="mb-4 p-3 rounded-xl bg-[#CAE6CF] border border-[#4E8657]/40 flex-row items-center gap-2"
          >
            <Check size={18} color="#2A5932" />
            <Text className="text-xs font-bold text-[#2A5932] font-sans flex-1">{copyToast}</Text>
          </View>
        )}

        {/* 6. Панель действий (кнопки >= 56 dp) */}
        <View className="gap-3 mt-1">
          <KitchenButton
            testID="pan-scaler-apply-btn"
            title={isApplied ? '✓ Рецепт пересчитан!' : 'Применить к рецепту'}
            variant={isApplied ? 'success' : 'primary'}
            size="large"
            icon={
              isApplied ? <Check color="#FFFFFF" size={20} /> : <Scale color="#FFFFFF" size={20} />
            }
            onPress={handleApplyToDessert}
          />

          <KitchenButton
            testID="pan-scaler-copy-btn"
            title={isCopied ? '✓ Список скопирован!' : 'Скопировать список'}
            variant={isCopied ? 'success' : 'secondary'}
            size="large"
            icon={
              isCopied ? <Check color="#FFFFFF" size={20} /> : <Copy color="#34302B" size={20} />
            }
            onPress={handleCopyList}
          />
        </View>
      </ScrollView>
    </KitchenScreen>
  );
}

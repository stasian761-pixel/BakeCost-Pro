import {
  DEFAULT_BISCUIT_LOSS_CONFIG,
  computeCulinaryLosses,
} from '@/core/services/culinary-loss-engine';
import {
  PACKAGING_PRESETS,
  calculatePackagingCost,
  getAllPackagingPresets,
  getPackagingPreset,
} from '@/core/services/packaging-bundles';
import { simulateProfit } from '@/core/services/profit-simulator';
import { useBakerySettingsStore } from '@/core/store/settings-store';
import { BetaWarningBanner, KitchenButton, KitchenCard, KitchenScreen } from '@/ui';
import { NBSP, formatCurrency, withNonBreakingRuble } from '@/utils/currency';
import Slider from '@react-native-community/slider';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  FileText,
  Flame,
  Minus,
  Package,
  Plus,
  Save,
  Scissors,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';

export default function CalculatorScreen() {
  const router = useRouter();

  // Настройки пекарни из SQLite/Zustand
  const settings = useBakerySettingsStore((state) => state.settings);
  const hourlyRate = settings?.laborHourlyRateRub ?? 450.0;
  const defaultNpdRate = settings?.defaultTaxRatePercent ?? 4.0;

  // 1. Состояние потерь выпечки (VF-004)
  const [bakeLossPct, setBakeLossPct] = useState<number>(DEFAULT_BISCUIT_LOSS_CONFIG.bakeLossPct);
  const [trimLossPct, setTrimLossPct] = useState<number>(DEFAULT_BISCUIT_LOSS_CONFIG.trimLossPct);
  const baseRawIngredientsCost = 780.5; // Базовая себестоимость сырья Сникерса
  const baseRawWeightG = 700; // Вес сырого замеса бисквита

  // 2. Состояние упаковки (VF-005)
  const [selectedPresetId, setSelectedPresetId] = useState<string>('standard_cake_d24');
  const [activePackagingItemIds, setActivePackagingItemIds] = useState<string[]>([
    'p_box_d24',
    'p_base_d24',
    'p_ribbon',
    'p_bag',
    'p_sticker',
  ]);
  const [isPackagingAccordionOpen, setIsPackagingAccordionOpen] = useState<boolean>(false);

  // 3. Состояние трудозатрат
  const [laborHours, setLaborHours] = useState<number>(3.5);

  // 4. Состояние симулятора маржи и налогов (VF-006)
  const [targetMarginPct, setTargetMarginPct] = useState<number>(50.0);
  const [taxMode, setTaxMode] = useState<'b2c' | 'b2b' | 'none'>(
    defaultNpdRate === 6.0 ? 'b2b' : defaultNpdRate === 0.0 ? 'none' : 'b2c',
  );

  // Тактильный отклик
  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  // Расчет кулинарных потерь (VF-004)
  const lossResult = useMemo(() => {
    return computeCulinaryLosses(baseRawIngredientsCost, baseRawWeightG, {
      bakeLossPct,
      trimLossPct,
    });
  }, [bakeLossPct, trimLossPct]);

  // Расчет стоимости упаковки (VF-005)
  const currentPreset = useMemo(() => getPackagingPreset(selectedPresetId), [selectedPresetId]);
  const packagingCost = useMemo(() => {
    return calculatePackagingCost(currentPreset.items, activePackagingItemIds);
  }, [currentPreset, activePackagingItemIds]);

  // Переключение пресета упаковки
  const handleSelectPreset = (presetId: string) => {
    triggerHaptic();
    setSelectedPresetId(presetId);
    const preset = getPackagingPreset(presetId);
    setActivePackagingItemIds(preset.items.map((item) => item.id));
  };

  // Переключение отдельного предмета упаковки в чеклисте
  const handleTogglePackagingItem = (itemId: string) => {
    triggerHaptic();
    setActivePackagingItemIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId],
    );
  };

  // Расчет финансовой модели десерта и симулятора прибыли (VF-006)
  const profitResult = useMemo(() => {
    const costPrimeRub = baseRawIngredientsCost + packagingCost;
    return simulateProfit(
      {
        costPrimeRub,
        laborHours,
        hourlyRateRub: hourlyRate,
        targetMarginPct,
        isNpdTaxEnabled: taxMode !== 'none',
        isB2BClient: taxMode === 'b2b',
      },
      2.0, // Торт 2.0 кг
    );
  }, [packagingCost, laborHours, hourlyRate, targetMarginPct, taxMode]);

  // 5. Состояние сохранения расчета
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Восстановление ранее сохраненного расчета при старте (для Web)
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = window.localStorage.getItem('bakecost_saved_calculation');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (typeof parsed.bakeLossPct === 'number') setBakeLossPct(parsed.bakeLossPct);
          if (typeof parsed.trimLossPct === 'number') setTrimLossPct(parsed.trimLossPct);
          if (parsed.selectedPresetId) setSelectedPresetId(parsed.selectedPresetId);
          if (Array.isArray(parsed.activePackagingItemIds))
            setActivePackagingItemIds(parsed.activePackagingItemIds);
          if (typeof parsed.laborHours === 'number') setLaborHours(parsed.laborHours);
          if (typeof parsed.targetMarginPct === 'number')
            setTargetMarginPct(parsed.targetMarginPct);
          if (parsed.taxMode) setTaxMode(parsed.taxMode);
        }
      } catch {
        // ignore
      }
    }
  }, []);

  const handleSaveCalculation = () => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setSaveToast('Расчет десерта успешно сохранен!');
    setTimeout(() => {
      setSaveToast(null);
    }, 2500);

    // Сохраняем в localStorage для Web
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      try {
        const savedCalc = {
          bakeLossPct,
          trimLossPct,
          selectedPresetId,
          activePackagingItemIds,
          laborHours,
          targetMarginPct,
          taxMode,
          recommendedPrice: profitResult.recommendedRetailPriceRub,
          netPocketIncome: profitResult.netPocketIncomeRub,
          updatedAt: new Date().toISOString(),
        };
        window.localStorage.setItem('bakecost_saved_calculation', JSON.stringify(savedCalc));
      } catch (err) {
        console.warn('Не удалось сохранить расчет в localStorage:', err);
      }
    }
  };

  return (
    <KitchenScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 140 }}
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
            <Text className="text-xs font-bold text-white font-display">Сохранить</Text>
          </Pressable>
        </View>

        {/* Уведомление об успешном сохранении */}
        {saveToast && (
          <View className="mb-3 p-3 rounded-xl bg-[#CAE6CF] border border-[#4E8657]/30 flex-row items-center gap-2 shadow-sm">
            <Check size={18} color="#2A5932" />
            <Text className="text-xs font-semibold text-[#2A5932] font-sans flex-1">
              {saveToast}
            </Text>
          </View>
        )}

        {/* Ненавязчивый баннер срока бета-теста (за 5 дней до окончания) */}
        <BetaWarningBanner />

        {/* Сводная карточка десерта */}
        <KitchenCard className="mb-4 bg-white/85 shadow-sm border border-[rgba(88,80,72,0.1)]">
          <View className="flex-row items-center justify-between">
            <View className="flex-1">
              <Text className="text-lg font-bold text-[#34302B] font-display">
                Торт Сникерс (2.0{NBSP}кг, d=18{NBSP}см)
              </Text>
              <Text className="text-xs text-[#7F776E] mt-0.5 font-sans">
                Арахисовый бисквит, соленая карамель, крем-чиз
              </Text>
            </View>
            <View className="rounded-full bg-[#FAF7F2] px-2.5 py-1 border border-[rgba(88,80,72,0.12)]">
              <Text className="text-xs font-semibold text-[#526D4E] font-display">
                {withNonBreakingRuble(`${profitResult.pricePerKgRub} ₽/кг`)}
              </Text>
            </View>
          </View>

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
                  {formatCurrency(baseRawIngredientsCost, { decimals: 2 })}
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
        <KitchenCard className="mb-4 bg-white/80 border border-[rgba(88,80,72,0.1)]">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <View className="w-8 h-8 rounded-lg bg-[#C4552D]/10 items-center justify-center">
                <Flame size={18} color="#C4552D" />
              </View>
              <Text className="text-base font-bold text-[#34302B] font-display">
                Кулинарные потери выпечки
              </Text>
            </View>
            <View className="rounded-full bg-[#FAF7F2] px-2 py-0.5 border border-[rgba(88,80,72,0.1)]">
              <Text className="text-xs font-semibold text-[#C4552D] font-display">
                -{lossResult.totalLossPercentage}% массы
              </Text>
            </View>
          </View>

          {/* Слайдер 1: Упёк в печи */}
          <View className="mb-4">
            <View className="flex-row justify-between items-center mb-1">
              <Text className="text-xs font-medium text-[#7F776E] font-sans">
                Упёк в печи (влагопотери)
              </Text>
              <Text className="text-sm font-bold text-[#34302B] font-display">{bakeLossPct}%</Text>
            </View>
            <Slider
              minimumValue={0}
              maximumValue={30}
              step={1}
              value={bakeLossPct}
              onValueChange={(val) => {
                setBakeLossPct(val);
                triggerHaptic();
              }}
              minimumTrackTintColor="#C4552D"
              maximumTrackTintColor="rgba(88,80,72,0.15)"
              thumbTintColor="#C4552D"
              accessibilityLabel="Слайдер упёка в печи"
              accessibilityRole="adjustable"
            />
          </View>

          {/* Слайдер 2: Срезка купола */}
          <View className="mb-3">
            <View className="flex-row justify-between items-center mb-1">
              <Text className="text-xs font-medium text-[#7F776E] font-sans">
                Срезка купола и боков бисквита
              </Text>
              <Text className="text-sm font-bold text-[#34302B] font-display">{trimLossPct}%</Text>
            </View>
            <Slider
              minimumValue={0}
              maximumValue={30}
              step={1}
              value={trimLossPct}
              onValueChange={(val) => {
                setTrimLossPct(val);
                triggerHaptic();
              }}
              minimumTrackTintColor="#526D4E"
              maximumTrackTintColor="rgba(88,80,72,0.15)"
              thumbTintColor="#526D4E"
              accessibilityLabel="Слайдер срезки купола"
              accessibilityRole="adjustable"
            />
          </View>

          {/* Информационная плашка полезного выхода */}
          <View className="rounded-xl bg-[#FAF7F2] p-3 border border-[rgba(88,80,72,0.08)] flex-row justify-between items-center">
            <View>
              <Text className="text-xs text-[#7F776E] font-sans">Полезный бисквит:</Text>
              <Text className="text-sm font-bold text-[#34302B] font-display mt-0.5">
                {lossResult.netOutputWeightGrams}
                {NBSP}г из {lossResult.rawBatchWeightGrams}
                {NBSP}г
              </Text>
            </View>
            <View className="items-end">
              <Text className="text-xs text-[#7F776E] font-sans">Скрытое удорожание:</Text>
              <Text className="text-sm font-bold text-[#C4552D] font-display mt-0.5">
                +{withNonBreakingRuble(`${lossResult.deltaRub} ₽`)} (+
                {Math.round((lossResult.lossMultiplier - 1) * 100)}%)
              </Text>
            </View>
          </View>
        </KitchenCard>

        {/* БЛОК 2: Пресеты упаковки и тары (VF-005) */}
        <KitchenCard className="mb-4 bg-white/80 border border-[rgba(88,80,72,0.1)]">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <View className="w-8 h-8 rounded-lg bg-[#526D4E]/10 items-center justify-center">
                <Package size={18} color="#526D4E" />
              </View>
              <Text className="text-base font-bold text-[#34302B] font-display">
                Упаковка и тара
              </Text>
            </View>
            <Text className="text-sm font-bold text-[#526D4E] font-display">
              {formatCurrency(packagingCost, { decimals: 0 })}
            </Text>
          </View>

          {/* Чипы быстрого выбора пресетов упаковки */}
          <View className="flex-row flex-wrap gap-2 mb-3">
            {getAllPackagingPresets().map((preset) => {
              const isSelected = selectedPresetId === preset.id;
              return (
                <Pressable
                  key={preset.id}
                  onPress={() => handleSelectPreset(preset.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Пресет упаковки: ${preset.title}`}
                  className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border flex-row items-center justify-center active:scale-95 transition-all ${
                    isSelected
                      ? 'bg-[#C4552D] border-[#C4552D]'
                      : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.15)]'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold font-display ${
                      isSelected ? 'text-white' : 'text-[#34302B]'
                    }`}
                  >
                    {preset.title} ({formatCurrency(preset.defaultTotalRub, { decimals: 0 })})
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Аккордеон состава выбранного комплекта */}
          {currentPreset.items.length > 0 && (
            <View className="rounded-xl border border-[rgba(88,80,72,0.1)] bg-[#FAF7F2]/60 overflow-hidden">
              <Pressable
                onPress={() => {
                  triggerHaptic();
                  setIsPackagingAccordionOpen(!isPackagingAccordionOpen);
                }}
                accessibilityRole="button"
                accessibilityLabel="Состав комплекта упаковки"
                className="min-h-[48px] p-3 flex-row items-center justify-between"
              >
                <Text className="text-xs font-semibold text-[#7F776E] font-sans">
                  Состав комплекта ({activePackagingItemIds.length} из {currentPreset.items.length})
                </Text>
                {isPackagingAccordionOpen ? (
                  <ChevronUp size={16} color="#7F776E" />
                ) : (
                  <ChevronDown size={16} color="#7F776E" />
                )}
              </Pressable>

              {isPackagingAccordionOpen && (
                <View className="p-3 pt-0 border-t border-[rgba(88,80,72,0.06)] space-y-2">
                  {currentPreset.items.map((item) => {
                    const isChecked = activePackagingItemIds.includes(item.id);
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => handleTogglePackagingItem(item.id)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: isChecked }}
                        accessibilityLabel={`Расходник: ${item.name}`}
                        className="min-h-[48px] flex-row items-center justify-between py-1"
                      >
                        <View className="flex-row items-center gap-2 flex-1">
                          <View
                            className={`w-5 h-5 rounded-md border items-center justify-center ${
                              isChecked
                                ? 'bg-[#526D4E] border-[#526D4E]'
                                : 'bg-white border-[rgba(88,80,72,0.3)]'
                            }`}
                          >
                            {isChecked && <Check size={14} color="#FFFFFF" />}
                          </View>
                          <Text
                            className={`text-xs font-sans ${
                              isChecked ? 'text-[#34302B]' : 'text-[#7F776E] line-through'
                            }`}
                          >
                            {item.name}
                          </Text>
                        </View>
                        <Text className="text-xs font-semibold text-[#34302B] font-display ml-2">
                          {formatCurrency(item.priceRub, { decimals: 0 })}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          )}
        </KitchenCard>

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
            <View className="rounded-full bg-[#4E8657]/15 px-2.5 py-0.5 border border-[#4E8657]/30">
              <Text className="text-xs font-bold text-[#4E8657] font-display">
                {Math.round(targetMarginPct)}%
              </Text>
            </View>
          </View>

          {/* Слайдер целевой маржи (30% .. 70%) */}
          <View className="mb-4">
            <View className="flex-row justify-between items-center mb-1">
              <Text className="text-xs font-medium text-[#7F776E] font-sans">
                Слайдер маржинальности
              </Text>
              <Text className="text-xs text-[#7F776E] font-sans">Рекомендовано: 40%–60%</Text>
            </View>
            <Slider
              minimumValue={30}
              maximumValue={70}
              step={1}
              value={targetMarginPct}
              onValueChange={(val) => {
                setTargetMarginPct(val);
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
        <View className="mb-2">
          <KitchenButton
            title="Открыть карточку десерта"
            variant="secondary"
            size="large"
            icon={<ArrowRight color="#34302B" size={20} />}
            onPress={() => router.push('/dessert/snickers-2kg')}
          />
        </View>
      </ScrollView>

      {/* ЗАКРЕПЛЕННЫЙ НИЖНИЙ БЛОК (Sticky Footer, VF-006) */}
      <View className="absolute bottom-0 left-0 right-0 border-t border-[rgba(88,80,72,0.12)] bg-white/95 px-4 pt-3 pb-6 shadow-lg backdrop-blur-xl">
        <View className="flex-row items-center justify-between mb-2.5">
          <View>
            <View className="flex-row items-center gap-1.5">
              <Wallet size={16} color="#4E8657" />
              <Text className="text-xs font-bold text-[#4E8657] uppercase tracking-wider font-display">
                В карман (чистая прибыль):
              </Text>
            </View>
            <Text className="text-[26px] font-black text-[#4E8657] font-display mt-0.5 leading-none">
              {formatCurrency(profitResult.netPocketIncomeRub, { decimals: 2 })}
            </Text>
          </View>

          <View className="items-end">
            <Text className="text-xs text-[#7F776E] font-sans">Итого заказчику:</Text>
            <Text className="text-xl font-bold text-[#34302B] font-display mt-0.5 leading-none">
              {formatCurrency(profitResult.recommendedRetailPriceRub, { decimals: 0 })}
            </Text>
          </View>
        </View>

        <View className="flex-row gap-2.5">
          <View className="flex-1">
            <KitchenButton
              title="Сохранить"
              variant="secondary"
              size="large"
              icon={<Save color="#34302B" size={18} />}
              onPress={handleSaveCalculation}
            />
          </View>
          <View className="flex-[2]">
            <KitchenButton
              title="Смета клиенту (Max / WA)"
              variant="primary"
              size="large"
              icon={<FileText color="#FFFFFF" size={18} />}
              onPress={() => {
                triggerHaptic();
                router.push('/quote/order-snickers-01');
              }}
            />
          </View>
        </View>
      </View>
    </KitchenScreen>
  );
}

import {
  type CulinaryLossConfig,
  type SubRecipeCategory,
  computeCulinaryLosses,
  getDefaultLossConfigForCategory,
} from '@/core/services/culinary-loss-engine';
import { KitchenCard } from '@/ui/KitchenCard';
import { NBSP, withNonBreakingRuble } from '@/utils/currency';
import Slider from '@react-native-community/slider';
import * as Haptics from 'expo-haptics';
import { Flame, Minus, Plus } from 'lucide-react-native';
import type React from 'react';
import { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

export interface KitchenLossSlidersProps {
  bakeLossPct: number;
  trimLossPct: number;
  rawCostRub: number;
  rawBatchWeightGrams: number;
  category?: SubRecipeCategory;
  subtitle?: string;
  overrideDeltaRub?: number;
  onBakeLossChange: (value: number) => void;
  onTrimLossChange: (value: number) => void;
  onSelectCategoryPreset?: (category: SubRecipeCategory, config: CulinaryLossConfig) => void;
  testID?: string;
}

const LOSS_PRESET_BUTTONS: readonly {
  category: SubRecipeCategory;
  label: string;
  accessibilityLabel: string;
}[] = [
  {
    category: 'sponge',
    label: `Бисквит (+10%${NBSP}/${NBSP}+12%)`,
    accessibilityLabel: 'Пресет потерь: Бисквит (+10% упёк и +12% срезка)',
  },
  {
    category: 'cream',
    label: `Без выпечки (0%${NBSP}/${NBSP}0%)`,
    accessibilityLabel: 'Режим без выпечки и упёка бисквита (0% потерь)',
  },
];

export const KitchenLossSliders: React.FC<KitchenLossSlidersProps> = ({
  bakeLossPct,
  trimLossPct,
  rawCostRub,
  rawBatchWeightGrams,
  category = 'sponge',
  subtitle,
  overrideDeltaRub,
  onBakeLossChange,
  onTrimLossChange,
  onSelectCategoryPreset,
  testID = 'kitchen-loss-sliders',
}) => {
  const [displayBakeLoss, setDisplayBakeLoss] = useState(bakeLossPct);
  const [displayTrimLoss, setDisplayTrimLoss] = useState(trimLossPct);

  useEffect(() => {
    setDisplayBakeLoss(bakeLossPct);
  }, [bakeLossPct]);

  useEffect(() => {
    setDisplayTrimLoss(trimLossPct);
  }, [trimLossPct]);

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      } catch {
        // Safe fallback on devices without vibration motor
      }
    }
  };

  const lossResult = computeCulinaryLosses(rawCostRub, rawBatchWeightGrams, {
    bakeLossPct: displayBakeLoss,
    trimLossPct: displayTrimLoss,
  });

  const handlePresetPress = (targetCategory: SubRecipeCategory) => {
    triggerHaptic();
    const presetConfig = getDefaultLossConfigForCategory(targetCategory);
    setDisplayBakeLoss(presetConfig.bakeLossPct);
    setDisplayTrimLoss(presetConfig.trimLossPct);
    if (onSelectCategoryPreset) {
      onSelectCategoryPreset(targetCategory, presetConfig);
      return;
    }
    onBakeLossChange(presetConfig.bakeLossPct);
    onTrimLossChange(presetConfig.trimLossPct);
  };

  const isBakingActive = displayBakeLoss > 0 || displayTrimLoss > 0;
  const effectiveDeltaRub = overrideDeltaRub !== undefined ? overrideDeltaRub : lossResult.deltaRub;
  const usefulLabel =
    category === 'sponge' && isBakingActive ? 'Полезный бисквит:' : 'Полезный выход:';

  return (
    <KitchenCard testID={testID} className="mb-4 bg-white/80 border border-[rgba(88,80,72,0.1)]">
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-row items-center gap-2 flex-1 mr-2">
          <View className="w-8 h-8 rounded-lg bg-[#C4552D]/10 items-center justify-center">
            <Flame size={18} color="#C4552D" />
          </View>
          <View className="flex-1">
            <Text className="text-base font-bold text-[#34302B] font-display flex-shrink">
              Кулинарные потери выпечки
            </Text>
            {subtitle ? (
              <Text className="text-[11px] font-medium text-[#7F776E] font-sans" numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        <View className="rounded-full bg-[#FAF7F2] px-2.5 py-1 border border-[rgba(88,80,72,0.1)]">
          <Text className="text-xs font-semibold text-[#C4552D] font-display">
            -{lossResult.totalLossPercentage}% массы
          </Text>
        </View>
      </View>

      <Text className="text-[11px] text-[#7F776E] mb-3 font-sans leading-4">
        В калькуляторе учитываются упёк и срезка бисквита. Потери влаги для кремов и начинок
        настраиваются в карточке заготовки.
      </Text>

      {/* Быстрые пресеты контура выпечки бисквита */}
      <View className="flex-row flex-wrap gap-2 mb-3">
        {LOSS_PRESET_BUTTONS.map((preset) => {
          const isSelected = preset.category === 'sponge' ? isBakingActive : !isBakingActive;
          return (
            <Pressable
              key={preset.category}
              testID={`loss-preset-${preset.category}`}
              onPress={() => handlePresetPress(preset.category)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={preset.accessibilityLabel}
              className={`min-h-[48px] px-3.5 py-2 rounded-xl border flex-row items-center justify-center active:scale-95 ${
                isSelected
                  ? 'bg-[#C4552D] border-[#C4552D]'
                  : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.15)]'
              }`}
            >
              <Text
                className={`text-xs font-bold font-display ${
                  isSelected ? 'text-[#FCFBF9]' : 'text-[#34302B]'
                }`}
              >
                {preset.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Слайдер 1: Упёк в печи */}
      <View className="mb-3">
        <View className="flex-row justify-between items-center mb-1">
          <Text className="text-xs font-medium text-[#7F776E] font-sans">
            Упёк в печи (влагопотери)
          </Text>
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => {
                const next = Math.max(0, displayBakeLoss - 1);
                setDisplayBakeLoss(next);
                onBakeLossChange(next);
                triggerHaptic();
              }}
              accessibilityRole="button"
              accessibilityLabel="Уменьшить упёк на 1%"
              className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
            >
              <Minus size={14} color="#34302B" />
            </Pressable>
            <Text className="text-sm font-bold text-[#34302B] font-display min-w-[34px] text-center">
              {displayBakeLoss}%
            </Text>
            <Pressable
              onPress={() => {
                const next = Math.min(30, displayBakeLoss + 1);
                setDisplayBakeLoss(next);
                onBakeLossChange(next);
                triggerHaptic();
              }}
              accessibilityRole="button"
              accessibilityLabel="Увеличить упёк на 1%"
              className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
            >
              <Plus size={14} color="#34302B" />
            </Pressable>
          </View>
        </View>
        <View className="min-h-[48px] justify-center">
          <Slider
            minimumValue={0}
            maximumValue={30}
            step={1}
            value={bakeLossPct}
            onValueChange={(val) => {
              setDisplayBakeLoss(Math.round(val));
            }}
            onSlidingComplete={(val) => {
              const rounded = Math.round(val);
              setDisplayBakeLoss(rounded);
              onBakeLossChange(rounded);
              triggerHaptic();
            }}
            minimumTrackTintColor="#C4552D"
            maximumTrackTintColor="rgba(88,80,72,0.15)"
            thumbTintColor="#C4552D"
            accessibilityLabel="Слайдер упёка в печи"
            accessibilityRole="adjustable"
          />
        </View>
      </View>

      {/* Слайдер 2: Срезка купола */}
      <View className="mb-3">
        <View className="flex-row justify-between items-center mb-1">
          <Text className="text-xs font-medium text-[#7F776E] font-sans">
            Срезка купола и боков бисквита
          </Text>
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => {
                const next = Math.max(0, displayTrimLoss - 1);
                setDisplayTrimLoss(next);
                onTrimLossChange(next);
                triggerHaptic();
              }}
              accessibilityRole="button"
              accessibilityLabel="Уменьшить срезку на 1%"
              className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
            >
              <Minus size={14} color="#34302B" />
            </Pressable>
            <Text className="text-sm font-bold text-[#34302B] font-display min-w-[34px] text-center">
              {displayTrimLoss}%
            </Text>
            <Pressable
              onPress={() => {
                const next = Math.min(30, displayTrimLoss + 1);
                setDisplayTrimLoss(next);
                onTrimLossChange(next);
                triggerHaptic();
              }}
              accessibilityRole="button"
              accessibilityLabel="Увеличить срезку на 1%"
              className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
            >
              <Plus size={14} color="#34302B" />
            </Pressable>
          </View>
        </View>
        <View className="min-h-[48px] justify-center">
          <Slider
            minimumValue={0}
            maximumValue={30}
            step={1}
            value={trimLossPct}
            onValueChange={(val) => {
              setDisplayTrimLoss(Math.round(val));
            }}
            onSlidingComplete={(val) => {
              const rounded = Math.round(val);
              setDisplayTrimLoss(rounded);
              onTrimLossChange(rounded);
              triggerHaptic();
            }}
            minimumTrackTintColor="#526D4E"
            maximumTrackTintColor="rgba(88,80,72,0.15)"
            thumbTintColor="#526D4E"
            accessibilityLabel="Слайдер срезки купола"
            accessibilityRole="adjustable"
          />
        </View>
      </View>

      {/* Информационная плашка полезного выхода */}
      <View className="rounded-xl bg-[#FAF7F2] p-3 border border-[rgba(88,80,72,0.08)] flex-row justify-between items-center">
        <View className="flex-1 mr-2">
          <Text className="text-xs text-[#7F776E] font-sans">{usefulLabel}</Text>
          <Text className="text-sm font-bold text-[#34302B] font-display mt-0.5">
            {lossResult.netOutputWeightGrams}
            {NBSP}г из {lossResult.rawBatchWeightGrams}
            {NBSP}г
          </Text>
        </View>
        <View className="items-end shrink-0" style={{ flexShrink: 0 }}>
          <Text className="text-xs text-[#7F776E] font-sans">Скрытое удорожание:</Text>
          <Text className="text-sm font-bold text-[#C4552D] font-display mt-0.5">
            +{withNonBreakingRuble(`${effectiveDeltaRub} ₽`)} (+
            {Math.round((lossResult.lossMultiplier - 1) * 100)}%)
          </Text>
        </View>
      </View>
    </KitchenCard>
  );
};

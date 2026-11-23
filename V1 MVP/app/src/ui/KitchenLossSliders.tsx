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
import { Flame } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

export interface KitchenLossSlidersProps {
  bakeLossPct: number;
  trimLossPct: number;
  rawCostRub: number;
  rawBatchWeightGrams: number;
  category?: SubRecipeCategory;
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
    label: `Крем / Начинка (0%${NBSP}/${NBSP}0%)`,
    accessibilityLabel: 'Пресет потерь: Крем и начинки (0% потерь)',
  },
];

export const KitchenLossSliders: React.FC<KitchenLossSlidersProps> = ({
  bakeLossPct,
  trimLossPct,
  rawCostRub,
  rawBatchWeightGrams,
  category = 'sponge',
  onBakeLossChange,
  onTrimLossChange,
  onSelectCategoryPreset,
  testID = 'kitchen-loss-sliders',
}) => {
  const [localBakeLoss, setLocalBakeLoss] = useState(bakeLossPct);
  const [localTrimLoss, setLocalTrimLoss] = useState(trimLossPct);
  const isDraggingBakeRef = useRef(false);
  const isDraggingTrimRef = useRef(false);

  useEffect(() => {
    if (!isDraggingBakeRef.current) {
      setLocalBakeLoss(bakeLossPct);
    }
  }, [bakeLossPct]);

  useEffect(() => {
    if (!isDraggingTrimRef.current) {
      setLocalTrimLoss(trimLossPct);
    }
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
    bakeLossPct: localBakeLoss,
    trimLossPct: localTrimLoss,
  });

  const handlePresetPress = (targetCategory: SubRecipeCategory) => {
    triggerHaptic();
    const presetConfig = getDefaultLossConfigForCategory(targetCategory);
    setLocalBakeLoss(presetConfig.bakeLossPct);
    setLocalTrimLoss(presetConfig.trimLossPct);
    if (onSelectCategoryPreset) {
      onSelectCategoryPreset(targetCategory, presetConfig);
      return;
    }
    onBakeLossChange(presetConfig.bakeLossPct);
    onTrimLossChange(presetConfig.trimLossPct);
  };

  return (
    <KitchenCard testID={testID} className="mb-4 bg-white/80 border border-[rgba(88,80,72,0.1)]">
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center gap-2 flex-1 mr-2">
          <View className="w-8 h-8 rounded-lg bg-[#C4552D]/10 items-center justify-center">
            <Flame size={18} color="#C4552D" />
          </View>
          <Text className="text-base font-bold text-[#34302B] font-display flex-shrink">
            Кулинарные потери выпечки
          </Text>
        </View>
        <View className="rounded-full bg-[#FAF7F2] px-2.5 py-1 border border-[rgba(88,80,72,0.1)]">
          <Text className="text-xs font-semibold text-[#C4552D] font-display">
            -{lossResult.totalLossPercentage}% массы
          </Text>
        </View>
      </View>

      {/* Быстрые пресеты по категории полуфабриката */}
      <View className="flex-row flex-wrap gap-2 mb-3">
        {LOSS_PRESET_BUTTONS.map((preset) => {
          const isSelected =
            preset.category === 'sponge' ? category === 'sponge' : category !== 'sponge';
          return (
            <Pressable
              key={preset.category}
              testID={`loss-preset-${preset.category}`}
              onPress={() => handlePresetPress(preset.category)}
              accessibilityRole="button"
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
          <Text className="text-sm font-bold text-[#34302B] font-display">{localBakeLoss}%</Text>
        </View>
        <View className="min-h-[48px] justify-center">
          <Slider
            minimumValue={0}
            maximumValue={30}
            step={1}
            value={localBakeLoss}
            onSlidingStart={() => {
              isDraggingBakeRef.current = true;
            }}
            onValueChange={(val) => {
              setLocalBakeLoss(Math.round(val));
            }}
            onSlidingComplete={(val) => {
              isDraggingBakeRef.current = false;
              const rounded = Math.round(val);
              setLocalBakeLoss(rounded);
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
          <Text className="text-sm font-bold text-[#34302B] font-display">{localTrimLoss}%</Text>
        </View>
        <View className="min-h-[48px] justify-center">
          <Slider
            minimumValue={0}
            maximumValue={30}
            step={1}
            value={localTrimLoss}
            onSlidingStart={() => {
              isDraggingTrimRef.current = true;
            }}
            onValueChange={(val) => {
              setLocalTrimLoss(Math.round(val));
            }}
            onSlidingComplete={(val) => {
              isDraggingTrimRef.current = false;
              const rounded = Math.round(val);
              setLocalTrimLoss(rounded);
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
          <Text className="text-xs text-[#7F776E] font-sans">
            {category === 'sponge' ? 'Полезный бисквит:' : 'Полезный выход:'}
          </Text>
          <Text className="text-sm font-bold text-[#34302B] font-display mt-0.5">
            {lossResult.netOutputWeightGrams}
            {NBSP}г из {lossResult.rawBatchWeightGrams}
            {NBSP}г
          </Text>
        </View>
        <View className="items-end shrink-0" style={{ flexShrink: 0 }}>
          <Text className="text-xs text-[#7F776E] font-sans">Скрытое удорожание:</Text>
          <Text className="text-sm font-bold text-[#C4552D] font-display mt-0.5">
            +{withNonBreakingRuble(`${lossResult.deltaRub} ₽`)} (+
            {Math.round((lossResult.lossMultiplier - 1) * 100)}%)
          </Text>
        </View>
      </View>
    </KitchenCard>
  );
};

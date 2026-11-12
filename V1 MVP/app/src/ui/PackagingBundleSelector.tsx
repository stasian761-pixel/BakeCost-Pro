import {
  type PackagingBundleItem,
  type PackagingBundlePreset,
  calculatePackagingCost,
  getAllPackagingPresets,
} from '@/core/services/packaging-bundles';
import { KitchenCard } from '@/ui/KitchenCard';
import { formatCurrency } from '@/utils/currency';
import * as Haptics from 'expo-haptics';
import { Check, ChevronDown, ChevronUp, Package, Plus } from 'lucide-react-native';
import type React from 'react';
import { useState } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';

export interface PackagingBundleSelectorProps {
  presets?: readonly PackagingBundlePreset[];
  selectedPresetId: string;
  activeItemIds: readonly string[];
  customItems?: readonly PackagingBundleItem[];
  onSelectPreset: (presetId: string) => void;
  onToggleItem: (itemId: string) => void;
  onAddCustomItem?: (name: string, priceRub: number) => void;
  testID?: string;
}

export const PackagingBundleSelector: React.FC<PackagingBundleSelectorProps> = ({
  presets,
  selectedPresetId,
  activeItemIds,
  customItems = [],
  onSelectPreset,
  onToggleItem,
  onAddCustomItem,
  testID = 'packaging-bundle-selector',
}) => {
  const [isAccordionOpen, setIsAccordionOpen] = useState(false);
  const [isCustomFormOpen, setIsCustomFormOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customPriceText, setCustomPriceText] = useState('');

  const availablePresets = presets && presets.length > 0 ? presets : getAllPackagingPresets();
  const currentPreset =
    availablePresets.find((p) => p.id === selectedPresetId) ?? availablePresets[0];
  const combinedItems = [...currentPreset.items, ...customItems];
  const totalPackagingCost = calculatePackagingCost(combinedItems, [...activeItemIds]);

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      } catch {
        // Safe fallback on devices without vibration motor
      }
    }
  };

  const handleCreateCustomItem = () => {
    if (!onAddCustomItem) return;
    const trimmedName = customName.trim();
    const parsedPrice = Number.parseFloat(customPriceText.replace(',', '.'));
    if (!trimmedName || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      return;
    }
    triggerHaptic();
    onAddCustomItem(trimmedName, parsedPrice);
    setCustomName('');
    setCustomPriceText('');
    setIsCustomFormOpen(false);
  };

  return (
    <KitchenCard testID={testID} className="mb-4 bg-white/80 border border-[rgba(88,80,72,0.1)]">
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center gap-2 flex-1 mr-2">
          <View className="w-8 h-8 rounded-lg bg-[#526D4E]/10 items-center justify-center">
            <Package size={18} color="#526D4E" />
          </View>
          <Text className="text-base font-bold text-[#34302B] font-display flex-shrink">
            Упаковка и тара
          </Text>
        </View>
        <View className="shrink-0" style={{ flexShrink: 0 }}>
          <Text className="text-sm font-bold text-[#526D4E] font-display">
            {formatCurrency(totalPackagingCost, { decimals: 0 })}
          </Text>
        </View>
      </View>

      {/* Чипы быстрого выбора пресетов упаковки */}
      <View className="flex-row flex-wrap gap-2 mb-3">
        {availablePresets.map((preset) => {
          const isSelected = selectedPresetId === preset.id;
          return (
            <Pressable
              key={preset.id}
              testID={`packaging-preset-${preset.id}`}
              onPress={() => {
                triggerHaptic();
                onSelectPreset(preset.id);
              }}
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
                  isSelected ? 'text-[#FCFBF9]' : 'text-[#34302B]'
                }`}
              >
                {preset.title} ({formatCurrency(preset.defaultTotalRub, { decimals: 0 })})
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Аккордеон состава выбранного комплекта */}
      {combinedItems.length > 0 && (
        <View className="rounded-xl border border-[rgba(88,80,72,0.1)] bg-[#FAF7F2]/60 overflow-hidden">
          <Pressable
            onPress={() => {
              triggerHaptic();
              setIsAccordionOpen((prev) => !prev);
            }}
            accessibilityRole="button"
            accessibilityLabel="Состав комплекта упаковки"
            className="min-h-[48px] p-3 flex-row items-center justify-between"
          >
            <Text className="text-xs font-semibold text-[#7F776E] font-sans">
              Состав комплекта (
              {combinedItems.filter((item) => activeItemIds.includes(item.id)).length} из{' '}
              {combinedItems.length})
            </Text>
            {isAccordionOpen ? (
              <ChevronUp size={16} color="#7F776E" />
            ) : (
              <ChevronDown size={16} color="#7F776E" />
            )}
          </Pressable>

          {isAccordionOpen && (
            <View className="p-3 pt-0 border-t border-[rgba(88,80,72,0.06)] space-y-2">
              {combinedItems.map((item) => {
                const isChecked = activeItemIds.includes(item.id);
                return (
                  <Pressable
                    key={item.id}
                    testID={`packaging-item-${item.id}`}
                    onPress={() => {
                      triggerHaptic();
                      onToggleItem(item.id);
                    }}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isChecked }}
                    accessibilityLabel={`Расходник: ${item.name}`}
                    className="min-h-[48px] flex-row items-center justify-between py-1"
                  >
                    <View className="flex-row items-center gap-2 flex-1 mr-2">
                      <View
                        className={`w-5 h-5 rounded-md border items-center justify-center ${
                          isChecked
                            ? 'bg-[#526D4E] border-[#526D4E]'
                            : 'bg-white border-[rgba(88,80,72,0.3)]'
                        }`}
                      >
                        {isChecked && <Check size={14} color="#FCFBF9" />}
                      </View>
                      <Text
                        className={`text-xs font-sans flex-shrink ${
                          isChecked ? 'text-[#34302B]' : 'text-[#7F776E] line-through'
                        }`}
                      >
                        {item.name}
                      </Text>
                    </View>
                    <View className="shrink-0" style={{ flexShrink: 0 }}>
                      <Text className="text-xs font-semibold text-[#34302B] font-display ml-2">
                        {formatCurrency(item.priceRub, { decimals: 0 })}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}

              {onAddCustomItem && !isCustomFormOpen && (
                <Pressable
                  testID="add-custom-packaging-toggle"
                  onPress={() => {
                    triggerHaptic();
                    setIsCustomFormOpen(true);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Добавить свой элемент упаковки"
                  className="min-h-[48px] mt-1 px-3 py-2 rounded-xl border border-dashed border-[rgba(88,80,72,0.25)] flex-row items-center justify-center gap-1.5"
                >
                  <Plus size={16} color="#526D4E" />
                  <Text className="text-xs font-semibold text-[#526D4E] font-display">
                    Добавить топпер / коробку
                  </Text>
                </Pressable>
              )}

              {onAddCustomItem && isCustomFormOpen && (
                <View className="mt-2 p-2.5 rounded-xl bg-white border border-[rgba(88,80,72,0.12)] gap-2">
                  <TextInput
                    value={customName}
                    onChangeText={setCustomName}
                    placeholder="Название (напр. Топпер)"
                    placeholderTextColor="#7F776E"
                    className="min-h-[48px] px-3 rounded-lg bg-[#FAF7F2] text-xs text-[#34302B] font-sans border border-[rgba(88,80,72,0.12)]"
                    accessibilityLabel="Название расходника упаковки"
                  />
                  <View className="flex-row gap-2">
                    <TextInput
                      value={customPriceText}
                      onChangeText={setCustomPriceText}
                      placeholder="Цена, ₽"
                      placeholderTextColor="#7F776E"
                      keyboardType="decimal-pad"
                      className="flex-1 min-h-[48px] px-3 rounded-lg bg-[#FAF7F2] text-xs text-[#34302B] font-display border border-[rgba(88,80,72,0.12)]"
                      accessibilityLabel="Цена расходника упаковки"
                    />
                    <Pressable
                      testID="submit-custom-packaging-item"
                      onPress={handleCreateCustomItem}
                      accessibilityRole="button"
                      accessibilityLabel="Сохранить расходник упаковки"
                      className="min-h-[48px] px-4 rounded-lg bg-[#526D4E] items-center justify-center"
                    >
                      <Text className="text-xs font-bold text-[#FCFBF9] font-display">
                        Добавить
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )}
            </View>
          )}
        </View>
      )}
    </KitchenCard>
  );
};

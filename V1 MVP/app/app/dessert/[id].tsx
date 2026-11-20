import {
  type DessertDetailsView,
  getDessertDetailsById,
} from '@/core/repositories/desserts-repository';
import { roundCurrency } from '@/core/services/pricing-math';
import { KitchenButton, KitchenCard, KitchenScreen } from '@/ui';
import { formatCurrency } from '@/utils/currency';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Cake, Calculator, Check, Layers, TrendingDown, TrendingUp } from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

export default function DessertDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [details, setDetails] = useState<DessertDetailsView | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);

  const loadDetails = useCallback(async () => {
    if (!id) {
      setIsLoading(false);
      return;
    }

    try {
      const loaded = await getDessertDetailsById(id);
      setDetails(loaded);
    } catch (error) {
      console.error('[DessertDetailScreen] Ошибка загрузки рецепта:', error);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void loadDetails();
    }, [loadDetails]),
  );

  const handleGoBack = () => {
    if (typeof router.canGoBack === 'function') {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)/desserts');
      }
    } else {
      router.back();
    }
  };

  if (isLoading) {
    return (
      <KitchenScreen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#C4552D" />
        </View>
      </KitchenScreen>
    );
  }

  if (!details) {
    return (
      <KitchenScreen>
        <View className="flex-1 justify-center">
          <KitchenCard className="mb-6">
            <Text className="text-lg font-bold text-[#34302B] mb-2">Десерт не найден</Text>
            <Text className="text-sm text-[#7F776E]">
              Рецепт с идентификатором «{id ?? 'неизвестно'}» отсутствует в каталоге.
            </Text>
          </KitchenCard>
          <KitchenButton
            title="Вернуться назад"
            variant="secondary"
            size="large"
            icon={<ArrowLeft color="#34302B" size={20} />}
            onPress={handleGoBack}
          />
        </View>
      </KitchenScreen>
    );
  }

  const { dessert, components, rawIngredientsCostRub } = details;
  const hasHistory =
    dessert.previousCostPriceRub !== null &&
    Math.abs(dessert.calculatedCostPriceRub - dessert.previousCostPriceRub) >= 0.01;
  const delta =
    dessert.previousCostPriceRub !== null
      ? roundCurrency(dessert.calculatedCostPriceRub - dessert.previousCostPriceRub)
      : 0;

  return (
    <KitchenScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <KitchenCard className="mb-4">
          <View className="flex-row items-center mb-2">
            <Cake size={24} color="#C4552D" />
            <Text className="text-xl font-bold text-[#34302B] ml-2 flex-1">{dessert.name}</Text>
          </View>
          {dessert.flavorDescription ? (
            <Text className="text-sm text-[#7F776E] mb-3">{dessert.flavorDescription}</Text>
          ) : null}

          <View className="flex-row flex-wrap gap-3 pt-3 border-t border-[rgba(88,80,72,0.1)]">
            <View className="flex-1 min-w-[120px]">
              <Text className="text-xs text-[#7F776E]">Полная себестоимость</Text>
              <Text className="text-base font-bold text-[#34302B]" style={{ flexShrink: 0 }}>
                {formatCurrency(dessert.calculatedCostPriceRub, { decimals: 'auto' })}
              </Text>
            </View>
            <View className="flex-1 min-w-[120px]">
              <Text className="text-xs text-[#7F776E]">Цена розницы</Text>
              <Text className="text-base font-bold text-[#C4552D]" style={{ flexShrink: 0 }}>
                {formatCurrency(dessert.recommendedSellingPriceRub, { decimals: 0 })}
              </Text>
            </View>
            <View className="flex-1 min-w-[120px]">
              <Text className="text-xs text-[#7F776E]">Чистая прибыль</Text>
              <Text className="text-base font-bold text-[#4E8657]" style={{ flexShrink: 0 }}>
                {formatCurrency(dessert.netProfitRub, { decimals: 'auto' })}
              </Text>
            </View>
          </View>

          {hasHistory && dessert.previousCostPriceRub !== null && (
            <View
              className={`mt-3 rounded-xl px-3 py-2.5 border flex-row items-center gap-2 ${
                delta > 0 ? 'bg-[#FFF5EC] border-[#E8CBB5]' : 'bg-[#EEF6F0] border-[#8AC095]'
              }`}
            >
              {delta > 0 ? (
                <TrendingUp size={16} color="#C4552D" />
              ) : (
                <TrendingDown size={16} color="#4E8657" />
              )}
              <Text
                className={`text-xs font-semibold flex-1 ${
                  delta > 0 ? 'text-[#9A3F1F]' : 'text-[#35633D]'
                }`}
              >
                {`Пересчет по новым ценам: Было ${formatCurrency(dessert.previousCostPriceRub, { decimals: 'auto' })} ➔ Стало ${formatCurrency(dessert.calculatedCostPriceRub, { decimals: 'auto' })} (${delta > 0 ? '+' : ''}${formatCurrency(delta, { decimals: 'auto' })})`}
              </Text>
            </View>
          )}
        </KitchenCard>

        <KitchenCard className="mb-4">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <Layers size={18} color="#34302B" />
              <Text className="font-bold text-[#34302B] text-base">Слои и ингредиенты</Text>
            </View>
            <Text className="text-xs font-bold text-[#7F776E]" style={{ flexShrink: 0 }}>
              {formatCurrency(rawIngredientsCostRub, { decimals: 'auto' })}
            </Text>
          </View>
          <View className="gap-2.5">
            {components.map((comp) => (
              <View
                key={comp.id}
                className="flex-row items-center justify-between py-2 border-b border-[rgba(88,80,72,0.08)]"
              >
                <View className="flex-1 mr-3">
                  <Text className="text-sm font-semibold text-[#34302B]">{comp.title}</Text>
                  <Text className="text-xs text-[#7F776E]">
                    {comp.componentType === 'sub_recipe' ? 'Полуфабрикат' : 'Сырье'} ·{' '}
                    {comp.quantityGOrUnits} {comp.unitLabel}
                  </Text>
                </View>
                <Text className="text-sm font-bold text-[#34302B]" style={{ flexShrink: 0 }}>
                  {formatCurrency(comp.computedCostRub, { decimals: 'auto' })}
                </Text>
              </View>
            ))}
          </View>
        </KitchenCard>

        <KitchenCard className="mb-6">
          <Text className="font-bold text-[#34302B] text-base mb-2">Накладные и работа</Text>
          <View className="gap-1.5">
            <Text className="text-sm text-[#7F776E]">
              • Упаковка: {formatCurrency(dessert.packagingCostRub, { decimals: 'auto' })}
            </Text>
            <Text className="text-sm text-[#7F776E]">
              • Декор: {formatCurrency(dessert.customDecorCostRub, { decimals: 'auto' })}
            </Text>
            <Text className="text-sm text-[#7F776E]">
              • Работа ({dessert.laborHours} ч):{' '}
              {formatCurrency(dessert.laborCostRub, { decimals: 'auto' })}
            </Text>
            <Text className="text-sm text-[#7F776E]">
              • Целевая маржа: {dessert.targetMarginPercent}% · Налог: {dessert.taxRatePercent}%
            </Text>
          </View>
        </KitchenCard>

        <View className="gap-3">
          <KitchenButton
            testID="dessert-edit-in-calculator-btn"
            title={isEditing ? '✓ Открываем калькулятор...' : 'Редактировать в калькуляторе'}
            variant={isEditing ? 'success' : 'primary'}
            size="large"
            icon={
              isEditing ? (
                <Check color="#FCFBF9" size={20} />
              ) : (
                <Calculator color="#FCFBF9" size={20} />
              )
            }
            onPress={() => {
              setIsEditing(true);
              router.push({
                pathname: '/(tabs)/calculator',
                params: { dessertId: dessert.id },
              });
            }}
          />
          <KitchenButton
            title="Вернуться назад"
            variant="secondary"
            size="large"
            icon={<ArrowLeft color="#34302B" size={20} />}
            onPress={handleGoBack}
          />
        </View>
      </ScrollView>
    </KitchenScreen>
  );
}

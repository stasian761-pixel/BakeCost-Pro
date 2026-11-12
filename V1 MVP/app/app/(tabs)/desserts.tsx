import {
  type CatalogSubRecipeItem,
  type DessertRecord,
  getCatalogDesserts,
  getCatalogSubRecipes,
} from '@/core/repositories/desserts-repository';
import { roundCurrency } from '@/core/services/pricing-math';
import { KitchenScreen } from '@/ui';
import { formatCurrency } from '@/utils/currency';
import { formatCountRu } from '@/utils/pluralize';
import { useFocusEffect, useRouter } from 'expo-router';
import { CookingPot, Plus, Search, TrendingDown, TrendingUp, X } from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

type CategoryFilterId = 'all' | 'cake' | 'bento' | 'cupcakes' | 'cheesecake';

const CATEGORY_TABS: readonly { id: CategoryFilterId; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'cake', label: 'Торты' },
  { id: 'bento', label: 'Бенто' },
  { id: 'cupcakes', label: 'Капкейки' },
  { id: 'cheesecake', label: 'Чизкейки' },
];

const CATEGORY_LABELS: Record<DessertRecord['category'], string> = {
  cake: 'Торт',
  bento: 'Бенто',
  cupcakes: 'Капкейки',
  cheesecake: 'Чизкейк',
  tart: 'Тарт',
  other: 'Десерт',
};

const TONE_BG_BY_CATEGORY: Record<DessertRecord['category'], string> = {
  cake: 'bg-[#E8CBB5]',
  bento: 'bg-[#F0D5C3]',
  cupcakes: 'bg-[#CAE6CF]',
  cheesecake: 'bg-[#E6DEC8]',
  tart: 'bg-[#E8CBB5]',
  other: 'bg-[#EEEAE3]',
};

function formatWeightLabel(weightKg: number): string {
  if (weightKg >= 1) {
    const cleanKg = Number(weightKg.toFixed(2));
    return `${cleanKg} кг`;
  }
  return `${Math.round(weightKg * 1000)} г`;
}

export default function DessertsScreen() {
  const router = useRouter();
  const [segment, setSegment] = useState<'desserts' | 'prep'>('desserts');
  const [activeCategory, setActiveCategory] = useState<CategoryFilterId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dessertsList, setDessertsList] = useState<DessertRecord[]>([]);
  const [subRecipesList, setSubRecipesList] = useState<CatalogSubRecipeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadCatalog = useCallback(async () => {
    try {
      const [loadedDesserts, loadedSubs] = await Promise.all([
        getCatalogDesserts({
          category: activeCategory,
          searchQuery,
        }),
        getCatalogSubRecipes(searchQuery),
      ]);
      setDessertsList(loadedDesserts);
      setSubRecipesList(loadedSubs);
    } catch (error) {
      console.error('[DessertsScreen] Ошибка загрузки каталога:', error);
    } finally {
      setIsLoading(false);
    }
  }, [activeCategory, searchQuery]);

  useFocusEffect(
    useCallback(() => {
      void loadCatalog();
    }, [loadCatalog]),
  );

  const headerSubtitle =
    segment === 'desserts'
      ? formatCountRu(dessertsList.length, ['рецепт', 'рецепта', 'рецептов'])
      : formatCountRu(subRecipesList.length, ['заготовка', 'заготовки', 'заготовок']);

  return (
    <KitchenScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 96 }}
      >
        {/* App Header */}
        <View className="flex-row items-center justify-between pt-2 pb-3">
          <View>
            <Text className="text-xs font-semibold text-[#4E8657]">{headerSubtitle}</Text>
            <Text className="font-display text-2xl font-semibold text-[#34302B]">
              Каталог десертов
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/(tabs)/calculator')}
            className="w-12 h-12 rounded-full bg-[#C4552D] items-center justify-center active:scale-95 shadow-sm"
            accessibilityRole="button"
            accessibilityLabel="Добавить рецепт"
          >
            <Plus size={20} color="#FCFBF9" />
          </Pressable>
        </View>

        {/* Segment Switcher (>= 48 dp) */}
        <View className="flex-row rounded-xl bg-[#EEEAE3] p-1 mt-2 mb-3">
          <Pressable
            onPress={() => setSegment('desserts')}
            className={`flex-1 min-h-[48px] rounded-lg items-center justify-center ${
              segment === 'desserts' ? 'bg-white shadow-sm' : ''
            }`}
            accessibilityRole="tab"
            accessibilityState={{ selected: segment === 'desserts' }}
          >
            <Text
              className={`text-xs font-semibold ${
                segment === 'desserts' ? 'text-[#34302B]' : 'text-[#7F776E]'
              }`}
            >
              Десерты
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSegment('prep')}
            className={`flex-1 min-h-[48px] rounded-lg items-center justify-center ${
              segment === 'prep' ? 'bg-white shadow-sm' : ''
            }`}
            accessibilityRole="tab"
            accessibilityState={{ selected: segment === 'prep' }}
          >
            <Text
              className={`text-xs font-semibold ${
                segment === 'prep' ? 'text-[#34302B]' : 'text-[#7F776E]'
              }`}
            >
              Заготовки
            </Text>
          </Pressable>
        </View>

        {/* Search Bar (>= 48 dp) */}
        <View className="min-h-[48px] rounded-xl border border-[rgba(88,80,72,0.14)] bg-white/80 px-3 flex-row items-center">
          <Search size={18} color="#7F776E" />
          <TextInput
            testID="desserts-search-input"
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={segment === 'desserts' ? 'Найти рецепт' : 'Найти заготовку'}
            placeholderTextColor="#7F776E"
            className="flex-1 ml-2 text-sm text-[#34302B] font-medium py-2"
          />
          {searchQuery.length > 0 && (
            <Pressable
              onPress={() => setSearchQuery('')}
              className="w-12 h-12 -mr-2 items-center justify-center"
              accessibilityRole="button"
              accessibilityLabel="Очистить поиск"
            >
              <X size={16} color="#7F776E" />
            </Pressable>
          )}
        </View>

        {/* Category Chips (>= 48 dp) */}
        {segment === 'desserts' && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-3 flex-row pb-1"
          >
            {CATEGORY_TABS.map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setActiveCategory(cat.id)}
                  className={`min-h-[48px] rounded-full px-4 mr-2 items-center justify-center ${
                    isActive ? 'bg-[#C4552D]' : 'border border-[rgba(88,80,72,0.12)] bg-white/75'
                  }`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      isActive ? 'text-[#FCFBF9]' : 'text-[#7F776E]'
                    }`}
                  >
                    {cat.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Items List */}
        {isLoading ? (
          <View className="py-16 items-center justify-center">
            <ActivityIndicator size="large" color="#C4552D" />
          </View>
        ) : (
          <View className="mt-4 gap-3">
            {segment === 'desserts' ? (
              dessertsList.length === 0 ? (
                <View className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/75 p-6 items-center">
                  <Text className="font-display font-semibold text-base text-[#34302B] text-center">
                    Подходящие десерты не найдены
                  </Text>
                  <Text className="text-xs text-[#7F776E] text-center mt-1">
                    Измените фильтр категории или создайте новый расчет в калькуляторе
                  </Text>
                </View>
              ) : (
                dessertsList.map((d) => {
                  const hasHistory =
                    d.previousCostPriceRub !== null &&
                    Math.abs(d.calculatedCostPriceRub - d.previousCostPriceRub) >= 0.01;
                  const delta =
                    d.previousCostPriceRub !== null
                      ? roundCurrency(d.calculatedCostPriceRub - d.previousCostPriceRub)
                      : 0;
                  const isPriceIncrease = delta > 0;
                  const toneBg = TONE_BG_BY_CATEGORY[d.category] ?? 'bg-[#E8CBB5]';
                  const categoryLabel = CATEGORY_LABELS[d.category] ?? 'Десерт';

                  return (
                    <Pressable
                      key={d.id}
                      testID={`dessert-card-${d.id}`}
                      onPress={() => router.push(`/dessert/${d.id}`)}
                      className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/80 p-3.5 shadow-sm active:scale-[0.99]"
                      accessibilityRole="button"
                    >
                      <View className="flex-row">
                        <View
                          className={`w-16 h-16 rounded-lg ${toneBg} items-center justify-center mr-3`}
                        >
                          <CookingPot size={24} color="#C4552D" />
                        </View>
                        <View className="flex-1 justify-center">
                          <View className="flex-row items-center justify-between gap-2">
                            <Text className="font-display font-semibold text-sm text-[#34302B] flex-1 mr-2">
                              {d.name}
                            </Text>
                            <Text
                              className="text-xs font-bold text-[#4E8657] shrink-0"
                              style={{ flexShrink: 0 }}
                            >
                              {Math.round(d.targetMarginPercent)}%
                            </Text>
                          </View>
                          <Text className="text-xs text-[#7F776E] mt-0.5">
                            {formatWeightLabel(d.baseWeightKg)} · {categoryLabel}
                          </Text>
                          <View className="flex-row flex-wrap gap-4 mt-2">
                            <Text
                              className="text-xs text-[#34302B] shrink-0"
                              style={{ flexShrink: 0 }}
                            >
                              Себест.{' '}
                              <Text className="font-bold">
                                {formatCurrency(d.calculatedCostPriceRub, { decimals: 'auto' })}
                              </Text>
                            </Text>
                            <Text
                              className="text-xs text-[#34302B] shrink-0"
                              style={{ flexShrink: 0 }}
                            >
                              Цена{' '}
                              <Text className="font-bold">
                                {formatCurrency(d.recommendedSellingPriceRub, { decimals: 0 })}
                              </Text>
                            </Text>
                          </View>
                        </View>
                      </View>

                      {hasHistory && d.previousCostPriceRub !== null && (
                        <View
                          testID={`dessert-delta-${d.id}`}
                          className={`mt-3 rounded-lg px-2.5 py-2 border flex-row items-center gap-2 ${
                            isPriceIncrease
                              ? 'bg-[#FFF5EC] border-[#E8CBB5]'
                              : 'bg-[#EEF6F0] border-[#8AC095]'
                          }`}
                        >
                          {isPriceIncrease ? (
                            <TrendingUp size={14} color="#C4552D" />
                          ) : (
                            <TrendingDown size={14} color="#4E8657" />
                          )}
                          <Text
                            className={`text-xs font-semibold flex-1 ${
                              isPriceIncrease ? 'text-[#9A3F1F]' : 'text-[#35633D]'
                            }`}
                          >
                            {`Было: ${formatCurrency(d.previousCostPriceRub, { decimals: 'auto' })} ➔ Стало: ${formatCurrency(d.calculatedCostPriceRub, { decimals: 'auto' })} (${delta > 0 ? '+' : ''}${formatCurrency(delta, { decimals: 'auto' })})`}
                          </Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })
              )
            ) : subRecipesList.length === 0 ? (
              <View className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/75 p-6 items-center">
                <Text className="font-display font-semibold text-base text-[#34302B] text-center">
                  Заготовки не найдены
                </Text>
              </View>
            ) : (
              subRecipesList.map((sub) => (
                <Pressable
                  key={sub.id}
                  testID={`sub-recipe-card-${sub.id}`}
                  onPress={() =>
                    router.push({
                      pathname: '/(tabs)/calculator',
                      params: { subRecipeId: sub.id },
                    })
                  }
                  className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/80 p-4 shadow-sm active:scale-[0.99]"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="font-display font-semibold text-sm text-[#34302B] flex-1 mr-2">
                      {sub.name}
                    </Text>
                    <Text
                      className="text-sm font-bold text-[#34302B] shrink-0"
                      style={{ flexShrink: 0 }}
                    >
                      {formatCurrency(sub.costPer100gRub, {
                        decimals: 'auto',
                        unitSuffix: '/ 100 г',
                      })}
                    </Text>
                  </View>
                  <Text className="text-xs text-[#7F776E] mt-2">
                    {`Используется в ${formatCountRu(sub.usedInDessertsCount, ['десерте', 'десертах', 'десертах'])} · выход ${sub.outputNetWeightG} г`}
                  </Text>
                </Pressable>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </KitchenScreen>
  );
}

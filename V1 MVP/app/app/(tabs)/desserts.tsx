import {
  type CatalogSubRecipeItem,
  type DessertRecord,
  deleteDessertById,
  deleteSubRecipeById,
  getCatalogDesserts,
  getCatalogSubRecipes,
  updateSubRecipeLossesAndCascade,
} from '@/core/repositories/desserts-repository';
import {
  type SubRecipeCategory,
  computeCulinaryLosses,
  inferRawBatchWeightFromNetOutput,
} from '@/core/services/culinary-loss-engine';
import { roundCurrency } from '@/core/services/pricing-math';
import { useOrderTemplatesStore } from '@/core/store/order-templates-store';
import { KitchenScreen } from '@/ui';
import { formatCurrency } from '@/utils/currency';
import { formatCountRu } from '@/utils/pluralize';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  Check,
  CookingPot,
  Edit3,
  Minus,
  Plus,
  Scale,
  Search,
  Sliders,
  Star,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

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

const SUB_CATEGORY_LABELS: Record<SubRecipeCategory, string> = {
  sponge: 'Бисквит / Корж',
  cream: 'Крем / Начинка',
  confit: 'Конфи / Ягоды',
  caramel: 'Карамель / Пралине',
  crunch: 'Хрустящий слой',
  syrup: 'Пропитка / Сироп',
  other: 'Полуфабрикат',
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

  // Хранилище быстрых шаблонов заказов
  const isTemplate = useOrderTemplatesStore((state) => state.isTemplate);
  const toggleTemplate = useOrderTemplatesStore((state) => state.toggleTemplate);

  // Состояние модального окна редактирования заготовки
  const [editingSubRecipe, setEditingSubRecipe] = useState<CatalogSubRecipeItem | null>(null);
  const [subBakeLoss, setSubBakeLoss] = useState<number>(0);
  const [subTrimLoss, setSubTrimLoss] = useState<number>(0);
  const [subCategory, setSubCategory] = useState<SubRecipeCategory>('cream');
  const [subToast, setSubToast] = useState<string | null>(null);
  const [isSavingSub, setIsSavingSub] = useState<boolean>(false);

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

  const handleToggleTemplate = (dessertId: string) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    toggleTemplate(dessertId);
  };

  const handleDeleteDessert = (dessertId: string, dessertName: string) => {
    const doDelete = async () => {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      }
      await deleteDessertById(dessertId);
      await loadCatalog();
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Удалить рецепт «${dessertName}» из каталога?`)) {
        void doDelete();
      }
    } else {
      Alert.alert(
        'Удалить рецепт?',
        `Вы уверены, что хотите удалить «${dessertName}» из каталога?`,
        [
          { text: 'Отмена', style: 'cancel' },
          { text: 'Удалить', style: 'destructive', onPress: () => void doDelete() },
        ],
      );
    }
  };

  const handleOpenSubModal = (sub: CatalogSubRecipeItem) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setEditingSubRecipe(sub);
    setSubBakeLoss(sub.bakeLossPct);
    setSubTrimLoss(sub.trimLossPct);
    setSubCategory(sub.category as SubRecipeCategory);
  };

  const handleSaveSubRecipe = async () => {
    if (!editingSubRecipe) return;
    setIsSavingSub(true);
    try {
      const rawBatchWeightG = inferRawBatchWeightFromNetOutput(
        editingSubRecipe.outputNetWeightG,
        editingSubRecipe.bakeLossPct,
        editingSubRecipe.trimLossPct,
      );

      await updateSubRecipeLossesAndCascade({
        subRecipeId: editingSubRecipe.id,
        bakeLossPct: subBakeLoss,
        trimLossPct: subTrimLoss,
        category: subCategory,
        rawBatchWeightGrams: rawBatchWeightG,
      });

      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }

      setSubToast('✓ Заготовка сохранена, связанные десерты пересчитаны!');
      setTimeout(() => {
        setSubToast(null);
        setEditingSubRecipe(null);
      }, 1200);

      await loadCatalog();
    } catch (e) {
      console.error('[DessertsScreen] Ошибка сохранения заготовки:', e);
      Alert.alert('Ошибка', 'Не удалось сохранить параметры заготовки');
    } finally {
      setIsSavingSub(false);
    }
  };

  const handleDeleteSubRecipe = (subId: string, subName: string) => {
    const doDelete = async () => {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      }
      await deleteSubRecipeById(subId);
      setEditingSubRecipe(null);
      await loadCatalog();
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Удалить заготовку «${subName}»?`)) {
        void doDelete();
      }
    } else {
      Alert.alert(
        'Удалить заготовку?',
        `Вы уверены, что хотите удалить «${subName}»?`,
        [
          { text: 'Отмена', style: 'cancel' },
          { text: 'Удалить', style: 'destructive', onPress: () => void doDelete() },
        ],
      );
    }
  };

  // Расчет на лету себестоимости и выхода для редактируемой заготовки
  const subLiveCalculation = useMemo(() => {
    if (!editingSubRecipe) return null;
    const rawBatchWeightG = inferRawBatchWeightFromNetOutput(
      editingSubRecipe.outputNetWeightG,
      editingSubRecipe.bakeLossPct,
      editingSubRecipe.trimLossPct,
    );
    return computeCulinaryLosses(editingSubRecipe.computedCostRub, rawBatchWeightG, {
      bakeLossPct: subBakeLoss,
      trimLossPct: subTrimLoss,
    });
  }, [editingSubRecipe, subBakeLoss, subTrimLoss]);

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
            testID="add-dessert-header-btn"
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
                  const isMarkedAsTemplate = isTemplate(d.id);

                  return (
                    <View
                      key={d.id}
                      className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/80 shadow-sm overflow-hidden"
                    >
                      <Pressable
                        testID={`dessert-card-${d.id}`}
                        onPress={() => router.push(`/dessert/${d.id}`)}
                        className="p-3.5 active:bg-[#FAF7F2]"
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

                      {/* Панель действий десерта: Шаблон для заказов, Редактировать, Удалить */}
                      <View className="flex-row items-center justify-between px-3.5 py-2 bg-[#F9F7F4] border-t border-[rgba(88,80,72,0.08)]">
                        {/* Кнопка быстрого шаблона заказа */}
                        <Pressable
                          testID={`toggle-template-btn-${d.id}`}
                          onPress={() => handleToggleTemplate(d.id)}
                          hitSlop={6}
                          className={`flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-lg border active:scale-95 ${
                            isMarkedAsTemplate
                              ? 'bg-[#FEF3C7] border-[#F59E0B]/50'
                              : 'bg-white border-[rgba(88,80,72,0.15)]'
                          }`}
                          accessibilityRole="button"
                          accessibilityLabel={
                            isMarkedAsTemplate ? 'Убрать из шаблонов заказов' : 'В шаблоны заказов'
                          }
                        >
                          <Star
                            size={14}
                            color={isMarkedAsTemplate ? '#D97706' : '#7F776E'}
                            fill={isMarkedAsTemplate ? '#D97706' : 'transparent'}
                          />
                          <Text
                            className={`text-[11px] font-semibold ${
                              isMarkedAsTemplate ? 'text-[#B45309]' : 'text-[#7F776E]'
                            }`}
                          >
                            {isMarkedAsTemplate ? '★ В шаблонах' : 'В шаблоны'}
                          </Text>
                        </Pressable>

                        <View className="flex-row items-center gap-2">
                          {/* Кнопка перехода в калькулятор для редактирования десерта */}
                          <Pressable
                            testID={`edit-dessert-btn-${d.id}`}
                            onPress={() => router.push(`/(tabs)/calculator?dessertId=${d.id}`)}
                            hitSlop={6}
                            className="flex-row items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[rgba(88,80,72,0.15)] active:scale-95"
                            accessibilityRole="button"
                            accessibilityLabel={`Редактировать ${d.name}`}
                          >
                            <Edit3 size={13} color="#34302B" />
                            <Text className="text-[11px] font-semibold text-[#34302B]">Правка</Text>
                          </Pressable>

                          {/* Кнопка удаления десерта */}
                          <Pressable
                            testID={`delete-dessert-btn-${d.id}`}
                            onPress={() => handleDeleteDessert(d.id, d.name)}
                            hitSlop={6}
                            className="w-8 h-8 rounded-lg bg-white border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-95"
                            accessibilityRole="button"
                            accessibilityLabel={`Удалить ${d.name}`}
                          >
                            <Trash2 size={13} color="#C4552D" />
                          </Pressable>
                        </View>
                      </View>
                    </View>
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
                <View
                  key={sub.id}
                  className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/80 p-4 shadow-sm"
                >
                  <Pressable
                    testID={`sub-recipe-card-${sub.id}`}
                    onPress={() => handleOpenSubModal(sub)}
                    className="active:opacity-80"
                  >
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="font-display font-semibold text-base text-[#34302B] flex-1 mr-2">
                        {sub.name}
                      </Text>
                      <Text
                        className="text-sm font-bold text-[#C4552D] shrink-0"
                        style={{ flexShrink: 0 }}
                      >
                        {formatCurrency(sub.costPer100gRub, {
                          decimals: 'auto',
                          unitSuffix: '/ 100 г',
                        })}
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-2 mt-2">
                      <View className="px-2 py-0.5 rounded-md bg-[#EEEAE3]">
                        <Text className="text-[11px] font-medium text-[#7F776E]">
                          {SUB_CATEGORY_LABELS[sub.category as SubRecipeCategory] ??
                            'Полуфабрикат'}
                        </Text>
                      </View>
                      <Text className="text-xs text-[#7F776E]">
                        {`выход ${sub.outputNetWeightG} г`}
                      </Text>
                    </View>
                    <Text className="text-xs text-[#7F776E] mt-1.5">
                      {`Используется в ${formatCountRu(sub.usedInDessertsCount, ['десерте', 'десертах', 'десертах'])}`}
                    </Text>
                  </Pressable>

                  <View className="flex-row items-center justify-between mt-3 pt-2.5 border-t border-[rgba(88,80,72,0.08)]">
                    <Pressable
                      testID={`edit-sub-btn-${sub.id}`}
                      onPress={() => handleOpenSubModal(sub)}
                      hitSlop={6}
                      className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] active:scale-95"
                    >
                      <Sliders size={13} color="#C4552D" />
                      <Text className="text-xs font-semibold text-[#C4552D]">
                        Настроить потери и выход
                      </Text>
                    </Pressable>

                    <Pressable
                      testID={`delete-sub-btn-${sub.id}`}
                      onPress={() => handleDeleteSubRecipe(sub.id, sub.name)}
                      hitSlop={8}
                      className="w-8 h-8 rounded-lg items-center justify-center bg-black/5 active:scale-95"
                      accessibilityLabel={`Удалить заготовку ${sub.name}`}
                    >
                      <Trash2 size={14} color="#7F776E" />
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Модальное окно редактирования заготовки / полуфабриката */}
      <Modal
        visible={Boolean(editingSubRecipe)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingSubRecipe(null)}
      >
        <View className="flex-1 justify-center items-center bg-black/50 p-4">
          <View
            testID="sub-recipe-edit-modal"
            className="w-full max-w-md rounded-2xl bg-[#FCFBF9] p-5 shadow-xl border border-[rgba(88,80,72,0.15)] max-h-[90%]"
          >
            {/* Header */}
            <View className="flex-row items-center justify-between pb-3 border-b border-[rgba(88,80,72,0.1)]">
              <View className="flex-row items-center gap-2 flex-1 mr-2">
                <View className="w-9 h-9 rounded-xl bg-[#C4552D]/15 items-center justify-center">
                  <Scale size={18} color="#C4552D" />
                </View>
                <View className="flex-1">
                  <Text className="text-xs font-semibold text-[#C4552D] uppercase">Заготовка</Text>
                  <Text
                    className="text-base font-bold text-[#34302B] font-display"
                    numberOfLines={1}
                  >
                    {editingSubRecipe?.name}
                  </Text>
                </View>
              </View>
              <Pressable
                testID="close-sub-modal-btn"
                onPress={() => setEditingSubRecipe(null)}
                hitSlop={10}
                className="w-8 h-8 rounded-full items-center justify-center bg-black/5 active:scale-95"
                accessibilityLabel="Закрыть"
              >
                <X size={18} color="#7F776E" />
              </Pressable>
            </View>

            {/* Тост успешного сохранения */}
            {subToast && (
              <View className="mt-3 p-3 rounded-xl bg-[#EAF5EC] border border-[#4E8657]/40 flex-row items-center gap-2">
                <Check size={16} color="#2A5932" />
                <Text className="text-xs font-bold text-[#2A5932] flex-1">{subToast}</Text>
              </View>
            )}

            <ScrollView showsVerticalScrollIndicator={false} className="my-3">
              {/* Категория полуфабриката */}
              <Text className="text-xs font-bold text-[#7F776E] uppercase mb-2">
                Тип полуфабриката:
              </Text>
              <View className="flex-row flex-wrap gap-2 mb-4">
                {(['sponge', 'cream', 'confit', 'caramel', 'syrup'] as SubRecipeCategory[]).map(
                  (cat) => (
                    <Pressable
                      key={cat}
                      onPress={() => setSubCategory(cat)}
                      hitSlop={6}
                      className={`px-3 py-1.5 rounded-lg border active:scale-95 ${
                        subCategory === cat
                          ? 'bg-[#C4552D] border-[#C4552D]'
                          : 'bg-white border-[rgba(88,80,72,0.15)]'
                      }`}
                    >
                      <Text
                        className={`text-xs font-semibold ${
                          subCategory === cat ? 'text-white' : 'text-[#34302B]'
                        }`}
                      >
                        {SUB_CATEGORY_LABELS[cat]}
                      </Text>
                    </Pressable>
                  ),
                )}
              </View>

              {/* Настройка упёка при выпечке (Bake Loss) */}
              <View className="p-3.5 rounded-xl bg-white border border-[rgba(88,80,72,0.12)] mb-3">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-xs font-bold text-[#34302B]">Упёк при выпечке</Text>
                  <Text className="text-sm font-bold text-[#C4552D]">{subBakeLoss}%</Text>
                </View>
                <Text className="text-[11px] text-[#7F776E] mb-2.5">
                  Потеря массы при термообработке в печи (испарение влаги)
                </Text>
                <View className="flex-row items-center gap-2">
                  <Pressable
                    testID="bake-loss-dec-btn"
                    onPress={() => setSubBakeLoss((prev) => Math.max(0, prev - 1))}
                    hitSlop={8}
                    className="w-10 h-10 rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
                  >
                    <Minus size={16} color="#34302B" />
                  </Pressable>
                  <View className="flex-1 items-center justify-center py-2 bg-[#FAF7F2] rounded-lg">
                    <Text className="text-sm font-bold text-[#34302B]">{subBakeLoss}%</Text>
                  </View>
                  <Pressable
                    testID="bake-loss-inc-btn"
                    onPress={() => setSubBakeLoss((prev) => Math.min(30, prev + 1))}
                    hitSlop={8}
                    className="w-10 h-10 rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
                  >
                    <Plus size={16} color="#34302B" />
                  </Pressable>
                </View>
              </View>

              {/* Настройка технологической срезки и усадки (Trim Loss) */}
              <View className="p-3.5 rounded-xl bg-white border border-[rgba(88,80,72,0.12)] mb-3">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-xs font-bold text-[#34302B]">
                    Технологическая срезка / усадка
                  </Text>
                  <Text className="text-sm font-bold text-[#C4552D]">{subTrimLoss}%</Text>
                </View>
                <Text className="text-[11px] text-[#7F776E] mb-2.5">
                  Выравнивание верхушки бисквита или остатки крема на венчиках и стенках дежи
                </Text>
                <View className="flex-row items-center gap-2">
                  <Pressable
                    testID="trim-loss-dec-btn"
                    onPress={() => setSubTrimLoss((prev) => Math.max(0, prev - 1))}
                    hitSlop={8}
                    className="w-10 h-10 rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
                  >
                    <Minus size={16} color="#34302B" />
                  </Pressable>
                  <View className="flex-1 items-center justify-center py-2 bg-[#FAF7F2] rounded-lg">
                    <Text className="text-sm font-bold text-[#34302B]">{subTrimLoss}%</Text>
                  </View>
                  <Pressable
                    testID="trim-loss-inc-btn"
                    onPress={() => setSubTrimLoss((prev) => Math.min(30, prev + 1))}
                    hitSlop={8}
                    className="w-10 h-10 rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
                  >
                    <Plus size={16} color="#34302B" />
                  </Pressable>
                </View>
              </View>

              {/* Сводка пересчета заготовки */}
              {subLiveCalculation && (
                <View className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] mb-3">
                  <Text className="text-xs font-bold text-[#7F776E] uppercase mb-2">
                    Результат расчета заготовки:
                  </Text>
                  <View className="flex-row justify-between mb-1.5">
                    <Text className="text-xs text-[#7F776E]">Чистый выход готовой массы:</Text>
                    <Text className="text-xs font-bold text-[#34302B]">
                      {subLiveCalculation.netOutputWeightGrams} г
                    </Text>
                  </View>
                  <View className="flex-row justify-between mb-1.5">
                    <Text className="text-xs text-[#7F776E]">Себестоимость за 100 г:</Text>
                    <Text className="text-xs font-bold text-[#C4552D]">
                      {formatCurrency(subLiveCalculation.costPer100gRub, { decimals: 'auto' })}
                    </Text>
                  </View>
                  <View className="flex-row justify-between">
                    <Text className="text-xs text-[#7F776E]">Себестоимость за 1 кг:</Text>
                    <Text className="text-xs font-bold text-[#34302B]">
                      {formatCurrency(roundCurrency(subLiveCalculation.costPer100gRub * 10), {
                        decimals: 0,
                      })}
                    </Text>
                  </View>
                </View>
              )}
            </ScrollView>

            {/* Кнопки действий */}
            <View className="pt-2 border-t border-[rgba(88,80,72,0.1)] gap-2">
              <Pressable
                testID="save-sub-recipe-btn"
                onPress={handleSaveSubRecipe}
                disabled={isSavingSub}
                className="w-full min-h-[48px] rounded-xl bg-[#4E8657] items-center justify-center active:scale-[0.98]"
              >
                <Text className="text-white font-bold text-sm">
                  {isSavingSub ? 'Сохранение...' : 'Сохранить и пересчитать десерты'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setEditingSubRecipe(null)}
                className="w-full min-h-[44px] rounded-xl items-center justify-center active:scale-95"
              >
                <Text className="text-xs font-medium text-[#7F776E]">Отмена</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </KitchenScreen>
  );
}

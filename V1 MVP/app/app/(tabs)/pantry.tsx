import {
  type CreateCustomIngredientDto,
  type IngredientCategory,
  type IngredientRecord,
  type IngredientUnitType,
  createCustomIngredient,
  getPantryIngredients,
  updateIngredientPackagePrice,
} from '@/core/repositories/ingredients-repository';
import { KitchenButton, KitchenCard, KitchenScreen } from '@/ui';
import { NBSP, formatCurrency } from '@/utils/currency';
import * as Haptics from 'expo-haptics';
import {
  Apple,
  Check,
  Cookie,
  Layers,
  type LucideIcon,
  Milk,
  Package,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Wheat,
  X,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

const CATEGORIES: {
  id: string;
  label: string;
  icon: LucideIcon;
}[] = [
  { id: 'all', label: 'Все', icon: Layers },
  { id: 'dairy', label: 'Молочка', icon: Milk },
  { id: 'chocolate', label: 'Шоколад', icon: Cookie },
  { id: 'flours_sugars', label: 'Бакалея', icon: Wheat },
  { id: 'purees', label: 'Пюре', icon: Apple },
  { id: 'decor', label: 'Декор', icon: Sparkles },
  { id: 'packaging', label: 'Упаковка', icon: Package },
];

const UNIT_LABELS: Record<string, string> = {
  g: 'г',
  ml: 'мл',
  pcs: 'шт',
  m: 'м',
};

export default function PantryScreen() {
  const [ingredientsList, setIngredientsList] = useState<IngredientRecord[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Состояние модалки быстрого редактирования цены
  const [editingItem, setEditingItem] = useState<IngredientRecord | null>(null);
  const [editPriceInput, setEditPriceInput] = useState<string>('');
  const [isUpdatingPrice, setIsUpdatingPrice] = useState<boolean>(false);

  // Состояние модалки добавления кастомного сырья
  const [isAddModalVisible, setIsAddModalVisible] = useState<boolean>(false);
  const [addName, setAddName] = useState<string>('');
  const [addCategory, setAddCategory] = useState<IngredientCategory>('dairy');
  const [addWeight, setAddWeight] = useState<string>('');
  const [addPrice, setAddPrice] = useState<string>('');
  const [addUnit, setAddUnit] = useState<IngredientUnitType>('g');
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const data = await getPantryIngredients({
        category: selectedCategory,
        searchQuery,
      });
      setIngredientsList(data);
    } catch (error) {
      console.error('[Pantry] Ошибка загрузки ингредиентов:', error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedCategory, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Обработчик выбора категории
  const handleSelectCategory = (catId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setSelectedCategory(catId);
  };

  // Открытие модалки быстрого редактирования цены
  const handleOpenEdit = (item: IngredientRecord) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setEditingItem(item);
    setEditPriceInput(item.packagePriceRub.toString());
  };

  // Сохранение новой цены
  const handleSavePrice = async () => {
    if (!editingItem) return;
    const newPrice = Number.parseFloat(editPriceInput.replace(',', '.'));
    if (Number.isNaN(newPrice) || newPrice < 0) {
      return;
    }

    setIsUpdatingPrice(true);
    try {
      await updateIngredientPackagePrice(editingItem.id, newPrice);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setEditingItem(null);
      await loadData();
    } catch (error) {
      console.error('[Pantry] Ошибка обновления цены:', error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    } finally {
      setIsUpdatingPrice(false);
    }
  };

  // Добавление кастомного ингредиента
  const handleCreateIngredient = async () => {
    setFormError(null);
    const weight = Number.parseFloat(addWeight.replace(',', '.'));
    const price = Number.parseFloat(addPrice.replace(',', '.'));

    if (!addName.trim()) {
      setFormError('Укажите название ингредиента');
      return;
    }
    if (Number.isNaN(weight) || weight <= 0) {
      setFormError('Вес или количество в пачке должно быть больше 0');
      return;
    }
    if (Number.isNaN(price) || price < 0) {
      setFormError('Укажите корректную цену');
      return;
    }

    setIsCreating(true);
    try {
      const dto: CreateCustomIngredientDto = {
        name: addName.trim(),
        category: addCategory,
        packageWeightOrQuantity: weight,
        packagePriceRub: price,
        unitType: addUnit,
      };
      await createCustomIngredient(dto);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setIsAddModalVisible(false);
      // Сброс формы
      setAddName('');
      setAddWeight('');
      setAddPrice('');
      await loadData();
    } catch (error) {
      console.error('[Pantry] Ошибка создания ингредиента:', error);
      setFormError('Не удалось сохранить ингредиент');
    } finally {
      setIsCreating(false);
    }
  };

  // Расчет динамической удельной цены в модалке редактирования
  const previewCostPerUnit = useMemo(() => {
    if (!editingItem) return '0.00';
    const price = Number.parseFloat(editPriceInput.replace(',', '.'));
    if (Number.isNaN(price) || price <= 0 || editingItem.packageWeightOrQuantity <= 0) {
      return '0.00';
    }
    return (price / editingItem.packageWeightOrQuantity).toFixed(2);
  }, [editingItem, editPriceInput]);

  return (
    <KitchenScreen>
      {/* Заголовок экрана */}
      <View className="mb-3 pt-2 flex-row items-center justify-between">
        <View>
          <Text className="text-xs font-semibold text-kitchen-textSecondary uppercase tracking-wider">
            Склад и сырье
          </Text>
          <Text className="text-2xl font-bold text-kitchen-textPrimary mt-0.5">Кладовая</Text>
        </View>
        <View className="bg-amber-100 px-3 py-1.5 rounded-full flex-row items-center">
          <Text className="text-xs font-bold text-amber-900">{ingredientsList.length} поз.</Text>
        </View>
      </View>

      {/* Поисковая строка (Ergonomic Kitchen Input >= 48 dp) */}
      <View className="mb-3 flex-row items-center bg-white border border-gray-200 rounded-xl px-3.5 h-12 shadow-sm">
        <Search size={18} color="#6B7280" />
        <TextInput
          className="flex-1 ml-2.5 text-base text-kitchen-textPrimary font-medium h-full"
          placeholder="Поиск по названию (напр. маскарпоне)..."
          placeholderTextColor="#9CA3AF"
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCorrect={false}
          clearButtonMode="while-editing"
        />
        {searchQuery.length > 0 && (
          <Pressable
            hitSlop={10}
            onPress={() => setSearchQuery('')}
            className="p-1 items-center justify-center"
          >
            <X size={16} color="#6B7280" />
          </Pressable>
        )}
      </View>

      {/* Горизонтальный скролл фильтров категорий (>= 44 dp) */}
      <View className="mb-3">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingRight: 16 }}
        >
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => handleSelectCategory(cat.id)}
                className={`mr-2 px-3.5 py-2.5 rounded-xl border flex-row items-center min-h-[44px] ${
                  isSelected
                    ? 'bg-primary border-primary'
                    : 'bg-white/80 border-border active:bg-gray-100'
                }`}
              >
                <View className="mr-2">
                  <cat.icon size={16} color={isSelected ? '#FCFBF9' : '#C4552D'} />
                </View>
                <Text
                  className={`text-sm font-semibold ${
                    isSelected ? 'text-primary-foreground' : 'text-foreground'
                  }`}
                >
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Список ингредиентов */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center py-12">
          <ActivityIndicator size="large" color="#D97706" />
        </View>
      ) : ingredientsList.length === 0 ? (
        <View className="flex-1 items-center justify-center py-16 px-4">
          <View className="w-16 h-16 rounded-full bg-amber-50 items-center justify-center mb-3">
            <Package size={32} color="#D97706" />
          </View>
          <Text className="text-lg font-bold text-kitchen-textPrimary text-center">
            Ничего не найдено
          </Text>
          <Text className="text-sm text-kitchen-textSecondary text-center mt-1 max-w-[240px]">
            Попробуйте изменить поисковый запрос или выбрать другую категорию
          </Text>
        </View>
      ) : (
        <FlatList
          data={ingredientsList}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
          renderItem={({ item }) => {
            const unitLabel = UNIT_LABELS[item.unitType] ?? item.unitType;
            return (
              <KitchenCard
                key={item.id}
                onPress={() => handleOpenEdit(item)}
                className="mb-2.5 flex-row items-center justify-between p-3.5"
              >
                <View className="flex-1 mr-3">
                  <View className="flex-row items-center flex-wrap gap-1.5 mb-1">
                    <Text className="text-base font-bold text-kitchen-textPrimary">
                      {item.name}
                    </Text>
                    {item.isCustom ? (
                      <View className="bg-blue-100 px-2 py-0.5 rounded-md">
                        <Text className="text-[10px] font-bold text-blue-800">Свой</Text>
                      </View>
                    ) : (
                      <View className="bg-amber-100 px-2 py-0.5 rounded-md">
                        <Text className="text-[10px] font-bold text-amber-900">Базовый</Text>
                      </View>
                    )}
                  </View>

                  <Text className="text-xs text-kitchen-textSecondary">
                    Пачка: {item.packageWeightOrQuantity} {unitLabel} за{' '}
                    <Text className="font-bold text-kitchen-textPrimary">
                      {formatCurrency(item.packagePriceRub, { decimals: 'auto' })}
                    </Text>
                    {item.pieceWeightG ? ` (~${item.pieceWeightG}${NBSP}г/шт)` : ''}
                  </Text>
                </View>

                <View
                  className="items-end bg-amber-50/80 px-2.5 py-1.5 rounded-lg border border-amber-100 shrink-0"
                  style={{ flexShrink: 0 }}
                >
                  <Text className="text-sm font-extrabold text-amber-800">
                    {formatCurrency(item.costPerUnit, { decimals: 2 })}/{unitLabel}
                  </Text>
                  <Text className="text-[10px] text-amber-900/70 font-medium">себестоимость</Text>
                </View>
              </KitchenCard>
            );
          }}
        />
      )}

      {/* Плавающая кнопка добавления сырья (CTA >= 56 dp) */}
      <View className="absolute bottom-6 left-4 right-4 shadow-lg">
        <KitchenButton
          title="Добавить свое сырье"
          variant="primary"
          size="large"
          icon={<Plus color="#FFFFFF" size={20} />}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
            setFormError(null);
            setIsAddModalVisible(true);
          }}
        />
      </View>

      {/* Модалка быстрого редактирования цены пачки */}
      <Modal
        visible={!!editingItem}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingItem(null)}
      >
        <Pressable
          className="flex-1 bg-black/40 justify-center p-4"
          onPress={() => setEditingItem(null)}
        >
          <Pressable
            className="bg-white rounded-2xl p-5 shadow-2xl"
            onPress={(e) => e.stopPropagation()}
          >
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-1 mr-2">
                <Text className="text-xs font-semibold text-kitchen-textSecondary uppercase">
                  Быстрая смена цены
                </Text>
                <Text className="text-lg font-bold text-kitchen-textPrimary mt-0.5">
                  {editingItem?.name}
                </Text>
              </View>
              <Pressable
                onPress={() => setEditingItem(null)}
                className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center"
              >
                <X size={20} color="#4B5563" />
              </Pressable>
            </View>

            <View className="bg-gray-50 p-3 rounded-xl mb-4 border border-gray-100">
              <Text className="text-xs text-kitchen-textSecondary">
                Фасовка пачки: {editingItem?.packageWeightOrQuantity}{' '}
                {editingItem ? UNIT_LABELS[editingItem.unitType] : ''}
              </Text>
              <Text className="text-sm font-semibold text-kitchen-textPrimary mt-1">
                Новая удельная цена:{' '}
                <Text className="text-amber-700 font-bold">
                  {previewCostPerUnit}
                  {NBSP}₽/
                  {editingItem ? UNIT_LABELS[editingItem.unitType] : ''}
                </Text>
              </Text>
            </View>

            <Text className="text-sm font-semibold text-kitchen-textPrimary mb-1.5">
              Цена пачки по чеку (₽):
            </Text>
            <TextInput
              className="bg-white border-2 border-amber-500 rounded-xl px-4 text-xl font-bold text-kitchen-textPrimary h-14 mb-5"
              keyboardType="decimal-pad"
              value={editPriceInput}
              onChangeText={setEditPriceInput}
              autoFocus
              selectTextOnFocus
            />

            <KitchenButton
              title={isUpdatingPrice ? 'Сохранение...' : 'Сохранить новую цену'}
              variant="primary"
              size="large"
              loading={isUpdatingPrice}
              icon={<Check color="#FFFFFF" size={20} />}
              onPress={handleSavePrice}
            />
          </Pressable>
        </Pressable>
      </Modal>

      {/* Модалка добавления кастомного сырья */}
      <Modal
        visible={isAddModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsAddModalVisible(false)}
      >
        <Pressable
          className="flex-1 bg-black/40 justify-end"
          onPress={() => setIsAddModalVisible(false)}
        >
          <Pressable
            className="bg-white rounded-t-3xl p-5 max-h-[85%] shadow-2xl"
            onPress={(e) => e.stopPropagation()}
          >
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-xl font-bold text-kitchen-textPrimary">Новый ингредиент</Text>
              <Pressable
                onPress={() => setIsAddModalVisible(false)}
                className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center"
              >
                <X size={20} color="#4B5563" />
              </Pressable>
            </View>

            {formError && (
              <View className="bg-red-50 border border-red-200 p-3 rounded-xl mb-3">
                <Text className="text-xs font-semibold text-red-700">{formError}</Text>
              </View>
            )}

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text className="text-sm font-semibold text-kitchen-textPrimary mb-1">
                Название сырья *
              </Text>
              <TextInput
                className="bg-gray-50 border border-gray-200 rounded-xl px-4 text-base text-kitchen-textPrimary h-12 mb-3.5"
                placeholder="Например: Сыр Рикотта 250г"
                placeholderTextColor="#9CA3AF"
                value={addName}
                onChangeText={setAddName}
              />

              <Text className="text-sm font-semibold text-kitchen-textPrimary mb-1">Категория</Text>
              <View className="flex-row flex-wrap gap-2 mb-3.5">
                {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                  <Pressable
                    key={cat.id}
                    onPress={() => setAddCategory(cat.id as IngredientCategory)}
                    className={`px-3 py-2 rounded-lg border flex-row items-center gap-1.5 ${
                      addCategory === cat.id
                        ? 'bg-primary border-primary'
                        : 'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <cat.icon size={14} color={addCategory === cat.id ? '#FCFBF9' : '#C4552D'} />
                    <Text
                      className={`text-xs font-semibold ${
                        addCategory === cat.id ? 'text-primary-foreground' : 'text-foreground'
                      }`}
                    >
                      {cat.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View className="flex-row gap-3 mb-3.5">
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-kitchen-textPrimary mb-1">
                    Вес / кол-во *
                  </Text>
                  <TextInput
                    className="bg-gray-50 border border-gray-200 rounded-xl px-4 text-base text-kitchen-textPrimary h-12"
                    placeholder="Например: 500"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="decimal-pad"
                    value={addWeight}
                    onChangeText={setAddWeight}
                  />
                </View>

                <View className="w-28">
                  <Text className="text-sm font-semibold text-kitchen-textPrimary mb-1">
                    Единица
                  </Text>
                  <View className="flex-row border border-gray-200 rounded-xl bg-gray-50 h-12 overflow-hidden">
                    {(['g', 'ml', 'pcs', 'm'] as IngredientUnitType[]).map((u) => (
                      <Pressable
                        key={u}
                        onPress={() => setAddUnit(u)}
                        className={`flex-1 items-center justify-center ${
                          addUnit === u ? 'bg-amber-600' : ''
                        }`}
                      >
                        <Text
                          className={`text-xs font-bold ${
                            addUnit === u ? 'text-white' : 'text-kitchen-textSecondary'
                          }`}
                        >
                          {UNIT_LABELS[u]}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </View>

              <Text className="text-sm font-semibold text-kitchen-textPrimary mb-1">
                Цена за пачку (₽) *
              </Text>
              <TextInput
                className="bg-gray-50 border border-gray-200 rounded-xl px-4 text-base text-kitchen-textPrimary h-12 mb-5"
                placeholder="Например: 350.00"
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
                value={addPrice}
                onChangeText={setAddPrice}
              />

              <KitchenButton
                title={isCreating ? 'Сохранение...' : 'Создать ингредиент'}
                variant="primary"
                size="large"
                loading={isCreating}
                icon={<Plus color="#FFFFFF" size={20} />}
                onPress={handleCreateIngredient}
              />
              <View className="h-6" />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </KitchenScreen>
  );
}

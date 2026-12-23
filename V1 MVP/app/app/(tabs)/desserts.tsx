import {
  type CatalogSubRecipeItem,
  type CreateSubRecipeItemInput,
  type DessertRecord,
  createSubRecipe,
  deleteDessertById,
  deleteSubRecipeById,
  getCatalogDesserts,
  getCatalogSubRecipes,
  updateSubRecipeLossesAndCascade,
} from '@/core/repositories/desserts-repository';
import {
  type IngredientRecord,
  getPantryIngredients,
} from '@/core/repositories/ingredients-repository';
import {
  SUB_RECIPE_CATEGORY_FULL_LABELS as SUB_CATEGORY_LABELS,
  type SubRecipeCategory,
  computeCulinaryLosses,
  getDefaultLossConfigForCategory,
  inferRawBatchWeightFromNetOutput,
} from '@/core/services/culinary-loss-engine';
import { roundCurrency } from '@/core/services/pricing-math';
import { useOrderTemplatesStore } from '@/core/store/order-templates-store';
import { KitchenScreen } from '@/ui';
import { formatCurrency } from '@/utils/currency';
import { formatCountRu } from '@/utils/pluralize';
import Slider from '@react-native-community/slider';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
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
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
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

function formatWeightLabel(weightKg: number): string {
  if (weightKg >= 1) {
    const cleanKg = Number(weightKg.toFixed(2));
    return `${cleanKg} кг`;
  }
  return `${Math.round(weightKg * 1000)} г`;
}

export default function DessertsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    segment?: string;
    editSubRecipeId?: string;
    returnDessertId?: string;
    returnTab?: string;
    openToken?: string;
    openCreateSubRecipe?: string;
    voiceCategory?: string;
    voiceBakeLoss?: string;
    voiceTrimLoss?: string;
    prefillName?: string;
  }>();
  const routeSegment = typeof params.segment === 'string' ? params.segment : undefined;
  const routeEditSubRecipeId =
    typeof params.editSubRecipeId === 'string' ? params.editSubRecipeId : undefined;
  const routeReturnDessertId =
    typeof params.returnDessertId === 'string' ? params.returnDessertId : undefined;
  const routeReturnTab = typeof params.returnTab === 'string' ? params.returnTab : undefined;
  const routeOpenToken = typeof params.openToken === 'string' ? params.openToken : undefined;
  const handledEditTokenRef = useRef<string | null>(null);

  const [segment, setSegment] = useState<'desserts' | 'prep'>(
    routeSegment === 'prep' || routeEditSubRecipeId ? 'prep' : 'desserts',
  );
  const [activeCategory, setActiveCategory] = useState<CategoryFilterId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dessertsList, setDessertsList] = useState<DessertRecord[]>([]);
  const [subRecipesList, setSubRecipesList] = useState<CatalogSubRecipeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Хранилище быстрых шаблонов заказов (подписка на массив для реактивного перерендера)
  const templateIds = useOrderTemplatesStore((state) => state.templateIds);
  const toggleTemplate = useOrderTemplatesStore((state) => state.toggleTemplate);
  const removeTemplate = useOrderTemplatesStore((state) => state.removeTemplate);

  // Состояние модального окна создания / редактирования заготовки
  const [editingSubRecipe, setEditingSubRecipe] = useState<CatalogSubRecipeItem | null>(null);
  const [isCreatingSubRecipe, setIsCreatingSubRecipe] = useState<boolean>(false);
  const [newSubName, setNewSubName] = useState<string>('');
  const [newSubRawWeight, setNewSubRawWeight] = useState<string>('500');
  const [newSubRawCost, setNewSubRawCost] = useState<string>('350');
  const [subFormError, setSubFormError] = useState<string | null>(null);
  const [subBakeLoss, setSubBakeLoss] = useState<number>(0);
  const [displaySubBakeLoss, setDisplaySubBakeLoss] = useState<number>(0);
  const [subTrimLoss, setSubTrimLoss] = useState<number>(0);
  const [displaySubTrimLoss, setDisplaySubTrimLoss] = useState<number>(0);
  const [subCategory, setSubCategory] = useState<SubRecipeCategory>('cream');
  const [subToast, setSubToast] = useState<string | null>(null);
  const [isSavingSub, setIsSavingSub] = useState<boolean>(false);

  // Конструктор состава заготовки из сырья Кладовой (VF-002, VF-004)
  const [modalIngredients, setModalIngredients] = useState<
    Array<{
      ingredientId: string;
      name: string;
      unitType: string;
      costPerUnit: number;
      grossWeightG: number;
    }>
  >([]);
  const [isPantryPickerOpen, setIsPantryPickerOpen] = useState(false);
  const [pantryStock, setPantryStock] = useState<IngredientRecord[]>([]);
  const [pantrySearchQuery, setPantrySearchQuery] = useState('');

  const loadPantryStock = useCallback(async () => {
    try {
      const items = await getPantryIngredients();
      setPantryStock(items);
    } catch (err) {
      console.error('[DessertsScreen] Ошибка загрузки сырья кладовой:', err);
    }
  }, []);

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
      void loadPantryStock();
    }, [loadCatalog, loadPantryStock]),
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
      removeTemplate(dessertId);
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

  const navigateBackToCaller = useCallback(() => {
    if (routeReturnDessertId) {
      router.replace({
        pathname: '/(tabs)/calculator',
        params: { dessertId: routeReturnDessertId },
      });
      return true;
    }
    if (routeReturnTab === 'calculator') {
      router.replace('/(tabs)/calculator');
      return true;
    }
    return false;
  }, [routeReturnDessertId, routeReturnTab, router]);

  const closeSubModal = () => {
    setEditingSubRecipe(null);
    setIsCreatingSubRecipe(false);
    setSubFormError(null);
    setSubToast(null);
    setIsPantryPickerOpen(false);
    setModalIngredients([]);
    handledEditTokenRef.current = null;
    if (routeEditSubRecipeId || routeReturnDessertId || routeReturnTab || routeOpenToken) {
      router.setParams?.({
        editSubRecipeId: undefined,
        returnDessertId: undefined,
        returnTab: undefined,
        openToken: undefined,
      });
    }
    navigateBackToCaller();
  };

  const handleOpenSubModal = useCallback((sub: CatalogSubRecipeItem) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setIsCreatingSubRecipe(false);
    setSubFormError(null);
    setSubToast(null);
    setIsPantryPickerOpen(false);
    setEditingSubRecipe(sub);
    setNewSubName(sub.name);
    setSubBakeLoss(sub.bakeLossPct);
    setDisplaySubBakeLoss(sub.bakeLossPct);
    setSubTrimLoss(sub.trimLossPct);
    setDisplaySubTrimLoss(sub.trimLossPct);
    setSubCategory(sub.category as SubRecipeCategory);

    if (sub.items && sub.items.length > 0) {
      setModalIngredients(
        sub.items.map((i) => ({
          ingredientId: i.ingredientId,
          name: i.name,
          unitType: i.unitType,
          costPerUnit: i.costPerUnit,
          grossWeightG: i.grossWeightG,
        })),
      );
      const totalWeight = sub.items.reduce((sum, i) => sum + i.grossWeightG, 0);
      const totalCost = sub.items.reduce(
        (sum, i) => roundCurrency(sum + roundCurrency(i.grossWeightG * i.costPerUnit)),
        0,
      );
      setNewSubRawWeight(String(Math.round(totalWeight)));
      setNewSubRawCost(String(totalCost));
    } else {
      setModalIngredients([]);
      const inferredRawWeight = Math.round(
        inferRawBatchWeightFromNetOutput(sub.outputNetWeightG, sub.bakeLossPct, sub.trimLossPct),
      );
      setNewSubRawWeight(String(inferredRawWeight));
      setNewSubRawCost(String(sub.computedCostRub));
    }
  }, []);

  useEffect(() => {
    if (routeSegment === 'prep' || routeEditSubRecipeId) {
      setSegment('prep');
    }
  }, [routeSegment, routeEditSubRecipeId]);

  useEffect(() => {
    if (!routeEditSubRecipeId) {
      handledEditTokenRef.current = null;
      return;
    }
    const currentToken = routeOpenToken
      ? `${routeEditSubRecipeId}_${routeOpenToken}`
      : routeEditSubRecipeId;
    if (handledEditTokenRef.current === currentToken) {
      return;
    }
    const targetSub = subRecipesList.find((sr) => sr.id === routeEditSubRecipeId);
    if (targetSub) {
      handledEditTokenRef.current = currentToken;
      handleOpenSubModal(targetSub);
    }
  }, [routeEditSubRecipeId, routeOpenToken, subRecipesList, handleOpenSubModal]);

  const handleOpenNewSubModal = useCallback(
    (
      initialCat: SubRecipeCategory = 'cream',
      bakePct?: number,
      trimPct?: number,
      initialName?: string,
    ) => {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
      const defaults = getDefaultLossConfigForCategory(initialCat);
      const resolvedBake =
        bakePct !== undefined && Number.isFinite(bakePct) ? bakePct : defaults.bakeLossPct;
      const resolvedTrim =
        trimPct !== undefined && Number.isFinite(trimPct) ? trimPct : defaults.trimLossPct;
      setEditingSubRecipe(null);
      setIsCreatingSubRecipe(true);
      setNewSubName(initialName?.trim() ?? '');
      setModalIngredients([]);
      setIsPantryPickerOpen(false);
      setNewSubRawWeight('500');
      setNewSubRawCost('350');
      setSubCategory(initialCat);
      setSubBakeLoss(resolvedBake);
      setDisplaySubBakeLoss(resolvedBake);
      setSubTrimLoss(resolvedTrim);
      setDisplaySubTrimLoss(resolvedTrim);
      setSubFormError(null);
      setSubToast(null);
    },
    [],
  );

  useEffect(() => {
    if (params.openCreateSubRecipe === 'true') {
      setSegment('prep');
      const cat = (
        typeof params.voiceCategory === 'string' && params.voiceCategory in SUB_CATEGORY_LABELS
          ? params.voiceCategory
          : 'cream'
      ) as SubRecipeCategory;
      const bake = params.voiceBakeLoss ? Number.parseFloat(params.voiceBakeLoss) : undefined;
      const trim = params.voiceTrimLoss ? Number.parseFloat(params.voiceTrimLoss) : undefined;
      const prefill = typeof params.prefillName === 'string' ? params.prefillName : undefined;
      handleOpenNewSubModal(cat, bake, trim, prefill);
      if (typeof router.setParams === 'function') {
        router.setParams({
          openCreateSubRecipe: undefined,
          voiceCategory: undefined,
          voiceBakeLoss: undefined,
          voiceTrimLoss: undefined,
          prefillName: undefined,
        });
      }
    }
  }, [
    params.openCreateSubRecipe,
    params.voiceCategory,
    params.voiceBakeLoss,
    params.voiceTrimLoss,
    params.prefillName,
    handleOpenNewSubModal,
    router,
  ]);

  const handleSelectSubCategory = (cat: SubRecipeCategory) => {
    setSubCategory(cat);
    if (isCreatingSubRecipe) {
      const defaults = getDefaultLossConfigForCategory(cat);
      setSubBakeLoss(defaults.bakeLossPct);
      setDisplaySubBakeLoss(defaults.bakeLossPct);
      setSubTrimLoss(defaults.trimLossPct);
      setDisplaySubTrimLoss(defaults.trimLossPct);
    }
  };

  const handleAddIngredientFromPantry = (ing: IngredientRecord) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    const defaultWeight = ing.unitType === 'pcs' ? 2 : ing.unitType === 'ml' ? 200 : 150;
    const existingIdx = modalIngredients.findIndex((i) => i.ingredientId === ing.id);
    let nextList: typeof modalIngredients;
    if (existingIdx >= 0) {
      nextList = modalIngredients.map((i, idx) =>
        idx === existingIdx ? { ...i, grossWeightG: i.grossWeightG + defaultWeight } : i,
      );
    } else {
      nextList = [
        ...modalIngredients,
        {
          ingredientId: ing.id,
          name: ing.name,
          unitType: ing.unitType,
          costPerUnit: ing.costPerUnit,
          grossWeightG: defaultWeight,
        },
      ];
    }
    setModalIngredients(nextList);
    const totalW = nextList.reduce((s, it) => s + it.grossWeightG, 0);
    const totalC = nextList.reduce(
      (s, it) => roundCurrency(s + roundCurrency(it.grossWeightG * it.costPerUnit)),
      0,
    );
    setNewSubRawWeight(String(Math.round(totalW)));
    setNewSubRawCost(String(totalC));
    setIsPantryPickerOpen(false);
  };

  const handleUpdateIngredientWeight = (ingredientId: string, deltaG: number) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    const nextList = modalIngredients
      .map((it) => {
        if (it.ingredientId !== ingredientId) return it;
        const step = it.unitType === 'pcs' ? (deltaG > 0 ? 1 : -1) : deltaG;
        const min = it.unitType === 'pcs' ? 1 : 10;
        const newWeight = Math.max(min, Math.round(it.grossWeightG + step));
        return { ...it, grossWeightG: newWeight };
      })
      .filter((it) => it.grossWeightG > 0);
    setModalIngredients(nextList);
    const totalW = nextList.reduce((s, it) => s + it.grossWeightG, 0);
    const totalC = nextList.reduce(
      (s, it) => roundCurrency(s + roundCurrency(it.grossWeightG * it.costPerUnit)),
      0,
    );
    setNewSubRawWeight(String(Math.round(totalW)));
    setNewSubRawCost(String(totalC));
  };

  const handleRemoveIngredient = (ingredientId: string) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    const nextList = modalIngredients.filter((it) => it.ingredientId !== ingredientId);
    setModalIngredients(nextList);
    const totalW = nextList.reduce((s, it) => s + it.grossWeightG, 0);
    const totalC = nextList.reduce(
      (s, it) => roundCurrency(s + roundCurrency(it.grossWeightG * it.costPerUnit)),
      0,
    );
    setNewSubRawWeight(String(Math.round(totalW)));
    setNewSubRawCost(String(totalC));
  };

  const handleSaveSubRecipe = async () => {
    const trimmedName = newSubName.trim();
    const parsedWeight = Number.parseFloat(newSubRawWeight.replace(',', '.'));
    const parsedCost = Number.parseFloat(newSubRawCost.replace(',', '.'));

    if (!trimmedName) {
      setSubFormError('Укажите название заготовки');
      return;
    }
    if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
      setSubFormError('Укажите вес замеса больше 0 г');
      return;
    }
    if (!Number.isFinite(parsedCost) || parsedCost < 0) {
      setSubFormError('Укажите корректную стоимость сырья');
      return;
    }

    setSubFormError(null);
    setIsSavingSub(true);

    if (isCreatingSubRecipe) {
      try {
        await createSubRecipe({
          name: trimmedName,
          category: subCategory,
          rawBatchWeightGrams: Math.round(parsedWeight),
          rawBatchCostRub: roundCurrency(parsedCost),
          bakeLossPct: displaySubBakeLoss,
          trimLossPct: displaySubTrimLoss,
          items:
            modalIngredients.length > 0
              ? modalIngredients.map((i) => ({
                  ingredientId: i.ingredientId,
                  grossWeightG: i.grossWeightG,
                }))
              : undefined,
        });

        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        }

        setSubToast('✓ Заготовка создана и добавлена в каталог!');
        await loadCatalog();
        setTimeout(() => {
          closeSubModal();
        }, 900);
      } catch (e) {
        console.error('[DessertsScreen] Ошибка создания заготовки:', e);
        setSubFormError(e instanceof Error ? e.message : 'Не удалось создать заготовку');
      } finally {
        setIsSavingSub(false);
      }
      return;
    }

    if (!editingSubRecipe) {
      setIsSavingSub(false);
      return;
    }

    try {
      await updateSubRecipeLossesAndCascade({
        subRecipeId: editingSubRecipe.id,
        name: trimmedName,
        bakeLossPct: displaySubBakeLoss,
        trimLossPct: displaySubTrimLoss,
        category: subCategory,
        rawBatchWeightGrams: Math.round(parsedWeight),
        rawBatchCostRub: roundCurrency(parsedCost),
        items:
          modalIngredients.length > 0
            ? modalIngredients.map((i) => ({
                ingredientId: i.ingredientId,
                grossWeightG: i.grossWeightG,
              }))
            : undefined,
      });

      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }

      setSubToast('✓ Заготовка сохранена, связанные десерты пересчитаны!');
      setTimeout(() => {
        closeSubModal();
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
      Alert.alert('Удалить заготовку?', `Вы уверены, что хотите удалить «${subName}»?`, [
        { text: 'Отмена', style: 'cancel' },
        { text: 'Удалить', style: 'destructive', onPress: () => void doDelete() },
      ]);
    }
  };

  // Расчет на лету себестоимости и выхода для создаваемой или редактируемой заготовки
  const subLiveCalculation = useMemo(() => {
    if (!isCreatingSubRecipe && !editingSubRecipe) return null;
    const parsedWeight = Number.parseFloat(newSubRawWeight.replace(',', '.'));
    const parsedCost = Number.parseFloat(newSubRawCost.replace(',', '.'));
    const safeWeight = Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : 0;
    const safeCost = Number.isFinite(parsedCost) && parsedCost >= 0 ? parsedCost : 0;
    return computeCulinaryLosses(safeCost, safeWeight, {
      bakeLossPct: displaySubBakeLoss,
      trimLossPct: displaySubTrimLoss,
    });
  }, [
    isCreatingSubRecipe,
    newSubRawWeight,
    newSubRawCost,
    editingSubRecipe,
    displaySubBakeLoss,
    displaySubTrimLoss,
  ]);

  const isSpongeSubCategory = subCategory === 'sponge';

  const headerSubtitle =
    segment === 'desserts'
      ? formatCountRu(dessertsList.length, ['рецепт', 'рецепта', 'рецептов'])
      : formatCountRu(subRecipesList.length, ['заготовка', 'заготовки', 'заготовок']);

  return (
    <KitchenScreen>
      <View className="flex-1">
        {/* App Header */}
        <View className="flex-row items-center justify-between pt-2 pb-3">
          <View>
            <Text className="text-xs font-semibold text-[#4E8657]">{headerSubtitle}</Text>
            <Text className="font-display text-2xl font-semibold text-[#34302B]">
              Каталог десертов
            </Text>
          </View>
          <Pressable
            testID={segment === 'prep' ? 'add-sub-recipe-header-btn' : 'add-dessert-header-btn'}
            onPress={() => {
              if (segment === 'prep') {
                handleOpenNewSubModal();
              } else {
                router.push('/(tabs)/calculator?mode=new');
              }
            }}
            className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-full bg-[#C4552D] items-center justify-center active:scale-95 shadow-sm"
            accessibilityRole="button"
            accessibilityLabel={segment === 'prep' ? 'Добавить заготовку' : 'Добавить рецепт'}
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
          <View className="mt-3 pb-1">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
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
          </View>
        )}

        {/* Виртуализированный список для плавной работы на бюджетных устройствах */}
        {isLoading ? (
          <View className="py-16 items-center justify-center">
            <ActivityIndicator size="large" color="#C4552D" />
          </View>
        ) : segment === 'desserts' ? (
          dessertsList.length === 0 ? (
            <View className="mt-4 rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/75 p-6 items-center">
              <Text className="font-display font-semibold text-base text-[#34302B] text-center">
                Подходящие десерты не найдены
              </Text>
              <Text className="text-xs text-[#7F776E] text-center mt-1">
                Измените фильтр категории или создайте новый расчет в калькуляторе
              </Text>
            </View>
          ) : (
            <FlatList
              className="flex-1 mt-4"
              data={dessertsList}
              keyExtractor={(d) => d.id}
              showsVerticalScrollIndicator={false}
              initialNumToRender={6}
              maxToRenderPerBatch={6}
              windowSize={5}
              removeClippedSubviews={Platform.OS === 'android'}
              contentContainerStyle={{ paddingBottom: 96, gap: 12 }}
              renderItem={({ item: d }) => {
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
                const isMarkedAsTemplate = templateIds.includes(d.id);

                return (
                  <View
                    key={d.id}
                    className="mb-3 rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/80 overflow-hidden"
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
                    <View className="flex-row items-center justify-between px-3.5 py-2 bg-[#F9F7F4] border-t border-[rgba(88,80,72,0.08)] gap-2">
                      <Pressable
                        testID={`toggle-template-btn-${d.id}`}
                        onPress={() => handleToggleTemplate(d.id)}
                        hitSlop={4}
                        className={`min-h-[48px] flex-row items-center gap-1.5 px-3 py-2 rounded-lg border active:scale-95 ${
                          isMarkedAsTemplate
                            ? 'bg-[#FEF3C7] border-[#F59E0B]/50'
                            : 'bg-white border-[rgba(88,80,72,0.15)]'
                        }`}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isMarkedAsTemplate }}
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
                          className={`text-xs font-semibold ${
                            isMarkedAsTemplate ? 'text-[#B45309]' : 'text-[#7F776E]'
                          }`}
                        >
                          {isMarkedAsTemplate ? 'В шаблонах' : 'В шаблоны'}
                        </Text>
                      </Pressable>

                      <View className="flex-row items-center gap-2">
                        <Pressable
                          testID={`edit-dessert-btn-${d.id}`}
                          onPress={() => router.push(`/(tabs)/calculator?dessertId=${d.id}`)}
                          hitSlop={4}
                          className="min-h-[48px] flex-row items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[rgba(88,80,72,0.15)] active:scale-95"
                          accessibilityRole="button"
                          accessibilityLabel={`Редактировать ${d.name}`}
                        >
                          <Edit3 size={14} color="#34302B" />
                          <Text className="text-xs font-semibold text-[#34302B]">Правка</Text>
                        </Pressable>

                        <Pressable
                          testID={`delete-dessert-btn-${d.id}`}
                          onPress={() => handleDeleteDessert(d.id, d.name)}
                          hitSlop={4}
                          className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-lg bg-white border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-95"
                          accessibilityRole="button"
                          accessibilityLabel={`Удалить ${d.name}`}
                        >
                          <Trash2 size={15} color="#C4552D" />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                );
              }}
            />
          )
        ) : subRecipesList.length === 0 ? (
          <View className="mt-4 rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/75 p-6 items-center gap-3">
            <Text className="font-display font-semibold text-base text-[#34302B] text-center">
              Заготовки не найдены
            </Text>
            <Pressable
              testID="empty-add-sub-recipe-btn"
              onPress={() => handleOpenNewSubModal()}
              className="min-h-[48px] px-4 rounded-xl bg-[#C4552D] flex-row items-center gap-2 active:scale-95"
              accessibilityRole="button"
              accessibilityLabel="Создать новую заготовку"
            >
              <Plus size={16} color="#FCFBF9" />
              <Text className="text-xs font-bold text-[#FCFBF9]">Создать заготовку</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            className="flex-1 mt-4"
            data={subRecipesList}
            keyExtractor={(sub) => sub.id}
            showsVerticalScrollIndicator={false}
            initialNumToRender={6}
            maxToRenderPerBatch={6}
            windowSize={5}
            removeClippedSubviews={Platform.OS === 'android'}
            contentContainerStyle={{ paddingBottom: 96, gap: 12 }}
            renderItem={({ item: sub }) => (
              <View
                key={sub.id}
                className="mb-3 rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/80 p-4"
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
                  <View className="flex-row flex-wrap items-center gap-2 mt-2">
                    <View className="px-2 py-0.5 rounded-md bg-[#EEEAE3]">
                      <Text className="text-[11px] font-medium text-[#7F776E]">
                        {SUB_CATEGORY_LABELS[sub.category as SubRecipeCategory] ?? 'Полуфабрикат'}
                      </Text>
                    </View>
                    <Text className="text-xs text-[#7F776E]">{`выход ${sub.outputNetWeightG} г`}</Text>
                    {(sub.bakeLossPct > 0 || sub.trimLossPct > 0) && (
                      <View className="px-2 py-0.5 rounded-md bg-[#FFF5EC] border border-[#E8CBB5]">
                        <Text className="text-[11px] font-semibold text-[#C4552D]">
                          {sub.category === 'sponge'
                            ? `упёк ${sub.bakeLossPct}% · срезка ${sub.trimLossPct}%`
                            : `влага ${sub.bakeLossPct}% · дежа ${sub.trimLossPct}%`}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text className="text-xs text-[#7F776E] mt-1.5">
                    {`Используется в ${formatCountRu(sub.usedInDessertsCount, ['десерте', 'десертах', 'десертах'])}`}
                  </Text>

                  {sub.items && sub.items.length > 0 && (
                    <View
                      testID={`sub-recipe-items-preview-${sub.id}`}
                      className="mt-2.5 p-2.5 rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.1)]"
                    >
                      <View className="flex-row items-center justify-between mb-1.5">
                        <Text className="text-[11px] font-bold text-[#7F776E] uppercase">
                          Состав ({sub.items.length}):
                        </Text>
                        <Text className="text-[11px] font-semibold text-[#7F776E]">
                          сырье {formatCurrency(sub.computedCostRub, { decimals: 'auto' })}
                        </Text>
                      </View>
                      <View className="flex-row flex-wrap gap-1.5">
                        {sub.items.map((it) => (
                          <View
                            key={it.id}
                            className="px-2 py-0.5 rounded bg-white border border-[rgba(88,80,72,0.1)]"
                          >
                            <Text className="text-[11px] text-[#34302B]">
                              {it.name}{' '}
                              <Text className="font-bold text-[#C4552D]">
                                {it.grossWeightG} {it.unitType}
                              </Text>
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}
                </Pressable>

                <View className="flex-row items-center justify-between mt-3 pt-2.5 border-t border-[rgba(88,80,72,0.08)]">
                  <Pressable
                    testID={`edit-sub-btn-${sub.id}`}
                    onPress={() => handleOpenSubModal(sub)}
                    hitSlop={4}
                    className="min-h-[48px] flex-row items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] active:scale-95"
                    accessibilityRole="button"
                    accessibilityLabel={`Редактировать состав и потери для ${sub.name}`}
                  >
                    <Sliders size={14} color="#C4552D" />
                    <Text className="text-xs font-semibold text-[#C4552D]">
                      Редактировать состав и потери
                    </Text>
                  </Pressable>

                  <Pressable
                    testID={`delete-sub-btn-${sub.id}`}
                    onPress={() => handleDeleteSubRecipe(sub.id, sub.name)}
                    hitSlop={4}
                    className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-lg items-center justify-center bg-[#34302B]/5 active:scale-95"
                    accessibilityRole="button"
                    accessibilityLabel={`Удалить заготовку ${sub.name}`}
                  >
                    <Trash2 size={15} color="#7F776E" />
                  </Pressable>
                </View>
              </View>
            )}
          />
        )}
      </View>

      {/* Модальное окно создания / редактирования заготовки (полуфабриката) */}
      <Modal
        visible={Boolean(editingSubRecipe) || isCreatingSubRecipe}
        transparent
        animationType="fade"
        onRequestClose={closeSubModal}
      >
        <View className="flex-1 justify-center items-center bg-[#34302B]/50 p-4">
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
                  <Text className="text-xs font-semibold text-[#C4552D] uppercase">
                    {isCreatingSubRecipe ? 'Новая заготовка' : 'Заготовка'}
                  </Text>
                  <Text
                    className="text-base font-bold text-[#34302B] font-display"
                    numberOfLines={1}
                  >
                    {isCreatingSubRecipe ? 'Карточка полуфабриката' : editingSubRecipe?.name}
                  </Text>
                </View>
              </View>
              <Pressable
                testID="close-sub-modal-btn"
                onPress={closeSubModal}
                hitSlop={6}
                className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-full items-center justify-center bg-[#34302B]/5 active:scale-95"
                accessibilityRole="button"
                accessibilityLabel="Закрыть"
              >
                <X size={18} color="#7F776E" />
              </Pressable>
            </View>

            {/* Ошибка валидации формы */}
            {subFormError && (
              <View
                testID="sub-form-error"
                className="mt-3 p-3 rounded-xl bg-[#FFF5EC] border border-[#E8CBB5]"
              >
                <Text className="text-xs font-semibold text-[#9A3F1F]">{subFormError}</Text>
              </View>
            )}

            {/* Тост успешного сохранения */}
            {subToast && (
              <View className="mt-3 p-3 rounded-xl bg-[#EAF5EC] border border-[#4E8657]/40 flex-row items-center gap-2">
                <Check size={16} color="#2A5932" />
                <Text className="text-xs font-bold text-[#2A5932] flex-1">{subToast}</Text>
              </View>
            )}

            <ScrollView showsVerticalScrollIndicator={false} className="my-3">
              {/* Поля создания и полной редактуры параметров заготовки */}
              {(isCreatingSubRecipe || Boolean(editingSubRecipe)) && (
                <View className="mb-4 gap-3">
                  <View>
                    <Text className="text-xs font-bold text-[#34302B] mb-1">
                      Название заготовки *
                    </Text>
                    <TextInput
                      testID="new-sub-name-input"
                      value={newSubName}
                      onChangeText={setNewSubName}
                      placeholder="Например: Фисташковый ганаш"
                      placeholderTextColor="#9CA3AF"
                      className="min-h-[48px] w-full rounded-xl border border-[rgba(88,80,72,0.2)] bg-white px-4 text-sm font-semibold text-[#34302B]"
                    />
                  </View>

                  {/* Конструктор состава из сырья Кладовой (VF-002, VF-004) */}
                  <View className="p-3.5 rounded-xl bg-white border border-[rgba(88,80,72,0.12)] mb-1">
                    <View className="flex-row items-center justify-between mb-2">
                      <Text className="text-xs font-bold text-[#34302B]">
                        Состав сырья ({modalIngredients.length})
                      </Text>
                      {modalIngredients.length > 0 && (
                        <Text className="text-xs font-bold text-[#C4552D]">
                          {newSubRawWeight} г · {newSubRawCost} ₽
                        </Text>
                      )}
                    </View>

                    {modalIngredients.length === 0 ? (
                      <View className="py-2 items-center">
                        <Text className="text-xs text-[#7F776E] text-center mb-2">
                          Ингредиенты пока не выбраны. Вы можете собрать заготовку из Кладовой или
                          ввести вес и стоимость вручную:
                        </Text>
                      </View>
                    ) : (
                      <View className="gap-2 mb-2">
                        {modalIngredients.map((it) => (
                          <View
                            key={it.ingredientId}
                            className="flex-row items-center justify-between py-1.5 border-b border-[rgba(88,80,72,0.08)]"
                          >
                            <View className="flex-1 mr-2">
                              <Text
                                className="text-xs font-semibold text-[#34302B]"
                                numberOfLines={1}
                              >
                                {it.name}
                              </Text>
                              <Text className="text-[11px] text-[#7F776E]">
                                {formatCurrency(roundCurrency(it.grossWeightG * it.costPerUnit), {
                                  decimals: 'auto',
                                })}{' '}
                                · {it.costPerUnit.toFixed(2)} ₽/{it.unitType}
                              </Text>
                            </View>
                            <View className="flex-row items-center gap-1.5">
                              <Pressable
                                testID={`dec-modal-ing-${it.ingredientId}`}
                                onPress={() => handleUpdateIngredientWeight(it.ingredientId, -50)}
                                hitSlop={4}
                                className="w-8 h-8 rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
                                accessibilityRole="button"
                                accessibilityLabel={`Уменьшить вес ${it.name}`}
                              >
                                <Minus size={12} color="#34302B" />
                              </Pressable>
                              <View className="px-2 py-1 bg-[#FAF7F2] rounded min-w-[50px] items-center">
                                <Text className="text-xs font-bold text-[#34302B]">
                                  {it.grossWeightG} {it.unitType}
                                </Text>
                              </View>
                              <Pressable
                                testID={`inc-modal-ing-${it.ingredientId}`}
                                onPress={() => handleUpdateIngredientWeight(it.ingredientId, 50)}
                                hitSlop={4}
                                className="w-8 h-8 rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
                                accessibilityRole="button"
                                accessibilityLabel={`Увеличить вес ${it.name}`}
                              >
                                <Plus size={12} color="#34302B" />
                              </Pressable>
                              <Pressable
                                testID={`remove-modal-ing-${it.ingredientId}`}
                                onPress={() => handleRemoveIngredient(it.ingredientId)}
                                hitSlop={4}
                                className="w-8 h-8 rounded-lg bg-[#FFF5EC] border border-[#E8CBB5] items-center justify-center active:scale-90 ml-1"
                                accessibilityRole="button"
                                accessibilityLabel={`Удалить ${it.name} из заготовки`}
                              >
                                <Trash2 size={12} color="#C4552D" />
                              </Pressable>
                            </View>
                          </View>
                        ))}
                      </View>
                    )}

                    {/* Кнопка добавления сырья из Кладовой */}
                    <Pressable
                      testID="open-pantry-picker-btn"
                      onPress={() => setIsPantryPickerOpen(!isPantryPickerOpen)}
                      hitSlop={4}
                      className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#C4552D]/30 flex-row items-center justify-center gap-2 active:scale-95"
                      accessibilityRole="button"
                      accessibilityLabel="Добавить сырье из Кладовой"
                    >
                      {isPantryPickerOpen ? (
                        <X size={14} color="#C4552D" />
                      ) : (
                        <Plus size={14} color="#C4552D" />
                      )}
                      <Text className="text-xs font-bold text-[#C4552D]">
                        {isPantryPickerOpen ? 'Скрыть выбор сырья' : 'Добавить сырье из Кладовой'}
                      </Text>
                    </Pressable>

                    {/* Выпадающий список сырья Кладовой с поиском */}
                    {isPantryPickerOpen && (
                      <View className="mt-2.5 p-2 rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] max-h-56">
                        <View className="flex-row items-center bg-white px-2.5 py-1.5 rounded-lg border border-[rgba(88,80,72,0.15)] mb-2">
                          <Search size={14} color="#7F776E" />
                          <TextInput
                            testID="pantry-picker-search"
                            value={pantrySearchQuery}
                            onChangeText={setPantrySearchQuery}
                            placeholder="Поиск по Кладовой..."
                            placeholderTextColor="#9CA3AF"
                            className="flex-1 ml-2 text-xs text-[#34302B] py-1"
                          />
                          {pantrySearchQuery ? (
                            <Pressable onPress={() => setPantrySearchQuery('')} hitSlop={4}>
                              <X size={14} color="#7F776E" />
                            </Pressable>
                          ) : null}
                        </View>
                        <ScrollView nestedScrollEnabled className="max-h-40">
                          {pantryStock
                            .filter((item) =>
                              pantrySearchQuery.trim()
                                ? item.name
                                    .toLowerCase()
                                    .includes(pantrySearchQuery.trim().toLowerCase())
                                : true,
                            )
                            .map((item) => (
                              <Pressable
                                key={item.id}
                                testID={`pantry-picker-item-${item.id}`}
                                onPress={() => handleAddIngredientFromPantry(item)}
                                className="flex-row items-center justify-between py-2 px-2 border-b border-[rgba(88,80,72,0.06)] active:bg-[#EEEAE3]"
                                accessibilityRole="button"
                                accessibilityLabel={`Выбрать ${item.name}`}
                              >
                                <View className="flex-1 mr-2">
                                  <Text
                                    className="text-xs font-semibold text-[#34302B]"
                                    numberOfLines={1}
                                  >
                                    {item.name}
                                  </Text>
                                  <Text className="text-[10px] text-[#7F776E]">
                                    {item.costPerUnit.toFixed(2)} ₽/{item.unitType} ·{' '}
                                    {item.packageWeightOrQuantity} {item.unitType} за{' '}
                                    {item.packagePriceRub} ₽
                                  </Text>
                                </View>
                                <Plus size={14} color="#C4552D" />
                              </Pressable>
                            ))}
                        </ScrollView>
                      </View>
                    )}
                  </View>

                  {/* Ручные поля веса и стоимости (показываются если ингредиенты не добавлены) */}
                  {modalIngredients.length === 0 && (
                    <View className="flex-row gap-3">
                      <View className="flex-1">
                        <Text className="text-xs font-bold text-[#34302B] mb-1">
                          Вес замеса (г) *
                        </Text>
                        <TextInput
                          testID="new-sub-weight-input"
                          value={newSubRawWeight}
                          onChangeText={setNewSubRawWeight}
                          keyboardType="numeric"
                          placeholder="500"
                          placeholderTextColor="#9CA3AF"
                          className="min-h-[48px] w-full rounded-xl border border-[rgba(88,80,72,0.2)] bg-white px-3 text-sm font-bold text-[#34302B]"
                        />
                      </View>
                      <View className="flex-1">
                        <Text className="text-xs font-bold text-[#34302B] mb-1">
                          Стоимость сырья (₽) *
                        </Text>
                        <TextInput
                          testID="new-sub-cost-input"
                          value={newSubRawCost}
                          onChangeText={setNewSubRawCost}
                          keyboardType="numeric"
                          placeholder="350"
                          placeholderTextColor="#9CA3AF"
                          className="min-h-[48px] w-full rounded-xl border border-[rgba(88,80,72,0.2)] bg-white px-3 text-sm font-bold text-[#34302B]"
                        />
                      </View>
                    </View>
                  )}
                </View>
              )}

              {/* Категория полуфабриката */}
              <Text className="text-xs font-bold text-[#7F776E] uppercase mb-2">
                Тип полуфабриката:
              </Text>
              <View className="flex-row flex-wrap gap-2 mb-4">
                {(
                  [
                    'sponge',
                    'cream',
                    'confit',
                    'caramel',
                    'crunch',
                    'syrup',
                    'other',
                  ] as SubRecipeCategory[]
                ).map((cat) => (
                  <Pressable
                    key={cat}
                    testID={`sub-category-chip-${cat}`}
                    onPress={() => handleSelectSubCategory(cat)}
                    hitSlop={4}
                    className={`min-h-[48px] px-3 py-2 rounded-lg border justify-center active:scale-95 ${
                      subCategory === cat
                        ? 'bg-[#C4552D] border-[#C4552D]'
                        : 'bg-white border-[rgba(88,80,72,0.15)]'
                    }`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: subCategory === cat }}
                  >
                    <Text
                      className={`text-xs font-semibold ${
                        subCategory === cat ? 'text-[#FCFBF9]' : 'text-[#34302B]'
                      }`}
                    >
                      {SUB_CATEGORY_LABELS[cat]}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {/* Настройка влагопотерь: упёк бисквита или испарение влаги крема/начинки */}
              <View className="p-3.5 rounded-xl bg-white border border-[rgba(88,80,72,0.12)] mb-3">
                <View className="flex-row items-center justify-between mb-1.5">
                  <Text className="text-xs font-bold text-[#34302B] flex-1 mr-2">
                    {isSpongeSubCategory ? 'Упёк при выпечке' : 'Испарение влаги (уварка / нагрев)'}
                  </Text>
                  <Text className="text-sm font-bold text-[#C4552D]">{displaySubBakeLoss}%</Text>
                </View>
                <Text className="text-[11px] text-[#7F776E] mb-2.5">
                  {isSpongeSubCategory
                    ? 'Потеря массы бисквита при термообработке в печи (испарение влаги)'
                    : 'Потеря влаги при варке крема, конфи, карамели или прогреве начинки'}
                </Text>
                <View className="flex-row items-center gap-2">
                  <Pressable
                    testID="bake-loss-dec-btn"
                    onPress={() => {
                      const next = Math.max(0, subBakeLoss - 1);
                      setDisplaySubBakeLoss(next);
                      setSubBakeLoss(next);
                      if (Platform.OS !== 'web') {
                        Haptics.selectionAsync().catch(() => {});
                      }
                    }}
                    hitSlop={4}
                    className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
                    accessibilityRole="button"
                    accessibilityLabel={
                      isSpongeSubCategory
                        ? 'Уменьшить упёк на 1 процент'
                        : 'Уменьшить испарение влаги на 1 процент'
                    }
                  >
                    <Minus size={16} color="#34302B" />
                  </Pressable>
                  <View className="flex-1 min-h-[48px] items-center justify-center py-2 bg-[#FAF7F2] rounded-lg">
                    <Text className="text-sm font-bold text-[#34302B]">{displaySubBakeLoss}%</Text>
                  </View>
                  <Pressable
                    testID="bake-loss-inc-btn"
                    onPress={() => {
                      const next = Math.min(30, subBakeLoss + 1);
                      setDisplaySubBakeLoss(next);
                      setSubBakeLoss(next);
                      if (Platform.OS !== 'web') {
                        Haptics.selectionAsync().catch(() => {});
                      }
                    }}
                    hitSlop={4}
                    className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
                    accessibilityRole="button"
                    accessibilityLabel={
                      isSpongeSubCategory
                        ? 'Увеличить упёк на 1 процент'
                        : 'Увеличить испарение влаги на 1 процент'
                    }
                  >
                    <Plus size={16} color="#34302B" />
                  </Pressable>
                </View>
                <View className="min-h-[48px] justify-center mt-1">
                  <Slider
                    testID="sub-moisture-loss-slider"
                    minimumValue={0}
                    maximumValue={30}
                    step={1}
                    value={subBakeLoss}
                    onValueChange={(val) => {
                      setDisplaySubBakeLoss(Math.round(val));
                    }}
                    onSlidingComplete={(val) => {
                      const rounded = Math.round(val);
                      setDisplaySubBakeLoss(rounded);
                      setSubBakeLoss(rounded);
                      if (Platform.OS !== 'web') {
                        Haptics.selectionAsync().catch(() => {});
                      }
                    }}
                    minimumTrackTintColor="#C4552D"
                    maximumTrackTintColor="rgba(88,80,72,0.15)"
                    thumbTintColor="#C4552D"
                    accessibilityLabel={
                      isSpongeSubCategory
                        ? 'Слайдер упёка заготовки'
                        : 'Слайдер испарения влаги заготовки'
                    }
                    accessibilityRole="adjustable"
                  />
                </View>
              </View>

              {/* Настройка технологической срезки / остатков на стенках дежи и инвентаре */}
              <View className="p-3.5 rounded-xl bg-white border border-[rgba(88,80,72,0.12)] mb-3">
                <View className="flex-row items-center justify-between mb-1.5">
                  <Text className="text-xs font-bold text-[#34302B] flex-1 mr-2">
                    {isSpongeSubCategory
                      ? 'Технологическая срезка / выравнивание'
                      : 'Усадка и остатки на посуде'}
                  </Text>
                  <Text className="text-sm font-bold text-[#C4552D]">{displaySubTrimLoss}%</Text>
                </View>
                <Text className="text-[11px] text-[#7F776E] mb-2.5">
                  {isSpongeSubCategory
                    ? 'Выравнивание верхушки бисквита и подпечённых боков при сборке'
                    : 'Остатки крема и начинки на стенках дежи, венчиках, сите и в мешке'}
                </Text>
                <View className="flex-row items-center gap-2">
                  <Pressable
                    testID="trim-loss-dec-btn"
                    onPress={() => {
                      const next = Math.max(0, subTrimLoss - 1);
                      setDisplaySubTrimLoss(next);
                      setSubTrimLoss(next);
                      if (Platform.OS !== 'web') {
                        Haptics.selectionAsync().catch(() => {});
                      }
                    }}
                    hitSlop={4}
                    className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
                    accessibilityRole="button"
                    accessibilityLabel={
                      isSpongeSubCategory
                        ? 'Уменьшить срезку на 1 процент'
                        : 'Уменьшить усадку на 1 процент'
                    }
                  >
                    <Minus size={16} color="#34302B" />
                  </Pressable>
                  <View className="flex-1 min-h-[48px] items-center justify-center py-2 bg-[#FAF7F2] rounded-lg">
                    <Text className="text-sm font-bold text-[#34302B]">{displaySubTrimLoss}%</Text>
                  </View>
                  <Pressable
                    testID="trim-loss-inc-btn"
                    onPress={() => {
                      const next = Math.min(30, subTrimLoss + 1);
                      setDisplaySubTrimLoss(next);
                      setSubTrimLoss(next);
                      if (Platform.OS !== 'web') {
                        Haptics.selectionAsync().catch(() => {});
                      }
                    }}
                    hitSlop={4}
                    className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
                    accessibilityRole="button"
                    accessibilityLabel={
                      isSpongeSubCategory
                        ? 'Увеличить срезку на 1 процент'
                        : 'Увеличить усадку на 1 процент'
                    }
                  >
                    <Plus size={16} color="#34302B" />
                  </Pressable>
                </View>
                <View className="min-h-[48px] justify-center mt-1">
                  <Slider
                    testID="sub-trim-loss-slider"
                    minimumValue={0}
                    maximumValue={30}
                    step={1}
                    value={subTrimLoss}
                    onValueChange={(val) => {
                      setDisplaySubTrimLoss(Math.round(val));
                    }}
                    onSlidingComplete={(val) => {
                      const rounded = Math.round(val);
                      setDisplaySubTrimLoss(rounded);
                      setSubTrimLoss(rounded);
                      if (Platform.OS !== 'web') {
                        Haptics.selectionAsync().catch(() => {});
                      }
                    }}
                    minimumTrackTintColor="#526D4E"
                    maximumTrackTintColor="rgba(88,80,72,0.15)"
                    thumbTintColor="#526D4E"
                    accessibilityLabel={
                      isSpongeSubCategory
                        ? 'Слайдер срезки заготовки'
                        : 'Слайдер усадки и остатков на посуде'
                    }
                    accessibilityRole="adjustable"
                  />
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
                className="w-full min-h-[56px] rounded-xl bg-[#4E8657] items-center justify-center active:scale-[0.98]"
                accessibilityRole="button"
                accessibilityLabel={
                  isCreatingSubRecipe ? 'Создать заготовку' : 'Сохранить и пересчитать десерты'
                }
              >
                <Text className="text-[#FCFBF9] font-bold text-sm">
                  {isSavingSub
                    ? 'Сохранение...'
                    : isCreatingSubRecipe
                      ? 'Создать заготовку'
                      : 'Сохранить и пересчитать десерты'}
                </Text>
              </Pressable>

              <Pressable
                onPress={closeSubModal}
                className="w-full min-h-[48px] rounded-xl items-center justify-center active:scale-95"
                accessibilityRole="button"
                accessibilityLabel="Отмена"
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

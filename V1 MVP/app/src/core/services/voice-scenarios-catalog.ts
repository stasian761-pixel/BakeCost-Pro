import {
  SUB_RECIPE_CATEGORY_LABELS,
  type SubRecipeCategory,
  getDefaultLossConfigForCategory,
} from '@/core/services/culinary-loss-engine';
import type {
  VoiceActionIcon,
  VoiceIntentType,
  VoiceSaveMode,
  VoiceSectionId,
  VoiceSuggestionCandidate,
} from '@/core/services/voice-types';
import {
  InMemoryVectorIndex,
  cleanSpeechNoise,
  splitIntoSemanticChunks,
  stemRussianWord,
} from '@/core/services/voice-vector-engine';

export interface VoiceScenarioFeature {
  id: string;
  vfCode: string;
  section: VoiceSectionId;
  crudMode: 'create' | 'edit' | 'view';
  intent: VoiceIntentType;
  label: string;
  description: string;
  icon: VoiceActionIcon;
  requiresSaveConfirmation: boolean;
  defaultParams?: Record<string, string | number | boolean>;
  searchText: string;
}

/**
 * Единая DRY-таблица всех сценариев и фич V1 MVP (VF-01 .. VF-13).
 * Используется одновременно для векторного поиска, диалога по вкладкам и цепочек целей.
 */
export const VOICE_FEATURE_CATALOG: readonly VoiceScenarioFeature[] = [
  {
    id: 'dessert_create',
    vfCode: 'VF-04/VF-06',
    section: 'desserts',
    crudMode: 'create',
    intent: 'CREATE_DESSERT',
    label: 'Создать новый торт или десерт',
    description: 'Расчёт с нуля: заготовки, вкус, упаковка и маржа',
    icon: 'calculator',
    requiresSaveConfirmation: false,
    defaultParams: { mode: 'new' },
    searchText:
      'создать новый торт десерт рецепт с нуля калькулятор себестоимость добавить изделие',
  },
  {
    id: 'subrecipe_create',
    vfCode: 'VF-04',
    section: 'desserts',
    crudMode: 'create',
    intent: 'CREATE_SUBRECIPE',
    label: 'Создать заготовку / полуфабрикат',
    description: 'Выбор типа полуфабриката, сырья, упёка и испарения влаги',
    icon: 'note',
    requiresSaveConfirmation: true,
    defaultParams: { segment: 'subrecipes', openCreateSubRecipe: true },
    searchText:
      'создать заготовка полуфабрикат новый слой корж бисквит крем конфи карамель пропитка хрустящий тип полуфабриката испарение влаги',
  },
  {
    id: 'scale_weight_pan',
    vfCode: 'VF-08',
    section: 'desserts',
    crudMode: 'edit',
    intent: 'NAVIGATE_PAN_RESCALE',
    label: 'Изменить вес и размер формы',
    description: 'Пересчёт диаметра, прямоугольной формы, веса торта и яиц',
    icon: 'ruler',
    requiresSaveConfirmation: true,
    searchText:
      'изменить вес форма маленькая сделать побольше меньше увеличить уменьшить размер диаметр кольцо противень квадрат гости пересчет яйца торт',
  },
  {
    id: 'edit_layers_subrecipes',
    vfCode: 'VF-04',
    section: 'desserts',
    crudMode: 'edit',
    intent: 'EDIT_LAYERS',
    label: 'Изменить слои и заготовки',
    description: 'Замена или добавление бисквита, крема, конфи, пропитки',
    icon: 'note',
    requiresSaveConfirmation: true,
    defaultParams: { segment: 'subrecipes' },
    searchText:
      'поменять изменить добавить слои заготовки полуфабрикаты начинка бисквит корж крем конфи пропитка хрустящий слой состав',
  },
  {
    id: 'edit_culinary_losses',
    vfCode: 'VF-04',
    section: 'desserts',
    crudMode: 'edit',
    intent: 'SET_LOSS_PRESET',
    label: 'Настроить упёк, обрезку и влагу',
    description: 'Потери выпечки, испарение влаги, срезка и остаток в деже',
    icon: 'calculator',
    requiresSaveConfirmation: true,
    searchText:
      'потери упек выпечка срезка обрезка испарение влаги уварка дежа влажность процент потерь',
  },
  {
    id: 'edit_flavor_filling',
    vfCode: 'VF-04/VF-06',
    section: 'desserts',
    crudMode: 'edit',
    intent: 'EDIT_FLAVOR',
    label: 'Изменить вкус и описание начинки',
    description: 'Название, описание вкуса и сборка в Калькуляторе',
    icon: 'calculator',
    requiresSaveConfirmation: true,
    searchText: 'вкус описание начинки название торта состав вкусный начинка рецепт калькулятор',
  },
  {
    id: 'edit_packaging',
    vfCode: 'VF-05',
    section: 'desserts',
    crudMode: 'edit',
    intent: 'SET_PACKAGING',
    label: 'Выбрать комплект упаковки',
    description: 'Коробка 280 ₽, бенто, капкейки или свой набор тары',
    icon: 'shopping-bag',
    requiresSaveConfirmation: true,
    searchText: 'упаковка коробка подложка лента пакет тара бенто капкейки',
  },
  {
    id: 'edit_margin_tax',
    vfCode: 'VF-06',
    section: 'desserts',
    crudMode: 'edit',
    intent: 'SET_MARGIN',
    label: 'Изменить маржу, цену и налог',
    description: 'Наценка 30–70%, чистая прибыль в карман и НПД',
    icon: 'calculator',
    requiresSaveConfirmation: true,
    searchText: 'маржа наценка прибыль цена продажа стоимость в карман налог самозанятый ндс нпд',
  },
  {
    id: 'edit_weight_buffer',
    vfCode: 'VF-07',
    section: 'desserts',
    crudMode: 'edit',
    intent: 'NAVIGATE_CALCULATOR',
    label: 'Весовой буфер (±150 г) и итоговый вес',
    description: 'Запас ручной работы для защиты от претензий по весу',
    icon: 'scale',
    requiresSaveConfirmation: true,
    searchText:
      'весовой буфер допуск погрешность ручной работы плюс минус сто пятьдесят грамм точный вес выдачи',
  },
  {
    id: 'order_create',
    vfCode: 'VF-11',
    section: 'orders',
    crudMode: 'create',
    intent: 'CREATE_ORDER',
    label: 'Создать новый заказ',
    description: 'Клиент, торт, дата сдачи и расчёт 50% предоплаты',
    icon: 'scale',
    requiresSaveConfirmation: false,
    defaultParams: { openCreate: true },
    searchText: 'создать новый заказ оформить клиент запись сдача торта предоплата задаток',
  },
  {
    id: 'order_edit_note',
    vfCode: 'VF-13',
    section: 'orders',
    crudMode: 'edit',
    intent: 'DICTATE_ORDER_NOTE',
    label: 'Добавить заметку к заказу',
    description: 'Надпись, аллергия, без орехов или пожелания клиента',
    icon: 'note',
    requiresSaveConfirmation: false,
    searchText: 'заметка пометка комментарий к заказу без орехов надпись аллергия пожелание',
  },
  {
    id: 'order_handover_weight',
    vfCode: 'VF-07/VF-11',
    section: 'orders',
    crudMode: 'edit',
    intent: 'OPEN_ORDER_HANDOVER',
    label: 'Выдать заказ по весам',
    description: 'Ввод веса с весов и точный расчёт остатка к оплате',
    icon: 'scale',
    requiresSaveConfirmation: false,
    searchText: 'выдать выдача взвесить весы фактический вес доплата остаток оплата заказ готов',
  },
  {
    id: 'order_quote_sbp',
    vfCode: 'VF-09/VF-10',
    section: 'orders',
    crudMode: 'edit',
    intent: 'OPEN_ORDER_QUOTE',
    label: 'Открыть смету и QR СБП для клиента',
    description: 'Красивая карточка заказа 4:5 и задаток 50% по СБП',
    icon: 'message',
    requiresSaveConfirmation: false,
    searchText: 'смета карточка заказа png qr сбп отправить клиенту задаток оплата чек',
  },
  {
    id: 'order_calendar_today',
    vfCode: 'VF-11',
    section: 'orders',
    crudMode: 'view',
    intent: 'QUERY_TODAY_ORDERS',
    label: 'Календарь выдач и дедлайны',
    description: 'Что отдавать сегодня, завтра и горящие заказы',
    icon: 'calendar',
    requiresSaveConfirmation: false,
    searchText: 'календарь дедлайны расписание график выдачи сегодня завтра горящие заказы журнал',
  },
  {
    id: 'order_call_client',
    vfCode: 'VF-11',
    section: 'orders',
    crudMode: 'edit',
    intent: 'CALL_CLIENT',
    label: 'Позвонить или написать клиенту',
    description: 'Звонок или переход в WhatsApp по заказу в 1 тап',
    icon: 'phone',
    requiresSaveConfirmation: false,
    searchText: 'позвонить набрать телефон связаться написать клиенту whatsapp ватсап вотсап',
  },
  {
    id: 'pantry_create_ingredient',
    vfCode: 'VF-02',
    section: 'pantry',
    crudMode: 'create',
    intent: 'CREATE_PANTRY_ITEM',
    label: 'Добавить новое сырьё в Кладовую',
    description: 'Продукт, вес пачки, закупочная цена и единица измерения',
    icon: 'shopping-bag',
    requiresSaveConfirmation: false,
    defaultParams: { openCreate: true },
    searchText:
      'новое сырье новый продукт новый ингредиент кладовая закупка пачка которого нет отсутствует',
  },
  {
    id: 'pantry_edit_price_cascade',
    vfCode: 'VF-03',
    section: 'pantry',
    crudMode: 'edit',
    intent: 'NAVIGATE_PANTRY',
    label: 'Обновить цену сырья (каскад по тортам)',
    description: 'Пересчитает себестоимость всех рецептов за < 35 мс',
    icon: 'shopping-bag',
    requiresSaveConfirmation: false,
    searchText:
      'обновить поменять цену пачки кладовая сырье ингредиент каскадный пересчет стоимость',
  },
  {
    id: 'pantry_query_inflation',
    vfCode: 'VF-03',
    section: 'pantry',
    crudMode: 'view',
    intent: 'QUERY_INFLATION',
    label: 'Проверить подорожание и инфляцию',
    description: 'Какие продукты подорожали и как изменились заказы',
    icon: 'alert',
    requiresSaveConfirmation: false,
    searchText: 'инфляция подорожало выросли цены рост цен что изменилось в кладовой',
  },
  {
    id: 'home_dashboard_summary',
    vfCode: 'VF-01',
    section: 'home',
    crudMode: 'view',
    intent: 'QUERY_DASHBOARD_SUMMARY',
    label: 'Сводка дня и чистая прибыль',
    description: 'Выручка, издержки, чистая прибыль и ближайшие выдачи',
    icon: 'home',
    requiresSaveConfirmation: false,
    searchText: 'главная сводка дня прибыль выручка сколько заработала статистика месяц',
  },
  {
    id: 'settings_sbp_finance',
    vfCode: 'VF-06/VF-10',
    section: 'settings',
    crudMode: 'edit',
    intent: 'NAVIGATE_SETTINGS',
    label: 'Настройки СБП, ставки часа и НПД',
    description: 'Телефон СБП для QR-кода, банк, ставка 450 ₽/ч, налог',
    icon: 'settings',
    requiresSaveConfirmation: false,
    searchText: 'настройки сбп телефон банк ставка часа налог нпд 4 6 процент профиль',
  },
  {
    id: 'settings_kitchen_guard',
    vfCode: 'VF-12',
    section: 'settings',
    crudMode: 'edit',
    intent: 'TOGGLE_KITCHEN_GUARD',
    label: 'Режим кухни: не гасить экран',
    description: 'Подсветка дисплея во время готовки без засыпания',
    icon: 'settings',
    requiresSaveConfirmation: false,
    searchText: 'режим кухни не гасить экран подсветка засыпает дисплей',
  },
  {
    id: 'settings_voice_gender',
    vfCode: 'VF-13',
    section: 'settings',
    crudMode: 'edit',
    intent: 'SET_VOICE_GENDER',
    label: 'Сменить голос помощника (М / Ж)',
    description: 'Переключение между голосом Алёны и Дмитрия',
    icon: 'settings',
    requiresSaveConfirmation: false,
    searchText: 'голос помощника мужской женский диктор дмитрий алена поменять голос',
  },
];

let cachedScenarioIndex: InMemoryVectorIndex<VoiceScenarioFeature> | null = null;

function getScenarioVectorIndex(): InMemoryVectorIndex<VoiceScenarioFeature> {
  if (!cachedScenarioIndex) {
    cachedScenarioIndex = new InMemoryVectorIndex(
      VOICE_FEATURE_CATALOG.map((feature) => ({
        id: feature.id,
        item: feature,
        searchText: `${feature.label} ${feature.description} ${feature.searchText}`,
      })),
    );
  }
  return cachedScenarioIndex;
}

export function getFeatureById(id: string): VoiceScenarioFeature | undefined {
  return VOICE_FEATURE_CATALOG.find((item) => item.id === id);
}

/**
 * Конвертирует запись каталога фич в кнопку предложения UI с учётом выбранного режима сохранения.
 */
export function featureToSuggestion(
  feature: VoiceScenarioFeature,
  confidence: number,
  extraParams: Record<string, string | number | boolean> = {},
): VoiceSuggestionCandidate {
  return {
    intent: feature.intent,
    confidence,
    label: feature.label,
    description: feature.description,
    icon: feature.icon,
    requiresSaveConfirmation: feature.requiresSaveConfirmation,
    params: {
      ...(feature.defaultParams ?? {}),
      ...extraParams,
    },
  };
}

/**
 * Возвращает быстрые подсказки для указанной вкладки и режима (Создание / Редактирование).
 */
export function getSectionSuggestions(
  section: VoiceSectionId,
  crudMode?: 'create' | 'edit',
  limit = 4,
): VoiceSuggestionCandidate[] {
  const items = VOICE_FEATURE_CATALOG.filter(
    (f) => f.section === section && (!crudMode || f.crudMode === crudMode),
  );
  return items.slice(0, limit).map((f, idx) => featureToSuggestion(f, 85 - idx * 5));
}

/**
 * Единый векторный поиск по всем фичам V1 MVP (включая фильтрацию по разделу/режиму).
 */
export function searchFeaturesVector(
  query: string,
  options: { section?: VoiceSectionId; crudMode?: 'create' | 'edit'; limit?: number } = {},
): { feature: VoiceScenarioFeature; score: number }[] {
  const index = getScenarioVectorIndex();
  const rawHits = index.search(query, 12, 0.19);
  const results: { feature: VoiceScenarioFeature; score: number }[] = [];

  for (const hit of rawHits) {
    if (options.section && hit.item.section !== options.section) continue;
    if (options.crudMode && hit.item.crudMode !== options.crudMode) continue;
    results.push({ feature: hit.item, score: hit.score });
  }

  return results.slice(0, options.limit ?? 4);
}

const SUBRECIPE_KEYWORD_CATEGORY: readonly [RegExp, SubRecipeCategory][] = [
  [/бисквит|корж|шифон|медовик|дакуаз/, 'sponge'],
  [/крем|ганаш|мусс|пломбир|чиз|маскарпоне/, 'cream'],
  [/конфи|кули|ягод|малин|вишн|клубник|манго|компоте/, 'confit'],
  [/карамел|пралин/, 'caramel'],
  [/хрустящ|штрейзел|крамбл|вафел/, 'crunch'],
  [/пропитк|сироп/, 'syrup'],
];

export function inferSubRecipeCategoryFromText(text: string): SubRecipeCategory {
  const norm = cleanSpeechNoise(text);
  for (const [pattern, cat] of SUBRECIPE_KEYWORD_CATEGORY) {
    if (pattern.test(norm)) {
      return cat;
    }
  }
  return 'cream';
}

const KNOWN_CULINARY_INGREDIENT_CUES = [
  'малина',
  'манго',
  'фисташка',
  'клубника',
  'вишня',
  'черника',
  'маракуйя',
  'фундук',
  'миндаль',
  'кокос',
  'лайм',
  'лимон',
  'шоколад',
  'сливки',
  'масло',
  'креметте',
  'маскарпоне',
];

export interface GoalWorkflowStep {
  feature: VoiceScenarioFeature;
  candidate: VoiceSuggestionCandidate;
  reason: string;
}

export interface GoalWorkflowPlan {
  chunks: string[];
  steps: GoalWorkflowStep[];
  needsSaveOrPreviewConfirm: boolean;
  summarySpeech: string;
}

export interface GoalSnapshotContext {
  pantryNames: readonly string[];
  subRecipeNames: readonly string[];
}

function findMissingIngredientCue(
  normalizedText: string,
  pantryNames: readonly string[],
): string | null {
  const lowerPantry = pantryNames.map((n) => n.toLowerCase().replace(/ё/g, 'е'));
  for (const cue of KNOWN_CULINARY_INGREDIENT_CUES) {
    const cueStem = stemRussianWord(cue);
    if (!normalizedText.includes(cueStem)) continue;
    const exists = lowerPantry.some((p) => p.includes(cueStem));
    if (!exists) {
      return cue.charAt(0).toUpperCase() + cue.slice(1);
    }
  }
  return null;
}

/**
 * Алгоритмический построитель цепочки фич для Сценария №5 («Какой результат должен быть?»):
 * разбирает фразу на чанки, ищет фичи векторно и проверяет недостающие заготовки/сырьё в БД.
 */
export function buildGoalWorkflowPlan(
  goalText: string,
  snapshot: GoalSnapshotContext = { pantryNames: [], subRecipeNames: [] },
  saveMode?: VoiceSaveMode,
): GoalWorkflowPlan {
  const chunks = splitIntoSemanticChunks(goalText);
  const normalizedFull = cleanSpeechNoise(goalText);
  const chosenIds = new Set<string>();
  const steps: GoalWorkflowStep[] = [];

  const pushFeature = (
    featureId: string,
    reason: string,
    extraParams: Record<string, string | number | boolean> = {},
  ) => {
    if (chosenIds.has(featureId)) return;
    const feat = getFeatureById(featureId);
    if (!feat) return;
    chosenIds.add(featureId);
    steps.push({
      feature: feat,
      candidate: featureToSuggestion(feat, 88, {
        ...(saveMode ? { voiceSaveMode: saveMode } : {}),
        ...extraParams,
      }),
      reason,
    });
  };

  for (const chunk of chunks) {
    const hits = searchFeaturesVector(chunk, { limit: 2 });
    const topHit = hits[0];
    if (topHit && topHit.score >= 0.16) {
      pushFeature(topHit.feature.id, `По фразе «${chunk}»`);
    }
  }

  // Логическое дополнение цепочки для слоёв, заготовок, сырья, типа полуфабриката и влаги
  const touchesLayers =
    chosenIds.has('edit_layers_subrecipes') ||
    /(?:сло[ийя]|начинк|крем|корж|бисквит|конфи|заготовк|полуфабрикат)/.test(normalizedFull);

  if (touchesLayers) {
    const inferredCategory = inferSubRecipeCategoryFromText(normalizedFull);
    const defaultLoss = getDefaultLossConfigForCategory(inferredCategory);
    const catLabel = SUB_RECIPE_CATEGORY_LABELS[inferredCategory];

    const hasMatchingSubRecipe = snapshot.subRecipeNames.some((name) => {
      const lower = name.toLowerCase().replace(/ё/g, 'е');
      return normalizedFull
        .split(/\s+/)
        .some((w) => w.length >= 4 && lower.includes(stemRussianWord(w)));
    });

    if (!hasMatchingSubRecipe) {
      pushFeature(
        'subrecipe_create',
        `Новая заготовка (${catLabel}, потери ${defaultLoss.bakeLossPct}%/${defaultLoss.trimLossPct}%)`,
        {
          subRecipeCategory: inferredCategory,
          voiceBakeLoss: defaultLoss.bakeLossPct,
          voiceTrimLoss: defaultLoss.trimLossPct,
        },
      );
    }

    const missingIngredient = findMissingIngredientCue(normalizedFull, snapshot.pantryNames);
    if (missingIngredient) {
      pushFeature('pantry_create_ingredient', `Сырья «${missingIngredient}» нет в Кладовой`, {
        prefillName: missingIngredient,
      });
    }

    pushFeature('edit_culinary_losses', 'Учёт испарения влаги, упёка и срезки', {
      bakeLossPct: defaultLoss.bakeLossPct,
      trimLossPct: defaultLoss.trimLossPct,
    });
    pushFeature('edit_flavor_filling', 'Обновление вкуса, начинки и итогового расчёта');
  }

  const needsSaveOrPreviewConfirm =
    !saveMode && steps.some((step) => step.feature.requiresSaveConfirmation);

  const summarySpeech =
    steps.length > 0
      ? `Собрала маршрут из ${steps.length} шагов: ${steps.map((s) => s.feature.label.toLowerCase()).join(', ')}.`
      : 'Уточните, какой результат вы хотите получить: вес, слои, цену или заказ?';

  return {
    chunks,
    steps,
    needsSaveOrPreviewConfirm,
    summarySpeech,
  };
}

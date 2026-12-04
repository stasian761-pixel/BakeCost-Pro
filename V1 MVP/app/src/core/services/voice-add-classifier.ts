import type {
  VoiceActionIcon,
  VoiceSectionId,
  VoiceSuggestionCandidate,
} from '@/core/services/voice-types';
import {
  InMemoryVectorIndex,
  cleanSpeechNoise,
  stemRussianWord,
} from '@/core/services/voice-vector-engine';

export type VoiceAddEntityCategory = 'dessert' | 'order' | 'pantry' | 'subrecipe' | 'quote';

export interface VoiceAddGrammarInfo {
  category: VoiceAddEntityCategory;
  sectionId: VoiceSectionId;
  adjNewAcc: 'новый' | 'новое' | 'новую';
  nounAcc: string;
  nounGen: string;
  nounNom: string;
  editSourcePhrase: string;
}

export interface VoiceEntitySnapshotLite {
  pantryNames: readonly string[];
  subRecipeNames: readonly string[];
  dessertNames?: readonly string[];
  orderClientNames?: readonly string[];
}

export interface VoiceAddClassificationResult {
  isAddTrigger: boolean;
  subjectQuery: string;
  category: VoiceAddEntityCategory | null;
  matchedExistingName?: string;
  categoryConfidence: number;
  grammar?: VoiceAddGrammarInfo;
}

const GRAMMAR_BY_CATEGORY: Record<VoiceAddEntityCategory, VoiceAddGrammarInfo> = {
  dessert: {
    category: 'dessert',
    sectionId: 'desserts',
    adjNewAcc: 'новый',
    nounAcc: 'десерт',
    nounGen: 'десерта',
    nounNom: 'десерт',
    editSourcePhrase: 'из каталога десертов',
  },
  order: {
    category: 'order',
    sectionId: 'orders',
    adjNewAcc: 'новый',
    nounAcc: 'заказ',
    nounGen: 'заказа',
    nounNom: 'заказ',
    editSourcePhrase: 'из заказов',
  },
  pantry: {
    category: 'pantry',
    sectionId: 'pantry',
    adjNewAcc: 'новое',
    nounAcc: 'сырьё',
    nounGen: 'сырья',
    nounNom: 'сырьё',
    editSourcePhrase: 'из кладовой',
  },
  subrecipe: {
    category: 'subrecipe',
    sectionId: 'desserts',
    adjNewAcc: 'новую',
    nounAcc: 'заготовку',
    nounGen: 'заготовки',
    nounNom: 'заготовка',
    editSourcePhrase: 'из кладовой',
  },
  quote: {
    category: 'quote',
    sectionId: 'orders',
    adjNewAcc: 'новую',
    nounAcc: 'смету',
    nounGen: 'сметы',
    nounNom: 'смета',
    editSourcePhrase: 'из смет',
  },
};

const CATEGORY_SEMANTIC_DOCS: readonly { id: VoiceAddEntityCategory; searchText: string }[] = [
  {
    id: 'subrecipe',
    searchText:
      'заготовка полуфабрикат ганаш бисквит крем конфи компоте курд мусс начинка корж карамель пропитка пралине меренга зефирная масса глазурь чизкейковый слой',
  },
  {
    id: 'pantry',
    searchText:
      'кладовая сырье ингредиент продукт масло сливки молоко мука сахар яйца желток белок шоколад творог сыр маскарпоне креметте сметана желатин пектин орехи какао краситель мастика пудра',
  },
  {
    id: 'dessert',
    searchText:
      'десерт торт капкейк бенто трайфл пирожное эклер чизкейк меренговый рулет наполеон медовик красный бархат молочная девочка карточка рецепта',
  },
  {
    id: 'order',
    searchText:
      'заказ клиент бронь выдача доставка предоплата дата выдачи невеста день рождения календарь заказов',
  },
  {
    id: 'quote',
    searchText:
      'смета чек коммерческое предложение кп расценка прайс счёт на оплату сбп смета заказа',
  },
];

const CATEGORY_STEM_SETS: readonly { category: VoiceAddEntityCategory; stems: Set<string> }[] =
  CATEGORY_SEMANTIC_DOCS.map((doc) => ({
    category: doc.id,
    stems: new Set(
      doc.searchText
        .split(/\s+/)
        .map((w) => stemRussianWord(w))
        .filter((s) => s.length >= 3),
    ),
  }));

const CATEGORY_INDEX = new InMemoryVectorIndex<VoiceAddEntityCategory>(
  CATEGORY_SEMANTIC_DOCS.map((doc) => ({
    id: doc.id,
    item: doc.id,
    searchText: doc.searchText,
  })),
);

const ADD_TRIGGER_REGEX =
  /^(?:(?:пожалуйста|слушай|нужно|надо|хочу|можно|давай(?:те)?)\s+)*(?:добавим|добавь(?:те)?|добавить|внес[её]м|внеси(?:те)?|внести|завед[её]м|заведи(?:те)?|завести)(?=$|\s)/;

const EXPLICIT_CREATE_REGEX = /(?:^|\s)(?:создай(?:те)?|создадим|оформи(?:те)?)(?=$|\s)/;

const TRIGGER_STRIP_REGEX =
  /^(?:(?:нужно|надо|можно|хочу|пожалуйста|давай|давайте)\s+)*(?:добавим|добавь|добавьте|добавить|внес[её]м|внеси|внесите|внести|завед[её]м|заведи|заведите|завести|создай|создадим|оформи)\s*/gi;

const CATEGORY_NOUN_STRIP_REGEX =
  /\b(?:в\s+(?:кладовую|заказы|десерты|заготовки|сметы)|нов(?:ый|ую|ое|ые)|позици[юяей]|заготовк[уаи]|десерт|торт|заказ|сырь[еёя]|ингредиент|смет[уаы])\b/gi;

/**
 * Возвращает грамматическую справку (род, падежи) для выбранной категории сущности.
 */
export function getVoiceAddGrammar(category: VoiceAddEntityCategory): VoiceAddGrammarInfo {
  return GRAMMAR_BY_CATEGORY[category];
}

/**
 * Проверяет, содержит ли фраза триггер добавления/внесения новой или изменяемой позиции.
 */
export function isVoiceAddOrInsertTrigger(rawTranscript: string): boolean {
  const normalized = cleanSpeechNoise(rawTranscript);
  if (!normalized) return false;
  if (EXPLICIT_CREATE_REGEX.test(normalized) && !ADD_TRIGGER_REGEX.test(normalized)) {
    return false;
  }
  return ADD_TRIGGER_REGEX.test(normalized);
}

/**
 * Извлекает смысловой предмет после слов «добавь / давай внесём ...».
 */
export function extractAddSubjectQuery(rawTranscript: string): string {
  const trimmed = rawTranscript
    .replace(/[«»"()?!.,:;]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const withoutTrigger = trimmed.replace(TRIGGER_STRIP_REGEX, '').trim();
  const stripped = withoutTrigger
    .replace(/^(?:сюда|туда|нам|мне|в\s+базу)\s+/i, '')
    .replace(CATEGORY_NOUN_STRIP_REGEX, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return stripped;
}

/**
 * Определяет категорию напрямую по явным словам пользователя (в т.ч. при уточняющем вопросе).
 */
export function detectExplicitAddCategory(rawText: string): VoiceAddEntityCategory | null {
  const cleaned = cleanSpeechNoise(rawText);
  if (!cleaned) return null;

  if (/(?:заготовк|полуфабрикат)/.test(cleaned)) return 'subrecipe';
  if (/(?:смет|чек|кп|предложени)/.test(cleaned)) return 'quote';
  if (/(?:кладов|сырь|ингредиент|продукт|склад)/.test(cleaned)) return 'pantry';
  if (/(?:заказ|клиент|выдач|календар|бронь)/.test(cleaned)) return 'order';
  if (/(?:десерт|торт|капкейк|бенто|пирожн|рецепт)/.test(cleaned)) return 'dessert';
  return null;
}

function findBestDbEntityMatch(
  subjectQuery: string,
  snapshot: VoiceEntitySnapshotLite,
): { category: VoiceAddEntityCategory; name: string; score: number } | null {
  const qNorm = cleanSpeechNoise(subjectQuery);
  if (!qNorm || qNorm.length < 2) return null;

  const qTokens = qNorm
    .split(/\s+/)
    .map((token) => stemRussianWord(token))
    .filter((stem) => stem.length >= 3);

  const buckets: { category: VoiceAddEntityCategory; items: readonly string[] }[] = [
    { category: 'subrecipe', items: snapshot.subRecipeNames },
    { category: 'pantry', items: snapshot.pantryNames },
    { category: 'dessert', items: snapshot.dessertNames ?? [] },
    { category: 'order', items: snapshot.orderClientNames ?? [] },
  ];

  let best: { category: VoiceAddEntityCategory; name: string; score: number } | null = null;

  for (const bucket of buckets) {
    for (const candidateName of bucket.items) {
      const cNorm = cleanSpeechNoise(candidateName);
      if (!cNorm) continue;

      let score = 0;
      if (cNorm === qNorm) {
        score = 1.0;
      } else if (cNorm.includes(qNorm) || qNorm.includes(cNorm)) {
        score = 0.88;
      } else if (qTokens.length > 0) {
        const cStems = cNorm.split(/\s+/).map((w) => stemRussianWord(w));
        const matchedCount = qTokens.filter((qs) =>
          cStems.some((cs) => cs === qs || (qs.length >= 4 && cs.startsWith(qs))),
        ).length;
        if (matchedCount > 0) {
          score = 0.68 + (matchedCount / qTokens.length) * 0.2;
        }
      }

      if (score >= 0.68 && (!best || score > best.score)) {
        best = { category: bucket.category, name: candidateName, score };
      }
    }
  }

  return best;
}

/**
 * Классифицирует запрос «Добавь / Давай внесём <X>»:
 * 1) Ищет совпадение в RAM-кэше БД (заготовки, кладовая, десерты, заказы);
 * 2) Проверяет явные ключевые слова и компактный векторный индекс категорий;
 * 3) Подбирает верный грамматический род вопроса или возвращает category = null для уточнения.
 */
export function classifyVoiceAddIntent(
  rawTranscript: string,
  snapshot: VoiceEntitySnapshotLite = { pantryNames: [], subRecipeNames: [] },
): VoiceAddClassificationResult {
  if (!isVoiceAddOrInsertTrigger(rawTranscript)) {
    return {
      isAddTrigger: false,
      subjectQuery: '',
      category: null,
      categoryConfidence: 0,
    };
  }

  const subjectQuery = extractAddSubjectQuery(rawTranscript);
  const explicitCategory = detectExplicitAddCategory(rawTranscript);
  const dbMatch = findBestDbEntityMatch(subjectQuery, snapshot);

  // 1. Приоритет — найденная позиция в БД (или совпадение явной категории + БД)
  if (dbMatch && (!explicitCategory || explicitCategory === dbMatch.category)) {
    return {
      isAddTrigger: true,
      subjectQuery,
      category: dbMatch.category,
      matchedExistingName: dbMatch.name,
      categoryConfidence: Math.round(dbMatch.score * 100),
      grammar: GRAMMAR_BY_CATEGORY[dbMatch.category],
    };
  }

  // 2. Явное указание категории в тексте («Добавь в кладовую ваниль»)
  if (explicitCategory) {
    return {
      isAddTrigger: true,
      subjectQuery,
      category: explicitCategory,
      matchedExistingName: dbMatch?.category === explicitCategory ? dbMatch.name : undefined,
      categoryConfidence: 92,
      grammar: GRAMMAR_BY_CATEGORY[explicitCategory],
    };
  }

  // 3. Прямое совпадение по основам ключевых слов категорий + векторный поиск по смыслу
  const queryStems = cleanSpeechNoise(subjectQuery || rawTranscript)
    .split(/\s+/)
    .map((w) => stemRussianWord(w))
    .filter((s) => s.length >= 3);

  const stemScores: { category: VoiceAddEntityCategory; hits: number }[] = CATEGORY_STEM_SETS.map(
    (entry) => ({
      category: entry.category,
      hits: queryStems.filter((qs) => entry.stems.has(qs)).length,
    }),
  ).sort((a, b) => b.hits - a.hits);

  if (stemScores[0]?.hits > 0 && stemScores[0].hits > (stemScores[1]?.hits ?? 0)) {
    const matchedCat = stemScores[0].category;
    return {
      isAddTrigger: true,
      subjectQuery,
      category: matchedCat,
      categoryConfidence: 90,
      grammar: GRAMMAR_BY_CATEGORY[matchedCat],
    };
  }

  const vectorHits = CATEGORY_INDEX.search(subjectQuery || rawTranscript, 2, 0.14);
  const top = vectorHits[0];
  const second = vectorHits[1];
  const margin = top ? top.score - (second?.score ?? 0) : 0;

  if (top && (top.score >= 0.21 || (top.score >= 0.15 && margin >= 0.04))) {
    return {
      isAddTrigger: true,
      subjectQuery,
      category: top.item,
      categoryConfidence: Math.min(88, Math.round(top.score * 100 + 35)),
      grammar: GRAMMAR_BY_CATEGORY[top.item],
    };
  }

  return {
    isAddTrigger: true,
    subjectQuery,
    category: null,
    categoryConfidence: 0,
  };
}

/**
 * Формирует живую фразу-уточнение с учётом грамматического рода и наличия позиции в БД.
 */
export function buildConfirmCreateOrEditPrompt(
  category: VoiceAddEntityCategory,
  subjectQuery: string,
  matchedExistingName?: string,
): string {
  const g = GRAMMAR_BY_CATEGORY[category];
  if (matchedExistingName) {
    return `В базе есть ${g.nounNom} «${matchedExistingName}». Будем редактировать ${g.editSourcePhrase} или создаём ${g.adjNewAcc} ${g.nounAcc}?`;
  }

  const subjectHint = subjectQuery ? ` «${subjectQuery}»` : '';
  return `В базе пока нет ${g.nounGen}${subjectHint}. Создаём ${g.adjNewAcc} ${g.nounAcc} или будем редактировать ${g.editSourcePhrase}?`;
}

/**
 * Создаёт готовое действие перехода для ветки «Создать» или «Редактировать» по классификации.
 */
export function buildVoiceAddActionCandidate(params: {
  category: VoiceAddEntityCategory;
  mode: 'create' | 'edit';
  subjectQuery?: string;
  matchedExistingName?: string;
}): VoiceSuggestionCandidate {
  const { category, mode, subjectQuery = '', matchedExistingName } = params;
  const g = GRAMMAR_BY_CATEGORY[category];
  const prefill = matchedExistingName || subjectQuery;

  const iconByCategory: Record<VoiceAddEntityCategory, VoiceActionIcon> = {
    dessert: 'calculator',
    subrecipe: 'note',
    pantry: 'shopping-bag',
    order: 'scale',
    quote: 'message',
  };

  if (mode === 'create') {
    const startAckByCategory: Record<VoiceAddEntityCategory, string> = {
      dessert: 'Перехожу в создание десерта',
      subrecipe: 'Перехожу в создание новой заготовки',
      pantry: 'Перехожу к добавлению нового сырья в кладовую',
      order: 'Перехожу в создание нового заказа',
      quote: 'Перехожу к оформлению новой сметы',
    };

    const intent =
      category === 'subrecipe'
        ? 'CREATE_SUBRECIPE'
        : category === 'pantry'
          ? 'CREATE_PANTRY_ITEM'
          : category === 'order'
            ? 'CREATE_ORDER'
            : category === 'quote'
              ? 'OPEN_ORDER_QUOTE'
              : 'CREATE_DESSERT';

    return {
      intent,
      confidence: 94,
      label: `Создать ${g.adjNewAcc} ${g.nounAcc}${subjectQuery ? `: ${subjectQuery}` : ''}`,
      description: 'Откроет форму создания с готовым названием',
      icon: iconByCategory[category],
      params: {
        ...(prefill ? { prefillName: prefill } : {}),
        ...(category === 'dessert' ? { mode: 'new' } : {}),
        ...(category === 'subrecipe' ? { segment: 'prep', openCreateSubRecipe: true } : {}),
        ...(category === 'pantry' || category === 'order' ? { openCreate: true } : {}),
        voiceTtsReply: startAckByCategory[category],
      },
    };
  }

  const editAck = matchedExistingName
    ? `Открываю редактирование ${g.nounGen} «${matchedExistingName}»`
    : `Перехожу к редактированию ${g.editSourcePhrase}`;

  const editIntent =
    category === 'pantry'
      ? 'NAVIGATE_PANTRY'
      : category === 'order'
        ? 'NAVIGATE_ORDERS'
        : category === 'quote'
          ? 'OPEN_ORDER_QUOTE'
          : 'EDIT_LAYERS';

  return {
    intent: editIntent,
    confidence: 90,
    label: matchedExistingName
      ? `Редактировать «${matchedExistingName}»`
      : `Редактировать ${g.editSourcePhrase}`,
    description: 'Откроет редактирование существующей позиции',
    icon: iconByCategory[category],
    requiresSaveConfirmation: category === 'dessert' || category === 'subrecipe',
    params: {
      ...(matchedExistingName
        ? { clientName: matchedExistingName, prefillName: matchedExistingName }
        : {}),
      voiceTtsReply: editAck,
    },
  };
}

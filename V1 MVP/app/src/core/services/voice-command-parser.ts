import { roundCurrency } from '@/core/services/pricing-math';

/**
 * Типы интентов голосового помощника кондитера (VF-013).
 * Все термины ориентированы на живую речь мастера (без жаргона «Скейлер»/«Геометрия»).
 */
export type VoiceIntentType =
  | 'NAVIGATE_HOME'
  | 'NAVIGATE_PANTRY'
  | 'NAVIGATE_CALCULATOR'
  | 'NAVIGATE_PAN_RESCALE'
  | 'NAVIGATE_ORDERS'
  | 'NAVIGATE_CALENDAR'
  | 'NAVIGATE_SETTINGS'
  | 'SCALE_DIAMETER'
  | 'SCALE_RECTANGLE'
  | 'SET_LOSS_PRESET'
  | 'SET_PACKAGING'
  | 'SET_MARGIN'
  | 'QUERY_PRICE'
  | 'QUERY_INFLATION'
  | 'QUERY_TODAY_ORDERS'
  | 'CALL_CLIENT'
  | 'WHATSAPP_CLIENT'
  | 'RECORD_WEIGHT'
  | 'MARK_ORDER_READY'
  | 'ORAL_KITCHEN_MATH'
  | 'DICTATE_ORDER_NOTE'
  | 'UNKNOWN_SUGGEST';

export type VoiceActionIcon =
  | 'ruler'
  | 'scale'
  | 'shopping-bag'
  | 'calculator'
  | 'calendar'
  | 'phone'
  | 'message'
  | 'note'
  | 'settings'
  | 'home'
  | 'alert';

export interface VoiceSuggestionCandidate {
  intent: VoiceIntentType;
  confidence: number; // 0..100
  label: string;
  description?: string;
  icon: VoiceActionIcon;
  params: Record<string, string | number>;
}

export interface ParsedVoiceCommand {
  rawTranscript: string;
  normalizedTranscript: string;
  primaryIntent: VoiceIntentType;
  confidence: number; // >= 80 — автовыполнение; 35..79 — кнопки подтверждения; < 35 — базовые подсказки
  shouldAutoExecute: boolean;
  params: Record<string, string | number>;
  ttsResponse: string;
  suggestions: VoiceSuggestionCandidate[];
}

export interface VoiceParserContext {
  knownClientNames?: readonly string[];
  knownIngredientNames?: readonly string[];
}

// =============================================================================
// 1. Нормализация русских числительных и мер веса/размера
// =============================================================================

const UNITS_MAP: Record<string, number> = {
  ноль: 0,
  нуль: 0,
  один: 1,
  одна: 1,
  одно: 1,
  одной: 1,
  первой: 1,
  два: 2,
  две: 2,
  двух: 2,
  три: 3,
  трех: 3,
  трёх: 3,
  четыре: 4,
  четырех: 4,
  четырёх: 4,
  пять: 5,
  пяти: 5,
  шесть: 6,
  шести: 6,
  семь: 7,
  семи: 7,
  восемь: 8,
  восьми: 8,
  девять: 9,
  девяти: 9,
};

const TEENS_MAP: Record<string, number> = {
  десять: 10,
  десяти: 10,
  одиннадцать: 11,
  одиннадцати: 11,
  двенадцать: 12,
  двенадцати: 12,
  двенадцатый: 12,
  тринадцать: 13,
  тринадцати: 13,
  четырнадцать: 14,
  четырнадцати: 14,
  пятнадцать: 15,
  пятнадцати: 15,
  шестнадцать: 16,
  шестнадцати: 16,
  шестнадцатой: 16,
  шестнадцатую: 16,
  семнадцать: 17,
  семнадцати: 17,
  восемнадцать: 18,
  восемнадцати: 18,
  восемнадцатой: 18,
  восемнадцатую: 18,
  девятнадцать: 19,
  девятнадцати: 19,
};

const TENS_MAP: Record<string, number> = {
  двадцать: 20,
  двадцати: 20,
  двадцатой: 20,
  двадцатую: 20,
  тридцать: 30,
  тридцати: 30,
  сорок: 40,
  сорока: 40,
  пятьдесят: 50,
  пятидесяти: 50,
  шестьдесят: 60,
  шестидесяти: 60,
  семьдесят: 70,
  семидесяти: 70,
  восемьдесят: 80,
  восьмидесяти: 80,
  девяносто: 90,
  девяноста: 90,
};

const HUNDREDS_MAP: Record<string, number> = {
  сто: 100,
  ста: 100,
  двести: 200,
  двухсот: 200,
  триста: 300,
  трёхсот: 300,
  трехсот: 300,
  четыреста: 400,
  четырехсот: 400,
  четырёхсот: 400,
  пятьсот: 500,
  пятисот: 500,
  шестьсот: 600,
  шестисот: 600,
  семьсот: 700,
  семисот: 700,
  восемьсот: 800,
  восьмисот: 800,
  девятьсот: 900,
  девятисот: 900,
};

const THOUSANDS_MAP: Record<string, number> = {
  тысяча: 1000,
  тысячи: 1000,
  тысяч: 1000,
  тыщи: 1000,
};

const ORDINAL_UNIT_ROOTS: Record<string, number> = {
  перв: 1,
  втор: 2,
  треть: 3,
  четверт: 4,
  пят: 5,
  шест: 6,
  седьм: 7,
  восьм: 8,
  девят: 9,
};

function resolveNumericToken(
  token: string,
): { kind: 'mult' | 'hundred' | 'ten' | 'teen' | 'unit'; value: number } | null {
  if (token in THOUSANDS_MAP) return { kind: 'mult', value: 1000 };
  if (token in HUNDREDS_MAP) return { kind: 'hundred', value: HUNDREDS_MAP[token] };
  if (token in TENS_MAP) return { kind: 'ten', value: TENS_MAP[token] };
  if (token in TEENS_MAP) return { kind: 'teen', value: TEENS_MAP[token] };
  if (token in UNITS_MAP) return { kind: 'unit', value: UNITS_MAP[token] };

  // Поддержка порядковых числительных («двадцать второй», «шестнадцатую форму»)
  for (const [root, val] of Object.entries(ORDINAL_UNIT_ROOTS)) {
    if (token.startsWith(root) && /(ой|ая|ое|ую|ом|ых|ым)$/.test(token)) {
      return { kind: 'unit', value: val };
    }
  }
  return null;
}

/**
 * Преобразует русские числительные и разговорные меры («двадцать два», «полтора», «две тысячи сто двадцать») в цифры.
 */
export function normalizeRussianNumbers(rawText: string): string {
  const preCleaned = rawText
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/(^|\s)полкило(?=$|[\s.,!?])/g, '$1500 грамм')
    .replace(/(^|\s)пол\s+кило(?=$|[\s.,!?])/g, '$1500 грамм')
    .replace(/(^|\s)(?:полтора|полторы|полутора)(?=$|[\s.,!?])/g, '$11.5');

  const tokens = preCleaned.split(/\s+/);
  const output: string[] = [];

  let i = 0;
  while (i < tokens.length) {
    const cleanWord = tokens[i].replace(/^[.,!?;:«»"()]+|[.,!?;:«»"()]+$/g, '');
    const punctuationSuffix = tokens[i].slice(cleanWord.length);

    // Обработка «два с половиной» -> 2.5
    if (i + 2 < tokens.length && tokens[i + 1] === 'с' && tokens[i + 2].startsWith('половин')) {
      const baseNum = Number.isFinite(Number(cleanWord))
        ? Number(cleanWord)
        : resolveNumericToken(cleanWord)?.value;
      if (baseNum !== undefined) {
        output.push(`${baseNum + 0.5}`);
        i += 3;
        continue;
      }
    }

    const firstMeta = resolveNumericToken(cleanWord);
    if (!firstMeta) {
      output.push(tokens[i]);
      i += 1;
      continue;
    }

    let total = 0;
    let currentGroup = 0;
    let consumed = 0;
    let j = i;

    while (j < tokens.length) {
      const w = tokens[j].replace(/^[.,!?;:«»"()]+|[.,!?;:«»"()]+$/g, '');
      const meta = resolveNumericToken(w);
      if (!meta) break;

      if (meta.kind === 'mult') {
        total += (currentGroup === 0 ? 1 : currentGroup) * meta.value;
        currentGroup = 0;
      } else {
        // Если уже набрана группа одного разряда (например, "с 16" пропущено, но "двадцать два" -> ок;
        // а "десять двенадцать" — два отдельных числа)
        if (
          (meta.kind === 'hundred' && currentGroup >= 100) ||
          (meta.kind === 'ten' && currentGroup % 100 >= 20) ||
          (meta.kind === 'teen' && currentGroup % 100 >= 10) ||
          (meta.kind === 'unit' && currentGroup % 10 > 0)
        ) {
          break;
        }
        currentGroup += meta.value;
      }

      consumed += 1;
      j += 1;
    }

    const resolved = total + currentGroup;
    output.push(`${resolved}${consumed === 1 ? punctuationSuffix : ''}`);
    i += consumed;
  }

  return output.join(' ').replace(/(\d),(\d)/g, '$1.$2');
}

// =============================================================================
// 2. Лёгкий русский стеммер и расстояние Левенштейна
// =============================================================================

const RU_ENDINGS_REGEX =
  /(ами|ями|ого|его|ому|ему|ими|ыми|ться|ешь|ишь|ете|ите|ать|ять|ить|еть|ут|ют|ат|ят|ал|ял|ил|ая|яя|ое|ее|ые|ие|ую|юю|ой|ей|ом|ем|ах|ях|у|ю|а|я|е|и|ы|о|ь|й)$/;

/**
 * Отбрасывает частотные падежные и глагольные окончания для смыслового сопоставления слов.
 */
export function stemRussianWord(word: string): string {
  const clean = word
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^а-яa-z0-9]/g, '');
  if (clean.length <= 3) return clean;
  const stemmed = clean.replace(RU_ENDINGS_REGEX, '');
  return stemmed.length >= 3 ? stemmed : clean.slice(0, 3);
}

/**
 * Вычисляет расстояние Левенштейна между двумя строками.
 */
export function levenshteinDistance(a: string, b: string): number {
  const s1 = a.toLowerCase();
  const s2 = b.toLowerCase();
  if (s1 === s2) return 0;
  if (s1.length === 0) return s2.length;
  if (s2.length === 0) return s1.length;

  const prev = Array.from({ length: s2.length + 1 }, (_, idx) => idx);
  const curr = new Array<number>(s2.length + 1).fill(0);

  for (let i = 1; i <= s1.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= s2.length; j += 1) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= s2.length; j += 1) {
      prev[j] = curr[j];
    }
  }
  return prev[s2.length];
}

// =============================================================================
// 3. Вспомогательные экстракторы параметров
// =============================================================================

function extractAllNumbers(text: string): number[] {
  const matches = text.match(/\d+(?:\.\d+)?/g);
  if (!matches) return [];
  return matches.map((m) => Number.parseFloat(m)).filter((n) => Number.isFinite(n));
}

function extractClientNameAfterCue(
  rawText: string,
  normalizedText: string,
  knownClients: readonly string[],
): string | null {
  const tokens = normalizedText.split(/\s+/).map((w) => w.replace(/[^а-яa-z0-9-]/gi, ''));

  // 1. Поиск среди реальных клиентов базы SQLite (по нечёткому совпадению основ имени)
  for (const fullName of knownClients) {
    const nameParts = fullName
      .toLowerCase()
      .replace(/ё/g, 'е')
      .split(/\s+/)
      .filter((p) => p.length >= 3);

    for (const part of nameParts) {
      const partStem = stemRussianWord(part);
      for (const word of tokens) {
        if (word.length < 3) continue;
        if (
          word.startsWith(partStem) ||
          stemRussianWord(word) === partStem ||
          levenshteinDistance(word, part) <= 2
        ) {
          return fullName;
        }
      }
    }
  }

  // 2. Поиск по синтаксическим маркерам (позвони / напиши / к заказу + Имя)
  const cueMatch = rawText.match(
    /(?:позвони(?:ть)?|набери|напиши(?:те)?|отправь|сообщение|заказ[ауе]?|клиент[ауе]?)\s+(?:в\s+(?:whatsapp|ватсап|вотсап)\s+)?(?:клиенту\s+)?([А-ЯЁA-Z][а-яёa-z]+)/i,
  );
  if (cueMatch?.[1]) {
    const candidate = cueMatch[1];
    const stopWords = ['клиенту', 'заказ', 'заказа', 'сегодня', 'завтра', 'ватсап', 'whatsapp'];
    if (!stopWords.includes(candidate.toLowerCase())) {
      return candidate;
    }
  }

  // 3. Если в начале предложения с заглавной буквы стоит имя (например: "Марина просила...")
  const firstCapitalMatch = rawText
    .trim()
    .match(/^([А-ЯЁ][а-яё]{2,18})\s+(?:просил|сказал|хочет|написал|попросил|нужн)/);
  if (firstCapitalMatch?.[1]) {
    return firstCapitalMatch[1];
  }

  return null;
}

const INGREDIENT_STOP_WORDS = new Set([
  'сколько',
  'стоит',
  'цена',
  'почем',
  'стоимость',
  'какая',
  'текущая',
  'подскажи',
  'скажи',
  'назови',
  'на',
  'за',
  'пачка',
  'пачку',
  'упаковку',
  'грамм',
  'кг',
  'килограмм',
  'брала',
  'купила',
  'для',
  'наполеона',
  'торта',
  'а',
  'и',
  'у',
  'нас',
]);

function extractIngredientQuery(normalizedText: string): string {
  return normalizedText
    .replace(/[.,!?;:«»"()]+/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 0 && !INGREDIENT_STOP_WORDS.has(word))
    .join(' ')
    .trim();
}

// =============================================================================
// 4. Устный кухонный калькулятор (без смены экрана)
// =============================================================================

function tryParseOralMath(normalizedText: string): ParsedVoiceCommand | null {
  const nums = extractAllNumbers(normalizedText);
  if (nums.length < 2) return null;

  const isMultiply =
    /(?:умнож|увелич.*в|(?:^|\s)на(?=\s))/.test(normalizedText) &&
    !/(?:противн|квадрат|прямоугольн|форм|раздел|подел|дели)/.test(normalizedText) &&
    /(?:сколько|будет|умнож|получится|равн|(?:^|\s)раз(?=$|\s)|коэффициент)/.test(normalizedText);

  if (isMultiply) {
    const a = nums[0];
    const b = nums[1];
    const res = roundCurrency(a * b);
    const unit = /(?:грам|(?:^|\s)г(?=$|[\s.,!?]))/.test(normalizedText)
      ? ' грамм'
      : /кг|кило/.test(normalizedText)
        ? ' килограмма'
        : '';
    const ttsResponse = `${a} умножить на ${b} будет ${res}${unit}`;
    return {
      rawTranscript: normalizedText,
      normalizedTranscript: normalizedText,
      primaryIntent: 'ORAL_KITCHEN_MATH',
      confidence: 95,
      shouldAutoExecute: true,
      params: { operation: 'multiply', a, b, result: res },
      ttsResponse,
      suggestions: [
        {
          intent: 'ORAL_KITCHEN_MATH',
          confidence: 95,
          label: `Результат: ${res}${unit}`,
          icon: 'calculator',
          params: { result: res },
        },
      ],
    };
  }

  const isDivide = /(?:раздели|подели|делить)/.test(normalizedText);
  if (isDivide && nums[1] !== 0) {
    const a = nums[0];
    const b = nums[1];
    const res = Number((a / b).toFixed(2));
    const ttsResponse = `${a} разделить на ${b} будет ${res}`;
    return {
      rawTranscript: normalizedText,
      normalizedTranscript: normalizedText,
      primaryIntent: 'ORAL_KITCHEN_MATH',
      confidence: 95,
      shouldAutoExecute: true,
      params: { operation: 'divide', a, b, result: res },
      ttsResponse,
      suggestions: [
        {
          intent: 'ORAL_KITCHEN_MATH',
          confidence: 95,
          label: `Результат: ${res}`,
          icon: 'calculator',
          params: { result: res },
        },
      ],
    };
  }

  const isLossCalc =
    /(?:упек|упёк|срезк|потер)/.test(normalizedText) &&
    /процент|%/.test(normalizedText) &&
    /от\s+\d/.test(normalizedText);
  if (isLossCalc) {
    const pct = Math.min(50, nums[0]);
    const weight = nums[1];
    const netWeight = Math.round(weight * (1 - pct / 100));
    const ttsResponse = `При потере ${pct} процентов от ${weight} грамм останется ${netWeight} грамм чистого веса`;
    return {
      rawTranscript: normalizedText,
      normalizedTranscript: normalizedText,
      primaryIntent: 'ORAL_KITCHEN_MATH',
      confidence: 94,
      shouldAutoExecute: true,
      params: { operation: 'loss', pct, weight, result: netWeight },
      ttsResponse,
      suggestions: [
        {
          intent: 'ORAL_KITCHEN_MATH',
          confidence: 94,
          label: `Чистый выход: ${netWeight} г`,
          icon: 'scale',
          params: { result: netWeight },
        },
      ],
    };
  }

  return null;
}

// =============================================================================
// 5. Кластерный смысловой скоринг для живых разговорных фраз (Semantic Fallback)
// =============================================================================

interface SemanticRule {
  intent: VoiceIntentType;
  label: string;
  icon: VoiceActionIcon;
  stems: { stem: string; weight: number }[];
  defaultParams?: Record<string, string | number>;
}

const SEMANTIC_CLUSTERS: SemanticRule[] = [
  {
    intent: 'NAVIGATE_PAN_RESCALE',
    label: 'Пересчёт формы и яиц',
    icon: 'ruler',
    stems: [
      { stem: 'форм', weight: 3.2 },
      { stem: 'диаметр', weight: 4.0 },
      { stem: 'кольц', weight: 3.5 },
      { stem: 'противн', weight: 3.5 },
      { stem: 'маленьк', weight: 2.2 },
      { stem: 'больш', weight: 2.0 },
      { stem: 'побольш', weight: 2.8 },
      { stem: 'поменьш', weight: 2.8 },
      { stem: 'увелич', weight: 2.8 },
      { stem: 'уменьш', weight: 2.8 },
      { stem: 'пересчита', weight: 2.4 },
      { stem: 'перевод', weight: 2.2 },
      { stem: 'размер', weight: 2.5 },
      { stem: 'яйц', weight: 2.2 },
      { stem: 'яиц', weight: 2.2 },
    ],
  },
  {
    intent: 'NAVIGATE_CALCULATOR',
    label: 'Калькулятор себестоимости и веса',
    icon: 'calculator',
    stems: [
      { stem: 'калькулятор', weight: 4.0 },
      { stem: 'посчита', weight: 2.6 },
      { stem: 'расчет', weight: 3.2 },
      { stem: 'себестоим', weight: 3.8 },
      { stem: 'прибыл', weight: 3.0 },
      { stem: 'марж', weight: 3.0 },
      { stem: 'вес', weight: 2.2 },
      { stem: 'налог', weight: 2.5 },
      { stem: 'упек', weight: 2.8 },
      { stem: 'срезк', weight: 2.8 },
      { stem: 'упаков', weight: 2.5 },
      { stem: 'коробк', weight: 2.5 },
      { stem: 'торт', weight: 1.6 },
      { stem: 'сдела', weight: 1.4 },
    ],
  },
  {
    intent: 'NAVIGATE_PANTRY',
    label: 'Открыть Кладовую сырья',
    icon: 'shopping-bag',
    stems: [
      { stem: 'кладов', weight: 4.5 },
      { stem: 'ингредиент', weight: 4.0 },
      { stem: 'сырь', weight: 3.8 },
      { stem: 'склад', weight: 3.5 },
      { stem: 'продукт', weight: 3.0 },
      { stem: 'подорож', weight: 3.2 },
      { stem: 'инфляц', weight: 3.5 },
      { stem: 'поменя', weight: 1.8 },
      { stem: 'цен', weight: 2.2 },
      { stem: 'масл', weight: 2.0 },
      { stem: 'сливк', weight: 2.0 },
    ],
  },
  {
    intent: 'NAVIGATE_CALENDAR',
    label: 'Календарь дедлайнов на сегодня',
    icon: 'calendar',
    stems: [
      { stem: 'календар', weight: 4.5 },
      { stem: 'дедлайн', weight: 4.2 },
      { stem: 'сегодн', weight: 2.0 },
      { stem: 'завтр', weight: 2.0 },
      { stem: 'отдава', weight: 3.2 },
      { stem: 'успева', weight: 2.6 },
      { stem: 'график', weight: 3.0 },
      { stem: 'расписан', weight: 3.0 },
      { stem: 'горящ', weight: 3.5 },
    ],
  },
  {
    intent: 'NAVIGATE_ORDERS',
    label: 'Журнал заказов и выдача',
    icon: 'scale',
    stems: [
      { stem: 'заказ', weight: 3.4 },
      { stem: 'журнал', weight: 3.8 },
      { stem: 'клиент', weight: 2.5 },
      { stem: 'выда', weight: 3.0 },
      { stem: 'весах', weight: 3.0 },
      { stem: 'задаток', weight: 2.8 },
      { stem: 'предоплат', weight: 2.8 },
    ],
  },
  {
    intent: 'NAVIGATE_SETTINGS',
    label: 'Настройки и реквизиты СБП',
    icon: 'settings',
    stems: [
      { stem: 'настро', weight: 4.2 },
      { stem: 'сбп', weight: 4.2 },
      { stem: 'реквизит', weight: 4.0 },
      { stem: 'карт', weight: 2.2 },
      { stem: 'экран', weight: 2.4 },
      { stem: 'ставк', weight: 2.5 },
    ],
  },
];

function scoreSemanticFallback(
  rawText: string,
  normalizedText: string,
  context: VoiceParserContext,
): VoiceSuggestionCandidate[] {
  const words = normalizedText.split(/\s+/).filter(Boolean);
  const stems = words.map(stemRussianWord);
  const scored: VoiceSuggestionCandidate[] = [];

  // 1. Проверяем, есть ли в произвольной речи имя клиента из базы или заметка для заказа
  const matchedClient = extractClientNameAfterCue(
    rawText,
    normalizedText,
    context.knownClientNames ?? [],
  );
  const hasNoteCue =
    /(?:просил|добав|без\s+|надпис|аллерг|начинк|крем|декор|заметк|вишн|орех|шоколад|ягод|пожела)/.test(
      normalizedText,
    );

  if (matchedClient && hasNoteCue) {
    scored.push({
      intent: 'DICTATE_ORDER_NOTE',
      confidence: 76,
      label: `Добавить эту фразу в заметку к заказу (${matchedClient})`,
      description: rawText.trim(),
      icon: 'note',
      params: { clientName: matchedClient, noteText: rawText.trim() },
    });
  } else if (matchedClient) {
    scored.push({
      intent: 'CALL_CLIENT',
      confidence: 62,
      label: `Связаться или открыть заказ (${matchedClient})`,
      icon: 'phone',
      params: { clientName: matchedClient },
    });
  }

  // 2. Кластерная оценка всех экранов и инструментов по смыслу
  for (const cluster of SEMANTIC_CLUSTERS) {
    let rawScore = 0;
    const matched = new Set<string>();

    for (const s of stems) {
      for (const ruleStem of cluster.stems) {
        if (
          !matched.has(ruleStem.stem) &&
          (s.startsWith(ruleStem.stem) ||
            (ruleStem.stem.startsWith(s) && s.length >= 4) ||
            levenshteinDistance(s, ruleStem.stem) <= 1)
        ) {
          rawScore += ruleStem.weight;
          matched.add(ruleStem.stem);
        }
      }
    }

    if (rawScore >= 2.6) {
      // Нормализация в диапазон 35..78 (чтобы нечёткие фразы всегда давали кнопки подтверждения)
      const confidence = Math.min(78, Math.max(38, Math.round(rawScore * 11)));
      scored.push({
        intent: cluster.intent,
        confidence,
        label: cluster.label,
        icon: cluster.icon,
        params: cluster.defaultParams ?? {},
      });
    }
  }

  scored.sort((a, b) => b.confidence - a.confidence);

  // Возвращаем до 3 уникальных вариантов
  const unique: VoiceSuggestionCandidate[] = [];
  const seen = new Set<VoiceIntentType>();
  for (const item of scored) {
    if (!seen.has(item.intent)) {
      seen.add(item.intent);
      unique.push(item);
    }
    if (unique.length >= 3) break;
  }

  return unique;
}

// =============================================================================
// 6. Главная функция разбора голосовой команды
// =============================================================================

/**
 * Разбирает произвольную русскую фразу кондитера (STT) за < 15 мс без внешних API:
 * - Чёткие команды (confidence >= 80) помечаются флагом `shouldAutoExecute: true`
 * - Разговорные фразы без точных ключевых слов формируют 2–3 умные кнопки по смыслу
 */
export function parseKitchenVoiceCommand(
  rawTranscript: string,
  context: VoiceParserContext = {},
): ParsedVoiceCommand {
  const trimmed = rawTranscript.trim();
  const normalized = normalizeRussianNumbers(trimmed);
  const nums = extractAllNumbers(normalized);

  if (!trimmed) {
    return {
      rawTranscript,
      normalizedTranscript: '',
      primaryIntent: 'UNKNOWN_SUGGEST',
      confidence: 0,
      shouldAutoExecute: false,
      params: {},
      ttsResponse: 'Я не расслышала команду. Повторите, пожалуйста.',
      suggestions: getDefaultQuickSuggestions(),
    };
  }

  // 1. Устный кухонный калькулятор вслух
  const oralMath = tryParseOralMath(normalized);
  if (oralMath) {
    return { ...oralMath, rawTranscript: trimmed };
  }

  // 2. Явная диктовка заметки к заказу клиента
  const explicitNoteMatch = trimmed.match(
    /^(?:запиши|добавь|пометь|сохрани)(?:\s+заметку|\s+пометку)?(?:\s+к\s+заказу|\s+клиенту)?\s+([А-ЯЁA-Zа-яёa-z]+)[\s:,-]+(.+)$/i,
  );
  const isPackagingPhrase = /(?:упаковк|коробк|бенто|тар[аыу])/.test(normalized);
  if (
    explicitNoteMatch &&
    !isPackagingPhrase &&
    /(?:заметк|пометк|коммент|заказ|клиент|:)/.test(normalized)
  ) {
    const clientQuery = explicitNoteMatch[1].trim();
    const noteBody = explicitNoteMatch[2].trim();
    const matchedClient =
      extractClientNameAfterCue(trimmed, normalized, context.knownClientNames ?? []) ?? clientQuery;

    return {
      rawTranscript: trimmed,
      normalizedTranscript: normalized,
      primaryIntent: 'DICTATE_ORDER_NOTE',
      confidence: 92,
      shouldAutoExecute: true,
      params: { clientName: matchedClient, noteText: noteBody },
      ttsResponse: `Записала заметку к заказу клиента ${matchedClient}`,
      suggestions: [
        {
          intent: 'DICTATE_ORDER_NOTE',
          confidence: 92,
          label: `Сохранить заметку для ${matchedClient}`,
          description: noteBody,
          icon: 'note',
          params: { clientName: matchedClient, noteText: noteBody },
        },
      ],
    };
  }

  // 3. Звонки и WhatsApp клиенту в 1 тап
  if (/^(?:позвони|набери|звонок)(?=\s|$)/i.test(normalized)) {
    const client = extractClientNameAfterCue(trimmed, normalized, context.knownClientNames ?? []);
    if (client) {
      return {
        rawTranscript: trimmed,
        normalizedTranscript: normalized,
        primaryIntent: 'CALL_CLIENT',
        confidence: 95,
        shouldAutoExecute: true,
        params: { clientName: client },
        ttsResponse: `Набираю клиента ${client}`,
        suggestions: [
          {
            intent: 'CALL_CLIENT',
            confidence: 95,
            label: `Позвонить: ${client}`,
            icon: 'phone',
            params: { clientName: client },
          },
        ],
      };
    }
  }

  if (/(?:напиши|отправь|открой).*(?:whatsapp|ватсап|вотсап|вацап)/i.test(normalized)) {
    const client = extractClientNameAfterCue(trimmed, normalized, context.knownClientNames ?? []);
    if (client) {
      return {
        rawTranscript: trimmed,
        normalizedTranscript: normalized,
        primaryIntent: 'WHATSAPP_CLIENT',
        confidence: 95,
        shouldAutoExecute: true,
        params: { clientName: client },
        ttsResponse: `Открываю чат WhatsApp с клиентом ${client}`,
        suggestions: [
          {
            intent: 'WHATSAPP_CLIENT',
            confidence: 95,
            label: `WhatsApp: ${client}`,
            icon: 'message',
            params: { clientName: client },
          },
        ],
      };
    }
  }

  // 4. Фиксация фактического веса с весов (VF-007)
  if (
    /(?:зафиксируй|на весах|фактический вес|запиши вес|взвесила)/.test(normalized) &&
    nums.length >= 1
  ) {
    const rawVal = nums[0];
    const isKg =
      /кг|кило/.test(normalized) ||
      (rawVal < 20 && !/(?:грам|(?:^|\s)г(?=$|[\s.,!?]))/.test(normalized));
    const grams = isKg ? Math.round(rawVal * 1000) : Math.round(rawVal);

    return {
      rawTranscript: trimmed,
      normalizedTranscript: normalized,
      primaryIntent: 'RECORD_WEIGHT',
      confidence: 93,
      shouldAutoExecute: true,
      params: { grams, weightKg: Number((grams / 1000).toFixed(3)) },
      ttsResponse: `Фиксирую вес ${grams} грамм для выдачи заказа`,
      suggestions: [
        {
          intent: 'RECORD_WEIGHT',
          confidence: 93,
          label: `Зафиксировать вес: ${grams} г`,
          icon: 'scale',
          params: { grams, weightKg: Number((grams / 1000).toFixed(3)) },
        },
      ],
    };
  }

  // 5. Прямоугольная / квадратная форма ("противень 30 на 40", "квадрат 20 на 20")
  if (/(?:противен|квадрат|прямоугольн)/.test(normalized) && nums.length >= 2) {
    const w = Math.round(nums[0]);
    const h = Math.round(nums[1]);
    return {
      rawTranscript: trimmed,
      normalizedTranscript: normalized,
      primaryIntent: 'SCALE_RECTANGLE',
      confidence: 92,
      shouldAutoExecute: true,
      params: { widthCm: w, lengthCm: h, shape: w === h ? 'square' : 'rectangle' },
      ttsResponse: `Открываю пересчёт для формы ${w} на ${h} сантиметров`,
      suggestions: [
        {
          intent: 'SCALE_RECTANGLE',
          confidence: 92,
          label: `Пересчитать форму ${w}×${h} см`,
          icon: 'ruler',
          params: { widthCm: w, lengthCm: h, shape: w === h ? 'square' : 'rectangle' },
        },
      ],
    };
  }

  // 6. Пересчет диаметра круглой формы ("переведи с 16 на 22", "форма 22 вместо 18", "диаметр 22")
  if (
    /(?:форм|диаметр|кольц|пересчит|переведи|яиц)/.test(normalized) &&
    nums.length >= 1 &&
    !/(?:противен|квадрат|прямоугольн)/.test(normalized)
  ) {
    const fromToMatch = normalized.match(/с\s+(\d+(?:\.\d+)?)\s+на\s+(\d+(?:\.\d+)?)/);
    const insteadMatch = normalized.match(/(\d+(?:\.\d+)?)\s+вместо\s+(\d+(?:\.\d+)?)/);

    const sourceDiameter = fromToMatch
      ? Number.parseFloat(fromToMatch[1])
      : insteadMatch
        ? Number.parseFloat(insteadMatch[2])
        : undefined;
    const targetDiameter = fromToMatch
      ? Number.parseFloat(fromToMatch[2])
      : insteadMatch
        ? Number.parseFloat(insteadMatch[1])
        : nums[0];

    if (targetDiameter >= 6 && targetDiameter <= 100) {
      const ratioText =
        sourceDiameter && sourceDiameter > 0
          ? ` (коэффициент ${Number(((targetDiameter / sourceDiameter) ** 2).toFixed(2))})`
          : '';
      return {
        rawTranscript: trimmed,
        normalizedTranscript: normalized,
        primaryIntent: 'SCALE_DIAMETER',
        confidence: 94,
        shouldAutoExecute: true,
        params: {
          targetDiameter,
          ...(sourceDiameter ? { sourceDiameter } : {}),
        },
        ttsResponse: sourceDiameter
          ? `Перевожу рецепт с ${sourceDiameter} на ${targetDiameter} сантиметров`
          : `Открываю пересчёт на форму ${targetDiameter} сантиметров`,
        suggestions: [
          {
            intent: 'SCALE_DIAMETER',
            confidence: 94,
            label: `Форма ${targetDiameter} см${ratioText}`,
            icon: 'ruler',
            params: {
              targetDiameter,
              ...(sourceDiameter ? { sourceDiameter } : {}),
            },
          },
        ],
      };
    }
  }

  // 7. Параметры калькулятора: упёк / срезка / упаковка / маржа
  if (/(?:упек|упёк|срезк)/.test(normalized) && nums.length >= 1) {
    const bakeMatch = normalized.match(/(?:упек|упёк)\s+(\d+)/);
    const trimMatch = normalized.match(/срезк\w*\s+(\d+)/);
    const bake = bakeMatch ? Number(bakeMatch[1]) : nums[0];
    const trim = trimMatch ? Number(trimMatch[1]) : (nums[1] ?? 12);

    return {
      rawTranscript: trimmed,
      normalizedTranscript: normalized,
      primaryIntent: 'SET_LOSS_PRESET',
      confidence: 90,
      shouldAutoExecute: true,
      params: { bakeLossPct: bake, trimLossPct: trim },
      ttsResponse: `Выставляю упёк ${bake} процентов и срезку ${trim} процентов`,
      suggestions: [
        {
          intent: 'SET_LOSS_PRESET',
          confidence: 90,
          label: `Упёк +${bake}% / Срезка +${trim}%`,
          icon: 'calculator',
          params: { bakeLossPct: bake, trimLossPct: trim },
        },
      ],
    };
  }

  if (
    /(?:упаковк|коробк|бенто|тар[аыу])/.test(normalized) &&
    /(?:добав|постав|выбер|стандарт|280|110|145|без)/.test(normalized)
  ) {
    const presetCode = /бенто/.test(normalized)
      ? 'bento_cake'
      : /капкейк/.test(normalized)
        ? 'cupcakes_6x'
        : /без/.test(normalized)
          ? 'none'
          : 'standard_cake_d24';
    const labelMap: Record<string, string> = {
      standard_cake_d24: 'Упаковка торт d24 (280 ₽)',
      bento_cake: 'Упаковка бенто (110 ₽)',
      cupcakes_6x: 'Упаковка капкейки 6 шт (145 ₽)',
      none: 'Без упаковки (0 ₽)',
    };
    return {
      rawTranscript: trimmed,
      normalizedTranscript: normalized,
      primaryIntent: 'SET_PACKAGING',
      confidence: 88,
      shouldAutoExecute: true,
      params: { presetCode },
      ttsResponse: `Применяю комплект: ${labelMap[presetCode]}`,
      suggestions: [
        {
          intent: 'SET_PACKAGING',
          confidence: 88,
          label: labelMap[presetCode],
          icon: 'shopping-bag',
          params: { presetCode },
        },
      ],
    };
  }

  if (/(?:маржа|наценка)/.test(normalized) && nums.length >= 1) {
    const margin = Math.min(85, Math.max(5, Math.round(nums[0])));
    return {
      rawTranscript: trimmed,
      normalizedTranscript: normalized,
      primaryIntent: 'SET_MARGIN',
      confidence: 90,
      shouldAutoExecute: true,
      params: { marginPercent: margin },
      ttsResponse: `Устанавливаю маржу ${margin} процентов в калькуляторе`,
      suggestions: [
        {
          intent: 'SET_MARGIN',
          confidence: 90,
          label: `Установить маржу ${margin}%`,
          icon: 'calculator',
          params: { marginPercent: margin },
        },
      ],
    };
  }

  // 8. Запрос цены сырья или инфляции
  if (/(?:сколько стоит|почем|какая цена|цена на|цена(?=\s|$))/.test(normalized)) {
    const query = extractIngredientQuery(normalized);
    if (query.length >= 2) {
      return {
        rawTranscript: trimmed,
        normalizedTranscript: normalized,
        primaryIntent: 'QUERY_PRICE',
        confidence: 93,
        shouldAutoExecute: true,
        params: { query },
        ttsResponse: `Ищу в кладовой: ${query}`,
        suggestions: [
          {
            intent: 'QUERY_PRICE',
            confidence: 93,
            label: `Проверить цену: ${query}`,
            icon: 'shopping-bag',
            params: { query },
          },
        ],
      };
    }
  }

  if (/(?:что подорожал|какие цены выросл|покажи инфляц|рост цен)/.test(normalized)) {
    return {
      rawTranscript: trimmed,
      normalizedTranscript: normalized,
      primaryIntent: 'QUERY_INFLATION',
      confidence: 91,
      shouldAutoExecute: true,
      params: {},
      ttsResponse: 'Проверяю изменение цен в кладовой и влияние на заказы',
      suggestions: [
        {
          intent: 'QUERY_INFLATION',
          confidence: 91,
          label: 'Показать изменения цен',
          icon: 'alert',
          params: {},
        },
      ],
    };
  }

  // 9. Запросы по заказам и статусам
  if (/(?:что сегодня отдава|какие заказы на сегодня|горящие заказы|что горит)/.test(normalized)) {
    return {
      rawTranscript: trimmed,
      normalizedTranscript: normalized,
      primaryIntent: 'QUERY_TODAY_ORDERS',
      confidence: 92,
      shouldAutoExecute: true,
      params: {},
      ttsResponse: 'Проверяю заказы на сегодня',
      suggestions: [
        {
          intent: 'QUERY_TODAY_ORDERS',
          confidence: 92,
          label: 'Заказы на сегодня',
          icon: 'calendar',
          params: {},
        },
      ],
    };
  }

  if (/(?:торт готов|заказ готов|отметь.*готов|готов к выдаче)/.test(normalized)) {
    return {
      rawTranscript: trimmed,
      normalizedTranscript: normalized,
      primaryIntent: 'MARK_ORDER_READY',
      confidence: 88,
      shouldAutoExecute: true,
      params: {},
      ttsResponse: 'Перевожу ближайший заказ в статус готов к выдаче',
      suggestions: [
        {
          intent: 'MARK_ORDER_READY',
          confidence: 88,
          label: 'Отметить заказ готовым',
          icon: 'scale',
          params: {},
        },
      ],
    };
  }

  // 10. Чёткие короткие навигационные команды по 7 экранам (без жаргона)
  const navRules: {
    regex: RegExp;
    intent: VoiceIntentType;
    label: string;
    icon: VoiceActionIcon;
    tts: string;
  }[] = [
    {
      regex:
        /^(?:открой\s+|перейди\s+в\s+|покажи\s+)?(?:кладов[а-я]*|ингредиент[а-я]*|склад\s*сырья)$/i,
      intent: 'NAVIGATE_PANTRY',
      label: 'Открыть Кладовую',
      icon: 'shopping-bag',
      tts: 'Открываю кладовую сырья',
    },
    {
      regex: /^(?:открой\s+|посчитай\s+торт|новый\s+расч[её]т|калькулятор(?:\s+десерта)?)$/i,
      intent: 'NAVIGATE_CALCULATOR',
      label: 'Открыть Калькулятор',
      icon: 'calculator',
      tts: 'Открываю калькулятор десерта',
    },
    {
      regex:
        /^(?:пересчитай\s+форм[а-я]*|пересч[её]т\s+форм[а-я]*|другой\s+диаметр|другая\s+форма|размер\s+формы|пересчитай\s+рецепт|увеличь\s+торт|уменьши\s+торт)$/i,
      intent: 'NAVIGATE_PAN_RESCALE',
      label: 'Пересчитать форму и яйца',
      icon: 'ruler',
      tts: 'Открываю пересчёт формы',
    },
    {
      regex: /^(?:открой\s+|покажи\s+)?(?:заказы|список\s+заказов|журнал(?:\s+заказов)?)$/i,
      intent: 'NAVIGATE_ORDERS',
      label: 'Открыть Заказы',
      icon: 'scale',
      tts: 'Открываю журнал заказов',
    },
    {
      regex: /^(?:открой\s+|покажи\s+)?(?:календарь|дедлайны|график\s+выдачи)$/i,
      intent: 'NAVIGATE_CALENDAR',
      label: 'Открыть Календарь',
      icon: 'calendar',
      tts: 'Открываю календарь дедлайнов',
    },
    {
      regex: /^(?:открой\s+|покажи\s+)?(?:настройки|реквизиты\s+сбп)$/i,
      intent: 'NAVIGATE_SETTINGS',
      label: 'Открыть Настройки',
      icon: 'settings',
      tts: 'Открываю настройки пекарни',
    },
    {
      regex: /^(?:на\s+)?(?:главную|главная|домой|сводка)$/i,
      intent: 'NAVIGATE_HOME',
      label: 'На Главную',
      icon: 'home',
      tts: 'Возвращаюсь на главную',
    },
  ];

  for (const rule of navRules) {
    if (rule.regex.test(normalized.trim())) {
      return {
        rawTranscript: trimmed,
        normalizedTranscript: normalized,
        primaryIntent: rule.intent,
        confidence: 95,
        shouldAutoExecute: true,
        params: {},
        ttsResponse: rule.tts,
        suggestions: [
          {
            intent: rule.intent,
            confidence: 95,
            label: rule.label,
            icon: rule.icon,
            params: {},
          },
        ],
      };
    }
  }

  // 11. Смысловой фоллбэк: живая речь без точных ключевых слов -> предлагаем Топ-2/Топ-3 кнопки
  const candidates = scoreSemanticFallback(trimmed, normalized, context);
  if (candidates.length > 0 && candidates[0].confidence >= 35) {
    const top = candidates[0];
    const ttsMessage =
      top.intent === 'DICTATE_ORDER_NOTE'
        ? `Нашла заказ для клиента ${top.params.clientName}. Добавить эту фразу в заметку?`
        : `Похоже, вам нужно: ${top.label.toLowerCase()}. Нажмите подходящую кнопку.`;

    return {
      rawTranscript: trimmed,
      normalizedTranscript: normalized,
      primaryIntent: top.intent,
      confidence: top.confidence,
      shouldAutoExecute: false,
      params: top.params,
      ttsResponse: ttsMessage,
      suggestions: candidates,
    };
  }

  // 12. Если совсем отвлечённая фраза — не зависаем, предлагаем популярные кнопки
  return {
    rawTranscript: trimmed,
    normalizedTranscript: normalized,
    primaryIntent: 'UNKNOWN_SUGGEST',
    confidence: 15,
    shouldAutoExecute: false,
    params: {},
    ttsResponse:
      'Я умею пересчитывать форму, называть цены из кладовой, звонить клиентам и записывать заметки. Выберите действие или скажите по-другому.',
    suggestions: getDefaultQuickSuggestions(),
  };
}

function getDefaultQuickSuggestions(): VoiceSuggestionCandidate[] {
  return [
    {
      intent: 'NAVIGATE_PAN_RESCALE',
      confidence: 30,
      label: 'Пересчитать форму и яйца',
      icon: 'ruler',
      params: {},
    },
    {
      intent: 'NAVIGATE_CALCULATOR',
      confidence: 25,
      label: 'Посчитать себестоимость торта',
      icon: 'calculator',
      params: {},
    },
    {
      intent: 'NAVIGATE_PANTRY',
      confidence: 20,
      label: 'Открыть Кладовую сырья',
      icon: 'shopping-bag',
      params: {},
    },
  ];
}

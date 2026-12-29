import { roundCurrency } from '@/core/services/pricing-math';
import {
  featureToSuggestion,
  getFeatureById,
  searchFeaturesVector,
} from '@/core/services/voice-scenarios-catalog';
import type {
  ParsedVoiceCommand,
  VoiceActionIcon,
  VoiceIntentType,
  VoiceParserContext,
  VoiceSuggestionCandidate,
} from '@/core/services/voice-types';
import {
  cleanSpeechNoise,
  levenshteinDistance,
  stemRussianWord,
} from '@/core/services/voice-vector-engine';

export type {
  ParsedVoiceCommand,
  VoiceActionIcon,
  VoiceIntentType,
  VoiceParserContext,
  VoiceSuggestionCandidate,
};
export { levenshteinDistance, stemRussianWord };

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
// 2. Вспомогательные экстракторы параметров (стеммер и Левенштейн импортируются из voice-vector-engine)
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

function extractCompoundWeightGrams(text: string): number | null {
  const kgPlusG = text.match(
    /(?:^|\s)(\d+(?:\.\d+)?)\s*(?:кг|кило(?:грамм[а-яё]*)?)\s*(?:и\s*)?(\d+(?:\.\d+)?)\s*(?:гр?(?:ам[а-яё]*)?)(?=$|[\s.,!?])/i,
  );
  if (kgPlusG) {
    return Math.round(Number.parseFloat(kgPlusG[1]) * 1000 + Number.parseFloat(kgPlusG[2]));
  }

  const kgPlusBareG = text.match(
    /(?:^|\s)(\d+(?:\.\d+)?)\s*(?:кг|кило(?:грамм[а-яё]*)?)\s+(\d{1,3})(?=$|[\s.,!?])(?!\s*(?:%|процент|руб|₽|раз))/i,
  );
  if (kgPlusBareG) {
    return Math.round(Number.parseFloat(kgPlusBareG[1]) * 1000 + Number.parseFloat(kgPlusBareG[2]));
  }

  const kgOnly = text.match(
    /(?:^|\s)(\d+(?:\.\d+)?)\s*(?:кг|кило(?:грамм[а-яё]*)?)(?=$|[\s.,!?])/i,
  );
  if (kgOnly) {
    return Math.round(Number.parseFloat(kgOnly[1]) * 1000);
  }

  const gOnly = text.match(/(?:^|\s)(\d+(?:\.\d+)?)\s*(?:гр?(?:ам[а-яё]*)?)(?=$|[\s.,!?])/i);
  if (gOnly) {
    return Math.round(Number.parseFloat(gOnly[1]));
  }

  return null;
}

function resolveCulinaryLossPrepositional(normalizedText: string): string {
  if (/(?:обрезк|срезк)/.test(normalizedText)) return 'обрезке';
  if (/уварк/.test(normalizedText)) return 'уварке';
  if (/усушк/.test(normalizedText)) return 'усушке';
  if (/(?:влаг|испарен)/.test(normalizedText)) return 'испарении влаги';
  if (/(?:упек|упёк)/.test(normalizedText)) return 'упёке';
  return 'потере';
}

function tryParseOralMath(normalizedText: string): ParsedVoiceCommand | null {
  const nums = extractAllNumbers(normalizedText);
  if (nums.length < 2) return null;

  const isMultiply =
    /(?:умнож|увелич.*в|(?:^|\s)на(?=\s))/.test(normalizedText) &&
    !/(?:противн|квадрат|прямоугольн|форм|раздел|подел|дели)/.test(normalizedText) &&
    /(?:сколько|будет|умнож|получится|равн|(?:^|\s)раз(?=$|\s)|коэффициент)/.test(normalizedText);

  if (isMultiply) {
    const mulSplit = normalizedText.split(/(?:умнож[а-яё]*|увелич[а-яё]*\s+в|\s+на(?=\s))/i);
    const leftText = mulSplit[0] ?? '';
    const rightText = mulSplit.slice(1).join(' ');
    const leftGrams = extractCompoundWeightGrams(leftText);
    const rightNums = extractAllNumbers(rightText);

    const hasWeightOperand = leftGrams !== null && rightNums.length >= 1;
    const a = hasWeightOperand ? leftGrams : nums[0];
    const b = hasWeightOperand ? rightNums[0] : nums[1];
    const res = roundCurrency(a * b);
    const unit =
      hasWeightOperand || /(?:грам|(?:^|\s)г(?=$|[\s.,!?]))/.test(normalizedText)
        ? ' грамм'
        : /кг|кило/.test(normalizedText)
          ? ' килограмма'
          : '';
    const ttsResponse = `${a} умножить на ${b}, будет ${res}${unit}`;
    return {
      rawTranscript: normalizedText,
      normalizedTranscript: normalizedText,
      primaryIntent: 'ORAL_KITCHEN_MATH',
      confidence: 95,
      shouldAutoExecute: true,
      params: { operation: 'multiply', a, b, result: res, voiceTtsReply: ttsResponse },
      ttsResponse,
      suggestions: [
        {
          intent: 'ORAL_KITCHEN_MATH',
          confidence: 95,
          label: `Результат: ${res}${unit}`,
          icon: 'calculator',
          params: { result: res, voiceTtsReply: ttsResponse },
        },
      ],
    };
  }

  const isDivide = /(?:раздели|подели|делить)/.test(normalizedText);
  if (isDivide) {
    const divSplit = normalizedText.split(/(?:раздел[а-яё]*|подел[а-яё]*|делит[а-яё]*)/i);
    const leftText = divSplit[0] ?? '';
    const rightText = divSplit.slice(1).join(' ');
    const leftGrams = extractCompoundWeightGrams(leftText);
    const rightNums = extractAllNumbers(rightText);

    const hasWeightOperand = leftGrams !== null && rightNums.length >= 1;
    const a = hasWeightOperand ? leftGrams : nums[0];
    const b = hasWeightOperand ? rightNums[0] : nums[1];

    if (b !== 0) {
      const res = Number((a / b).toFixed(2));
      const unit = hasWeightOperand ? ' грамм' : '';
      const ttsResponse = `${a} разделить на ${b}, будет ${res}${unit}`;
      return {
        rawTranscript: normalizedText,
        normalizedTranscript: normalizedText,
        primaryIntent: 'ORAL_KITCHEN_MATH',
        confidence: 95,
        shouldAutoExecute: true,
        params: { operation: 'divide', a, b, result: res, voiceTtsReply: ttsResponse },
        ttsResponse,
        suggestions: [
          {
            intent: 'ORAL_KITCHEN_MATH',
            confidence: 95,
            label: `Результат: ${res}${unit}`,
            icon: 'calculator',
            params: { result: res, voiceTtsReply: ttsResponse },
          },
        ],
      };
    }
  }

  const hasLossKeyword = /(?:упек|упёк|обрезк|срезк|уварк|усушк|влаг|испарен|потер)/.test(
    normalizedText,
  );
  const pctMatch = normalizedText.match(/(\d+(?:\.\d+)?)\s*(?:%|процент[а-я]*)/i);
  const hasWeightOrPrepCue =
    /(?:от|с|из|на|для)\s+\d/.test(normalizedText) ||
    /(?:грам|(?:^|\s)г(?=$|[\s.,!?])|кг|кило)/.test(normalizedText);

  if (hasLossKeyword && pctMatch && hasWeightOrPrepCue) {
    const rawPct = Number.parseFloat(pctMatch[1]);
    const pct = Math.min(99, Math.max(0, rawPct));
    const textWithoutPct = normalizedText.replace(pctMatch[0], ' ');
    const compoundWeightGrams = extractCompoundWeightGrams(textWithoutPct);
    const remainingNums = extractAllNumbers(textWithoutPct);
    const weight = compoundWeightGrams ?? remainingNums[0] ?? 0;

    if (weight > 0) {
      const netWeight = Math.round(weight * (1 - pct / 100));
      const lostGrams = Math.max(0, Math.round(weight - netWeight));
      const lossLabel = resolveCulinaryLossPrepositional(normalizedText);
      const ttsResponse = `При ${lossLabel} ${pct} процентов от ${weight} грамм потеря составит ${lostGrams} грамм, останется ${netWeight} грамм чистого веса`;
      return {
        rawTranscript: normalizedText,
        normalizedTranscript: normalizedText,
        primaryIntent: 'ORAL_KITCHEN_MATH',
        confidence: 95,
        shouldAutoExecute: true,
        params: {
          operation: 'loss',
          pct,
          weight,
          lossGrams: lostGrams,
          result: netWeight,
          voiceTtsReply: ttsResponse,
        },
        ttsResponse,
        suggestions: [
          {
            intent: 'ORAL_KITCHEN_MATH',
            confidence: 95,
            label: `Чистый выход: ${netWeight} г (потеря ${lostGrams} г)`,
            icon: 'scale',
            params: { result: netWeight, lossGrams: lostGrams, voiceTtsReply: ttsResponse },
          },
        ],
      };
    }
  }

  return null;
}

// =============================================================================
// 4. Векторный смысловой фоллбэк на единой матрице фич (DRY)
// =============================================================================

function scoreSemanticFallback(
  rawText: string,
  normalizedText: string,
  context: VoiceParserContext,
): VoiceSuggestionCandidate[] {
  const scored: VoiceSuggestionCandidate[] = [];

  // 1. Имя клиента из базы + заметка или связь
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

  // 2. Косинусный векторный поиск по единому каталогу VOICE_FEATURE_CATALOG
  const vectorHits = searchFeaturesVector(normalizedText, { limit: 6 });
  for (const hit of vectorHits) {
    const confidence = Math.min(78, Math.round(hit.score * 175));
    if (confidence >= 35) {
      scored.push(featureToSuggestion(hit.feature, confidence));
    }
  }

  // Гарантируем доступность Калькулятора в подсказках при разговорах о весе/размере/расчёте торта
  if (/(?:торт|вес|побольш|гост|размер|форм)/.test(normalizedText)) {
    const calcFeature = getFeatureById('edit_weight_buffer');
    if (calcFeature && !scored.some((s) => s.intent === 'NAVIGATE_CALCULATOR')) {
      scored.push(featureToSuggestion(calcFeature, 45));
    }
  }

  scored.sort((a, b) => b.confidence - a.confidence);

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
  const speechClean = cleanSpeechNoise(trimmed);
  const normalized = normalizeRussianNumbers(speechClean || trimmed);
  const nums = extractAllNumbers(normalized);

  if (!trimmed) {
    return {
      rawTranscript,
      normalizedTranscript: '',
      primaryIntent: 'UNKNOWN_SUGGEST',
      confidence: 0,
      shouldAutoExecute: false,
      params: {},
      ttsResponse: 'Я не понял фразу, можете повторить?',
      suggestions: getDefaultQuickSuggestions(),
    };
  }

  // 0. Быстрые команды переключения голоса (VF-13), подсветки кухни (VF-12) и сметы (VF-09)
  if (
    /(?:включи|поставь|выбери|переключи).*(?:мужск|женск).*голос|(?:мужской|женский)\s+голос/.test(
      normalized,
    )
  ) {
    const gender = /мужск/.test(normalized) ? 'male' : 'female';
    const genderLabel = gender === 'male' ? 'мужской голос Дмитрия' : 'женский голос Алёны';
    return {
      rawTranscript: trimmed,
      normalizedTranscript: normalized,
      primaryIntent: 'SET_VOICE_GENDER',
      confidence: 95,
      shouldAutoExecute: true,
      params: { gender },
      ttsResponse: `Включаю ${genderLabel}`,
      suggestions: [
        {
          intent: 'SET_VOICE_GENDER',
          confidence: 95,
          label: `Включить ${genderLabel}`,
          icon: 'settings',
          params: { gender },
        },
      ],
    };
  }

  if (/(?:не гас|подсветк|режим кухни)/.test(normalized)) {
    const enable = !/(?:выключ|отключ|убер)/.test(normalized);
    return {
      rawTranscript: trimmed,
      normalizedTranscript: normalized,
      primaryIntent: 'TOGGLE_KITCHEN_GUARD',
      confidence: 92,
      shouldAutoExecute: true,
      params: { enable },
      ttsResponse: enable ? 'Включаю подсветку экрана на кухне' : 'Отключаю режим подсветки экрана',
      suggestions: [
        {
          intent: 'TOGGLE_KITCHEN_GUARD',
          confidence: 92,
          label: enable ? 'Не гасить экран' : 'Выключить подсветку кухни',
          icon: 'settings',
          params: { enable },
        },
      ],
    };
  }

  if (/(?:открой|покажи|отправь).*смет/.test(normalized)) {
    const client = extractClientNameAfterCue(trimmed, normalized, context.knownClientNames ?? []);
    return {
      rawTranscript: trimmed,
      normalizedTranscript: normalized,
      primaryIntent: 'OPEN_ORDER_QUOTE',
      confidence: 92,
      shouldAutoExecute: true,
      params: client ? { clientName: client } : {},
      ttsResponse: client ? `Открываю смету для ${client}` : 'Открываю смету заказа',
      suggestions: [
        {
          intent: 'OPEN_ORDER_QUOTE',
          confidence: 92,
          label: client ? `Смета заказа: ${client}` : 'Открыть смету заказа',
          icon: 'message',
          params: client ? { clientName: client } : {},
        },
      ],
    };
  }

  if (
    /^(?:сделай\s+)?(?:создай|добавь|нов(?:ый|ая|ое|ую)|оформи)\s+(?:заказ|торт|десерт|заготовк|сырь|ингредиент)/.test(
      normalized,
    )
  ) {
    if (/заказ/.test(normalized)) {
      return {
        rawTranscript: trimmed,
        normalizedTranscript: normalized,
        primaryIntent: 'CREATE_ORDER',
        confidence: 94,
        shouldAutoExecute: true,
        params: { openCreate: true },
        ttsResponse: 'Открываю создание нового заказа',
        suggestions: [
          {
            intent: 'CREATE_ORDER',
            confidence: 94,
            label: 'Создать новый заказ',
            icon: 'scale',
            params: { openCreate: true },
          },
        ],
      };
    }
    if (/заготовк|полуфабрикат/.test(normalized)) {
      return {
        rawTranscript: trimmed,
        normalizedTranscript: normalized,
        primaryIntent: 'CREATE_SUBRECIPE',
        confidence: 94,
        shouldAutoExecute: true,
        params: { segment: 'subrecipes', openCreateSubRecipe: true },
        ttsResponse: 'Открываю создание новой заготовки',
        suggestions: [
          {
            intent: 'CREATE_SUBRECIPE',
            confidence: 94,
            label: 'Создать заготовку / полуфабрикат',
            icon: 'note',
            params: { segment: 'subrecipes', openCreateSubRecipe: true },
          },
        ],
      };
    }
    if (/сырь|ингредиент/.test(normalized)) {
      return {
        rawTranscript: trimmed,
        normalizedTranscript: normalized,
        primaryIntent: 'CREATE_PANTRY_ITEM',
        confidence: 94,
        shouldAutoExecute: true,
        params: { openCreate: true },
        ttsResponse: 'Открываю добавление нового сырья в кладовую',
        suggestions: [
          {
            intent: 'CREATE_PANTRY_ITEM',
            confidence: 94,
            label: 'Добавить сырьё в Кладовую',
            icon: 'shopping-bag',
            params: { openCreate: true },
          },
        ],
      };
    }
    return {
      rawTranscript: trimmed,
      normalizedTranscript: normalized,
      primaryIntent: 'CREATE_DESSERT',
      confidence: 94,
      shouldAutoExecute: true,
      params: { mode: 'new' },
      ttsResponse: 'Открываю расчёт нового торта',
      suggestions: [
        {
          intent: 'CREATE_DESSERT',
          confidence: 94,
          label: 'Создать новый десерт',
          icon: 'calculator',
          params: { mode: 'new' },
        },
      ],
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
    const compoundGrams = extractCompoundWeightGrams(normalized);
    const rawVal = nums[0];
    const isKgFallback =
      /кг|кило/.test(normalized) ||
      (rawVal < 20 && !/(?:грам|(?:^|\s)г(?=$|[\s.,!?]))/.test(normalized));
    const grams = compoundGrams ?? (isKgFallback ? Math.round(rawVal * 1000) : Math.round(rawVal));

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
    !/(?:противен|квадрат|прямоугольн|%|процент|кг|кило|грам)/.test(normalized)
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
  if (
    /(?:упек|упёк|срезк|обрезк)/.test(normalized) &&
    nums.length >= 1 &&
    !/(?:сколько|какой|от\s+\d|грамм|(?:^|\s)г(?=$|[\s.,!?])|кг|кило|уварк|усушк|влаг|испарен)/.test(
      normalized,
    )
  ) {
    const bakeMatch = normalized.match(/(?:упек|упёк)\s+(\d+)/);
    const trimMatch = normalized.match(/(?:срезк|обрезк)[а-яё]*\s+(\d+)/);
    const rawBake = bakeMatch ? Number(bakeMatch[1]) : nums[0];
    const rawTrim = trimMatch ? Number(trimMatch[1]) : (nums[1] ?? 12);
    const bake = Math.min(30, Math.max(0, Math.round(rawBake)));
    const trim = Math.min(30, Math.max(0, Math.round(rawTrim)));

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
  return ['scale_weight_pan', 'dessert_create', 'pantry_edit_price_cascade']
    .map((id, idx) => {
      const f = getFeatureById(id);
      return f ? featureToSuggestion(f, 30 - idx * 5) : null;
    })
    .filter((item): item is VoiceSuggestionCandidate => item !== null);
}

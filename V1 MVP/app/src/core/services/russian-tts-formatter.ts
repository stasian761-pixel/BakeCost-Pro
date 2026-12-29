import type { VoiceGender } from '@/core/services/voice-settings-storage';
import * as Speech from 'expo-speech';

export interface SelectedVoiceResolution {
  voice: Speech.Voice | undefined;
  hasDedicatedGenderVoice: boolean;
}

export interface VoiceSpeechTuning {
  pitch: number;
  rate: number;
}

const NEURAL_VOICE_HINTS = ['network', 'neural', 'wavenet', 'hd', 'premium'];
const FEMALE_VOICE_HINTS = [
  'dfc',
  'ruc',
  'female',
  'milena',
  'katya',
  'irina',
  'alena',
  'svetlana',
];
const MALE_VOICE_HINTS = [
  'ruf',
  'rud',
  'rue',
  'male',
  'yuri',
  'pavel',
  'dmitry',
  'maxim',
  'nicolai',
  'boris',
];

/**
 * Слова с частым искажением ударения в Android/iOS TTS без буквы «ё».
 * Используются явные кириллические границы вместо ASCII `\b`.
 */
const YO_STRESS_REPLACEMENTS: readonly [RegExp, string][] = [
  [/(?<![а-яё])упек([а-яё]*)/gi, 'упёк$1'],
  [/(?<![а-яё])пересчет([а-яё]*)/gi, 'пересчёт$1'],
  [/(?<![а-яё])расчет([а-яё]*)/gi, 'расчёт$1'],
  [/(?<![а-яё])счет([а-яё]*)/gi, 'счёт$1'],
  [/(?<![а-яё])найдет([а-яё]*)/gi, 'найдёт$1'],
  [/(?<![а-яё])найдем([а-яё]*)/gi, 'найдём$1'],
  [/(?<![а-яё])пойдет([а-яё]*)/gi, 'пойдёт$1'],
  [/(?<![а-яё])пойдем([а-яё]*)/gi, 'пойдём$1'],
  [/(?<![а-яё])перейдем([а-яё]*)/gi, 'перейдём$1'],
  [/(?<![а-яё])перейдет([а-яё]*)/gi, 'перейдёт$1'],
  [/(?<![а-яё])внесем([а-яё]*)/gi, 'внесём$1'],
  [/(?<![а-яё])внесет([а-яё]*)/gi, 'внесёт$1'],
  [/(?<![а-яё])начнем([а-яё]*)/gi, 'начнём$1'],
  [/(?<![а-яё])начнет([а-яё]*)/gi, 'начнёт$1'],
  [/(?<![а-яё])подберем([а-яё]*)/gi, 'подберём$1'],
  [/(?<![а-яё])подберет([а-яё]*)/gi, 'подберёт$1'],
  [/(?<![а-яё])создаем([а-яё]*)/gi, 'создаём$1'],
  [/(?<![а-яё])создает([а-яё]*)/gi, 'создаёт$1'],
  [/(?<![а-яё])вернем([а-яё]*)/gi, 'вернём$1'],
  [/(?<![а-яё])переведет([а-яё]*)/gi, 'переведёт$1'],
  [/(?<![а-яё])переведен([а-яё]*)/gi, 'переведён$1'],
  [/(?<![а-яё])включен(?=$|[^а-яё])/gi, 'включён'],
  [/(?<![а-яё])объем([а-яё]*)/gi, 'объём$1'],
  [/(?<![а-яё])прием([а-яё]*)/gi, 'приём$1'],
  [/(?<![а-яё])тепл([а-яё]+)/gi, 'тёпл$1'],
  [/(?<![а-яё])мед(?=$|[^а-яё]|а(?![а-яё])|ом(?![а-яё])|у(?![а-яё])|е(?![а-яё]))/gi, 'мёд'],
  [/(?<![а-яё])сгущен([а-яё]+)/gi, 'сгущён$1'],
  [/(?<![а-яё])слоен([а-яё]+)/gi, 'слоён$1'],
  [/(?<![а-яё])зелен([а-яё]+)/gi, 'зелён$1'],
  [/(?<![а-яё])желт([а-яё]+)/gi, 'жёлт$1'],
];

function declineRussian(num: number, one: string, few: string, many: string): string {
  const abs = Math.abs(Math.trunc(num));
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  if (mod100 >= 11 && mod100 <= 19) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

/**
 * Выбирает наиболее естественный, человекоподобный русский голос ОС нужного пола
 * и сообщает, нашёлся ли отдельный профиль выбранного пола в системе.
 */
export function selectBestRussianVoiceWithMeta(
  voices: readonly Speech.Voice[],
  gender: VoiceGender = 'female',
): SelectedVoiceResolution {
  const ruVoices = voices.filter((v) => v.language?.toLowerCase().startsWith('ru'));
  if (ruVoices.length === 0) {
    return { voice: undefined, hasDedicatedGenderVoice: false };
  }

  let bestVoice = ruVoices[0];
  let bestScore = Number.NEGATIVE_INFINITY;
  let bestMatchedTargetGender = false;

  for (const voice of ruVoices) {
    const idLower = `${voice.identifier ?? ''} ${voice.name ?? ''}`.toLowerCase();
    const isFemale = FEMALE_VOICE_HINTS.some((hint) => idLower.includes(hint));
    const isMale = MALE_VOICE_HINTS.some((hint) => idLower.includes(hint));

    const isEnhanced =
      voice.quality === Speech.VoiceQuality.Enhanced || idLower.includes('enhanced');
    const isNeural = NEURAL_VOICE_HINTS.some((hint) => idLower.includes(hint));
    const isLegacyLocal = idLower.includes('local') && !isEnhanced && !isNeural;

    let score = 0;

    if (isEnhanced) {
      score += 350;
    }
    if (isNeural) {
      score += 260;
    }
    if (isLegacyLocal) {
      score -= 140;
    }
    if (voice.language.toLowerCase() === 'ru-ru') {
      score += 10;
    }

    const matchesTargetGender = gender === 'male' ? isMale : isFemale;
    if (gender === 'male') {
      if (isMale) score += 260;
      if (isFemale) score -= 500;
    } else {
      if (isFemale) score += 260;
      if (['ruc', 'alena', 'milena', 'irina', 'svetlana'].some((h) => idLower.includes(h))) {
        score += 60;
      }
      if (isMale) score -= 500;
    }

    if (score > bestScore) {
      bestScore = score;
      bestVoice = voice;
      bestMatchedTargetGender = matchesTargetGender;
    }
  }

  return {
    voice: bestVoice,
    hasDedicatedGenderVoice: bestMatchedTargetGender,
  };
}

/**
 * Возвращает сбалансированные настройки высоты и темпа речи, чтобы избежать
 * «металлического» искажения на стандартных Android TTS-движках.
 */
export function resolveNaturalVoiceTuning(
  gender: VoiceGender,
  hasDedicatedGenderVoice: boolean,
): VoiceSpeechTuning {
  if (gender === 'male') {
    return {
      pitch: hasDedicatedGenderVoice ? 0.91 : 0.85,
      rate: 0.92,
    };
  }
  return {
    pitch: hasDedicatedGenderVoice ? 0.97 : 0.96,
    rate: 0.92,
  };
}

/**
 * Обратно-совместимая обёртка выбора лучшего русского голоса ОС.
 */
export function selectBestRussianVoice(
  voices: readonly Speech.Voice[],
  gender: VoiceGender = 'female',
): Speech.Voice | undefined {
  return selectBestRussianVoiceWithMeta(voices, gender).voice;
}

/**
 * Подготавливает фразу к живому, грамотному и интонационно естественному озвучиванию:
 * - переводит стрелки, эмодзи и технические знаки в плавные интонационные паузы
 * - переводит ₽, г, кг, см, %, × в грамотные русские словоформы
 * - ставит «ё» для точных ударений
 */
export function prepareNaturalRussianSpeech(rawText: string): string {
  let text = rawText.trim();
  if (!text) return '';

  // Стрелки, многоточия и разделители обрабатываем ДО очистки декоративных символов
  text = text.replace(/\s*[➔→]\s*/g, ', на ');
  text = text.replace(/\s*[·•]\s*/g, ', ');
  text = text.replace(/\.\.\./g, ', ');
  text = text.replace(/:\s+/g, ' — ');

  // Убираем эмодзи, которые TTS озвучивает странными словами
  text = text.replace(/(?:[\u{1F300}-\u{1FAFF}]|[\u{2600}-\u{27BF}]|\uFE0F)/gu, '');

  // Множители вроде ×1.89 или x2.5
  text = text.replace(/[×xх]\s*(\d+)[.,](\d+)/gi, (_m, intPart: string, fracPart: string) => {
    const fracClean = fracPart.replace(/0+$/, '');
    if (!fracClean) {
      return `в ${intPart} раза`;
    }
    const unitWord = fracClean.length === 1 ? 'десятых' : 'сотых';
    return `в ${intPart} целую и ${Number(fracClean)} ${unitWord} раза`;
  });

  // Весовой допуск ±150 г
  text = text.replace(/±\s*(\d+)\s*(?:г|гр)?(?=$|[^а-яёa-z0-9])/gi, (_m, numStr: string) => {
    const n = Number(numStr);
    return `плюс-минус ${n} ${declineRussian(n, 'грамм', 'грамма', 'граммов')}`;
  });

  // Валюта ₽ и руб.
  text = text.replace(/(\d+(?:[.,]\d+)?)\s*(?:₽|руб\.?)/gi, (_m, numStr: string) => {
    const n = Number(numStr.replace(',', '.'));
    return `${numStr.replace('.', ',')} ${declineRussian(n, 'рубль', 'рубля', 'рублей')}`;
  });

  // Сантиметры, килограммы, граммы, проценты (без ASCII \b!)
  text = text.replace(/(\d+(?:[.,]\d+)?)\s*см(?=$|[^а-яёa-z0-9])/gi, (_m, numStr: string) => {
    const n = Number(numStr.replace(',', '.'));
    return `${numStr.replace('.', ',')} ${declineRussian(n, 'сантиметр', 'сантиметра', 'сантиметров')}`;
  });

  text = text.replace(/(\d+(?:[.,]\d+)?)\s*кг(?=$|[^а-яёa-z0-9])/gi, (_m, numStr: string) => {
    const n = Number(numStr.replace(',', '.'));
    return `${numStr.replace('.', ',')} ${declineRussian(n, 'килограмм', 'килограмма', 'килограммов')}`;
  });

  text = text.replace(/(\d+(?:[.,]\d+)?)\s*(?:г|гр)(?=$|[^а-яёa-z0-9])/gi, (_m, numStr: string) => {
    const n = Number(numStr.replace(',', '.'));
    return `${numStr.replace('.', ',')} ${declineRussian(n, 'грамм', 'грамма', 'граммов')}`;
  });

  text = text.replace(/(\d+(?:[.,]\d+)?)\s*%/g, (_m, numStr: string) => {
    const n = Number(numStr.replace(',', '.'));
    return `${numStr.replace('.', ',')} ${declineRussian(n, 'процент', 'процента', 'процентов')}`;
  });

  // Десятичные числа вроде 1.5 -> «1 и 5»
  text = text.replace(/(\d+)\.(\d+)/g, '$1 и $2');

  // Ударения через «ё» (с сохранением регистра первой буквы)
  for (const [pattern, replacement] of YO_STRESS_REPLACEMENTS) {
    text = text.replace(pattern, (match, tail?: string) => {
      const resolved = replacement.replace('$1', tail ?? '');
      return match[0] === match[0]?.toUpperCase()
        ? resolved.charAt(0).toUpperCase() + resolved.slice(1)
        : resolved;
    });
  }

  return text.replace(/\s{2,}/g, ' ').trim();
}

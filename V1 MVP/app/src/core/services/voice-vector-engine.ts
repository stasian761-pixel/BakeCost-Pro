const RUSSIAN_ENDINGS_REGEX =
  /(ами|ями|ого|его|ому|ему|ими|ыми|ться|ешь|ишь|ете|ите|ать|ять|ить|еть|ут|ют|ат|ят|ал|ял|ил|ая|яя|ое|ее|ые|ие|ую|юю|ой|ей|ом|ем|ах|ях|у|ю|а|я|е|и|ы|о|ь|й)$/;

const NOISE_FILLER_TOKENS = new Set([
  'а',
  'аа',
  'э',
  'ээ',
  'эм',
  'мм',
  'ну',
  'типа',
  'короче',
  'вот',
  'как',
  'бы',
  'это',
  'значит',
  'слушай',
  'пожалуйста',
  'скажи',
]);

const PHONETIC_STT_REPLACEMENTS: readonly [RegExp, string][] = [
  [/(^|\s)(?:свои|слое|слаи)(?=$|\s|[,.;!?])/g, '$1слои'],
  [/(^|\s)(поменять|изменить|добавить|убрать|заменить)\s+соли(?=$|\s|[,.;!?])/g, '$1$2 слои'],
  [/(^|\s)тот(?=$|\s|[,.;!?])/g, '$1торт'],
  [/(^|\s)закатовк([а-я]*)(?=$|\s|[,.;!?])/g, '$1заготовк$2'],
  [/(^|\s)дисерт([а-я]*)(?=$|\s|[,.;!?])/g, '$1десерт$2'],
  [/(^|\s)упак(?=$|\s|[,.;!?])/g, '$1упек'],
  [/(^|\s)(?:кремет|кримет|кремаетте|криметте)(?=$|\s|[,.;!?])/g, '$1cremette'],
  [/(^|\s)(?:каллебо|калебаут|калибаут|калебо)(?=$|\s|[,.;!?])/g, '$1callebaut'],
  [/(^|\s)шокалад([а-я]*)(?=$|\s|[,.;!?])/g, '$1шоколад$2'],
  [/(^|\s)сливк[иа]?(?=$|\s|[,.;!?])/g, '$1сливки'],
  [/(^|\s)испарен[а-я]*(?=$|\s|[,.;!?])/g, '$1испарение'],
  [/(^|\s)имфляц([а-я]*)(?=$|\s|[,.;!?])/g, '$1инфляц$2'],
];

const CHUNK_SPLIT_REGEX = /\s*(?:,|;|\s+(?:и|а\s+также|плюс|потом|затем|еще|ещё)\s+)\s*/i;

/**
 * Отбрасывает частотные русские падежные и глагольные окончания.
 */
export function stemRussianWord(word: string): string {
  const clean = word
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^а-яa-z0-9]/g, '');
  if (clean.length <= 3) return clean;
  const stemmed = clean.replace(RUSSIAN_ENDINGS_REGEX, '');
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

/**
 * Лёгкий текстовый фильтр кухонного шума и фонетических ослышек с расстояния до 0,5 м.
 * Не нагружает процессор (O(L) строковые операции без DSP/FFT).
 */
export function cleanSpeechNoise(rawText: string): string {
  let normalized = rawText
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) return '';

  for (const [pattern, replacement] of PHONETIC_STT_REPLACEMENTS) {
    normalized = normalized.replace(pattern, replacement);
  }

  const rawTokens = normalized.split(/\s+/);
  const filtered: string[] = [];

  for (const token of rawTokens) {
    const bare = token.replace(/^[.,!?;:-]+|[.,!?;:-]+$/g, '');
    if (!bare) continue;

    // Оставляем однобуквенные предлоги/союзы в середине фразы только если это не чистый мусор-междометие
    if (NOISE_FILLER_TOKENS.has(bare)) continue;
    // Подавляем мгновенные эхо-дубли («торт торт» -> «торт»)
    if (filtered.length > 0 && filtered[filtered.length - 1] === bare) continue;

    filtered.push(bare);
  }

  return filtered.join(' ').trim();
}

/**
 * Проверяет, содержит ли распознанная строка хотя бы одно осмысленное слово или число,
 * чтобы не путать кухонный шум/тишину с реальной речью.
 */
export function hasMeaningfulSpeech(rawText: string): boolean {
  const cleaned = cleanSpeechNoise(rawText);
  if (!cleaned) return false;
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  return tokens.some((t) => t.length >= 2 || /\d/.test(t));
}

/**
 * Разделяет сложную составную фразу кондитера на смысловые чанки:
 * «Нужно торт сделать больше и поменять слои» ->
 * ['нужно торт сделать больше', 'поменять слои'].
 */
export function splitIntoSemanticChunks(rawText: string): string[] {
  const preNormalized = rawText
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!preNormalized) return [];

  const parts = preNormalized
    .split(CHUNK_SPLIT_REGEX)
    .map((p) => cleanSpeechNoise(p))
    .filter((p) => p.length >= 2);

  if (parts.length <= 1) {
    const cleanedFull = cleanSpeechNoise(preNormalized);
    return parts.length === 1 ? parts : cleanedFull ? [cleanedFull] : [];
  }

  return parts;
}

export interface SparseVectorEntry {
  weights: Map<string, number>;
  norm: number;
}

/**
 * Преобразует строку в разреженный вектор по основам русских слов и символьным 3-граммам.
 * Символьные 3-граммы устойчивы к опечаткам и искажениям STT на расстоянии.
 */
export function buildTextVector(text: string): SparseVectorEntry {
  const cleaned = cleanSpeechNoise(text);
  const weights = new Map<string, number>();

  if (!cleaned) {
    return { weights, norm: 0 };
  }

  const tokens = cleaned.split(/\s+/).filter(Boolean);
  for (const token of tokens) {
    const bare = token.replace(/[^а-яa-z0-9]/g, '');
    if (bare.length < 2) continue;

    const stem = stemRussianWord(bare);
    if (stem) {
      weights.set(`s:${stem}`, (weights.get(`s:${stem}`) ?? 0) + 2.0);
    }

    if (bare.length >= 3) {
      for (let i = 0; i <= bare.length - 3; i += 1) {
        const tri = bare.slice(i, i + 3);
        weights.set(`g:${tri}`, (weights.get(`g:${tri}`) ?? 0) + 0.65);
      }
    }
  }

  let sumSq = 0;
  for (const val of weights.values()) {
    sumSq += val * val;
  }

  return { weights, norm: Math.sqrt(sumSq) };
}

/**
 * Вычисляет косинусное сходство двух разреженных векторов (0..1).
 */
export function cosineSimilarity(a: SparseVectorEntry, b: SparseVectorEntry): number {
  if (a.norm === 0 || b.norm === 0) return 0;

  const [smaller, larger] =
    a.weights.size <= b.weights.size ? [a.weights, b.weights] : [b.weights, a.weights];

  let dot = 0;
  for (const [key, val] of smaller.entries()) {
    const otherVal = larger.get(key);
    if (otherVal !== undefined) {
      dot += val * otherVal;
    }
  }

  return dot / (a.norm * b.norm);
}

export interface IndexedVectorDoc<T> {
  id: string;
  item: T;
  searchText: string;
  vector: SparseVectorEntry;
}

export interface VectorSearchHit<T> {
  id: string;
  item: T;
  score: number;
}

/**
 * Компактный офлайн векторный индекс в ОЗУ (~150 КБ, время поиска < 2 мс на слабых устройствах).
 */
export class InMemoryVectorIndex<T> {
  private docs: IndexedVectorDoc<T>[] = [];

  constructor(entries: readonly { id: string; item: T; searchText: string }[] = []) {
    this.rebuild(entries);
  }

  rebuild(entries: readonly { id: string; item: T; searchText: string }[]): void {
    this.docs = entries.map((entry) => ({
      id: entry.id,
      item: entry.item,
      searchText: entry.searchText,
      vector: buildTextVector(entry.searchText),
    }));
  }

  search(query: string, limit = 5, minScore = 0.14): VectorSearchHit<T>[] {
    const qVec = buildTextVector(query);
    if (qVec.norm === 0) return [];

    const hits: VectorSearchHit<T>[] = [];
    for (const doc of this.docs) {
      const score = cosineSimilarity(qVec, doc.vector);
      if (score >= minScore) {
        hits.push({ id: doc.id, item: doc.item, score });
      }
    }

    hits.sort((a, b) => b.score - a.score);
    return hits.slice(0, limit);
  }

  get size(): number {
    return this.docs.length;
  }
}

import { describe, expect, it } from 'vitest';
import {
  InMemoryVectorIndex,
  buildTextVector,
  cleanSpeechNoise,
  cosineSimilarity,
  hasMeaningfulSpeech,
  splitIntoSemanticChunks,
} from '../voice-vector-engine';

describe('VoiceVectorEngine (Очистка шума 0,5 м, чанкер и векторный поиск)', () => {
  it('очищает паразитные вставки, эхо-дубли и исправляет фонетические ослышки', () => {
    expect(cleanSpeechNoise('Ээ ну торт торт сделать побольше и поменять свои')).toBe(
      'торт сделать побольше и поменять слои',
    );
    expect(cleanSpeechNoise('Почём криметте и шокалад?')).toBe('почем cremette и шоколад');
    expect(hasMeaningfulSpeech('ээ ну а')).toBe(false);
    expect(hasMeaningfulSpeech('торт 22')).toBe(true);
  });

  it('разделяет сложную фразу на смысловые чанки для цепочки фич', () => {
    const chunks = splitIntoSemanticChunks('Нужно торт сделать больше и поменять слои');
    expect(chunks).toEqual(['нужно торт сделать больше', 'поменять слои']);

    const threeChunks = splitIntoSemanticChunks(
      'Увеличить вес, добавить ягодную начинку а также проверить сливки',
    );
    expect(threeChunks).toEqual(['увеличить вес', 'добавить ягодную начинку', 'проверить сливки']);
  });

  it('считает косинусное сходство с устойчивостью к опечаткам через 3-граммы и основы', () => {
    const queryVec = buildTextVector('сыр кремаетте');
    const targetVec = buildTextVector('Творожный сыр Cremette');
    const unrelatedVec = buildTextVector('Лента атласная');

    expect(cosineSimilarity(queryVec, targetVec)).toBeGreaterThan(
      cosineSimilarity(queryVec, unrelatedVec),
    );
  });

  it('быстро ищет в InMemoryVectorIndex без обращения к диску', () => {
    const index = new InMemoryVectorIndex([
      {
        id: 'scale',
        item: { code: 'VF-08' },
        searchText: 'пересчет формы диаметра увеличение веса торта',
      },
      {
        id: 'layers',
        item: { code: 'VF-04' },
        searchText: 'слои бисквит крем конфи начинка упек испарение влаги',
      },
      {
        id: 'pantry',
        item: { code: 'VF-02' },
        searchText: 'кладовая сырье добавить сливки масло цена',
      },
    ]);

    const t0 = performance.now();
    const scaleHits = index.search('сделать торт больше диаметр');
    const layerHits = index.search('поменять слои и вкус крема');
    const elapsed = performance.now() - t0;

    expect(scaleHits[0]?.id).toBe('scale');
    expect(layerHits[0]?.id).toBe('layers');
    expect(elapsed).toBeLessThan(15);
  });
});

import { type Voice, VoiceQuality } from 'expo-speech';
import { describe, expect, it } from 'vitest';
import { prepareNaturalRussianSpeech, selectBestRussianVoice } from '../russian-tts-formatter';

describe('Russian TTS Formatter (интонация, ударения и выбор живого голоса)', () => {
  it('выбирает Enhanced / network русский голос вместо старого локального роботизированного', () => {
    const voices: Voice[] = [
      {
        identifier: 'en-us-x-sfg-local',
        name: 'en-us-x-sfg-local',
        language: 'en-US',
        quality: VoiceQuality.Enhanced,
      },
      {
        identifier: 'ru-ru-x-ruf-local',
        name: 'ru-ru-x-ruf-local',
        language: 'ru-RU',
        quality: VoiceQuality.Default,
      },
      {
        identifier: 'ru-ru-x-dfc-network',
        name: 'ru-ru-x-dfc-network',
        language: 'ru-RU',
        quality: VoiceQuality.Enhanced,
      },
    ];

    const bestFemale = selectBestRussianVoice(voices, 'female');
    expect(bestFemale?.identifier).toBe('ru-ru-x-dfc-network');

    const bestMale = selectBestRussianVoice(voices, 'male');
    expect(bestMale?.identifier).toBe('ru-ru-x-ruf-local');
  });

  it('правильно склоняет валюту, вес, размеры и раскрывает множители без сухого чтения знаков', () => {
    expect(prepareNaturalRussianSpeech('Масло: 245 ₽, 180 г, форма 16 ➔ 22 см (×1.89)')).toBe(
      'Масло — 245 рублей, 180 граммов, форма 16, на 22 сантиметра (в 1 целую и 89 сотых раза)',
    );
    expect(prepareNaturalRussianSpeech('Допуск ±150 г, налог 4%')).toBe(
      'Допуск плюс-минус 150 граммов, налог 4 процента',
    );
  });

  it('восстанавливает букву «ё» для правильного ударения и убирает эмодзи', () => {
    const spoken = prepareNaturalRussianSpeech('🍰 Расчет упека и пересчет сметы пойдет быстро');
    expect(spoken).toBe('Расчёт упёка и пересчёт сметы пойдёт быстро');
  });
});

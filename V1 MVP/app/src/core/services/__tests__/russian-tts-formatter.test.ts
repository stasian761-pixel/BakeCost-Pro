import { type Voice, VoiceQuality } from 'expo-speech';
import { describe, expect, it } from 'vitest';
import {
  prepareNaturalRussianSpeech,
  resolveNaturalVoiceTuning,
  selectBestRussianVoice,
  selectBestRussianVoiceWithMeta,
} from '../russian-tts-formatter';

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

    expect(
      prepareNaturalRussianSpeech('Давай внесем объем... перейдем в создание и найдем сырье'),
    ).toBe('Давай внесём объём, перейдём в создание и найдём сырье');
  });

  it('предпочитает системный Enhanced-голос вместо старого -local даже без метки пола и смягчает pitch/rate', () => {
    const deviceVoices: Voice[] = [
      {
        identifier: 'ru-ru-x-dfc-local',
        name: 'ru-ru-x-dfc-local',
        language: 'ru-RU',
        quality: VoiceQuality.Default,
      },
      {
        identifier: 'ru-ru-x-rud-local',
        name: 'ru-ru-x-rud-local',
        language: 'ru-RU',
        quality: VoiceQuality.Default,
      },
      {
        identifier: 'ru-RU-language',
        name: 'ru-RU-language',
        language: 'ru-RU',
        quality: VoiceQuality.Enhanced,
      },
      {
        identifier: 'ru-ru-x-rud-network',
        name: 'ru-ru-x-rud-network',
        language: 'ru-RU',
        quality: VoiceQuality.Enhanced,
      },
    ];

    expect(selectBestRussianVoice(deviceVoices, 'female')?.identifier).toBe('ru-RU-language');
    expect(selectBestRussianVoice(deviceVoices, 'male')?.identifier).toBe('ru-ru-x-rud-network');

    const neutralMale = selectBestRussianVoiceWithMeta(
      deviceVoices.filter((v) => v.identifier !== 'ru-ru-x-rud-network'),
      'male',
    );
    expect(neutralMale.voice?.identifier).toBe('ru-RU-language');
    expect(neutralMale.hasDedicatedGenderVoice).toBe(false);

    expect(resolveNaturalVoiceTuning('male', false)).toEqual({ pitch: 0.85, rate: 0.92 });
    expect(resolveNaturalVoiceTuning('male', true)).toEqual({ pitch: 0.91, rate: 0.92 });
    expect(resolveNaturalVoiceTuning('female', true)).toEqual({ pitch: 0.97, rate: 0.92 });
  });
});

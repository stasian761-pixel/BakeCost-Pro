import { describe, expect, it } from 'vitest';
import { parseKitchenVoiceCommand } from '../voice-command-parser';
import { INITIAL_VOICE_DIALOG_STATE, stepVoiceDialog } from '../voice-dialog-machine';

describe('VoiceDialogMachine (Конечный автомат живого диалога VF-013)', () => {
  it('склоняет реплики по полу при 1-м сбое и автоматически перезапускает микрофон', () => {
    const femaleMiss1 = stepVoiceDialog({
      state: INITIAL_VOICE_DIALOG_STATE,
      rawTranscript: '',
      parsedCommand: null,
      gender: 'female',
    });
    expect(femaleMiss1.nextState.stage).toBe('retry_after_miss');
    expect(femaleMiss1.ttsMessage).toBe('Я не поняла фразу, можете повторить?');
    expect(femaleMiss1.shouldAutoListenAfterTts).toBe(true);

    const maleMiss1 = stepVoiceDialog({
      state: INITIAL_VOICE_DIALOG_STATE,
      rawTranscript: 'ээ а',
      parsedCommand: null,
      gender: 'male',
    });
    expect(maleMiss1.ttsMessage).toBe('Я не понял фразу, можете повторить?');
  });

  it('Вариант 1: 2-й сбой (тишина) -> «предложить варианты?» -> Десерты -> Редактирование -> параметр -> векторный выход', () => {
    const step1 = stepVoiceDialog({
      state: INITIAL_VOICE_DIALOG_STATE,
      rawTranscript: '',
      parsedCommand: null,
      gender: 'male',
    });

    const step2 = stepVoiceDialog({
      state: step1.nextState,
      rawTranscript: '',
      parsedCommand: null,
      gender: 'male',
    });
    expect(step2.nextState.stage).toBe('offer_variants');
    expect(step2.ttsMessage).toContain('Я не смог распознать фразу. Предложить вам варианты?');
    expect(step2.shouldAutoListenAfterTts).toBe(true);

    // Ответ «давай» -> выбор вкладки
    const step3 = stepVoiceDialog({
      state: step2.nextState,
      rawTranscript: 'давай',
      parsedCommand: null,
      gender: 'male',
    });
    expect(step3.nextState.stage).toBe('choose_section');
    expect(step3.ttsMessage).toContain('Заказы, Десерты или Кладовая');

    // Ответ «Десерты» -> «Создание или редактирование?»
    const step4 = stepVoiceDialog({
      state: step3.nextState,
      rawTranscript: 'Десерты',
      parsedCommand: null,
      gender: 'male',
    });
    expect(step4.nextState.stage).toBe('choose_crud');
    expect(step4.ttsMessage).toContain('создание или редактирование');

    // Ответ «Редактирование» -> «Какой именно параметр?»
    const step5 = stepVoiceDialog({
      state: step4.nextState,
      rawTranscript: 'редактирование',
      parsedCommand: null,
      gender: 'male',
    });
    expect(step5.nextState.stage).toBe('choose_param');
    expect(step5.ttsMessage).toContain('Какой именно параметр вы хотите отредактировать');

    // Ответ по параметру -> спрашивает подтверждение сохранения vs проверки
    const step6 = stepVoiceDialog({
      state: step5.nextState,
      rawTranscript: 'испарение влаги и упек',
      parsedCommand: null,
      gender: 'male',
    });
    expect(step6.nextState.stage).toBe('confirm_save_or_preview');
    expect(step6.ttsMessage).toContain(
      'Перезаполнить поля с сохранением в основной рецепт или просто заполнить поля для проверки?',
    );

    // Ответ «просто заполнить для проверки» -> preview без сохранения
    const step7 = stepVoiceDialog({
      state: step6.nextState,
      rawTranscript: 'для проверки без сохранения',
      parsedCommand: null,
      gender: 'male',
    });
    expect(step7.resolvedSaveMode).toBe('preview');
    expect(step7.executeCandidate?.intent).toBe('SET_LOSS_PRESET');
    expect(step7.executeCandidate?.params.voiceSaveMode).toBe('preview');
  });

  it('Вариант 2: слова неясны -> «Какой результат должен быть?» -> Сценарий 5 по чанкам', () => {
    const miss1 = stepVoiceDialog({
      state: INITIAL_VOICE_DIALOG_STATE,
      rawTranscript: 'хм что то',
      parsedCommand: parseKitchenVoiceCommand('хм что то'),
      gender: 'female',
    });

    const miss2 = stepVoiceDialog({
      state: miss1.nextState,
      rawTranscript: 'нужно кое что сделать',
      parsedCommand: parseKitchenVoiceCommand('нужно кое что сделать'),
      gender: 'female',
    });
    expect(miss2.nextState.stage).toBe('ask_goal');
    expect(miss2.ttsMessage).toBe('Какой результат должен быть?');

    const goalReply = stepVoiceDialog({
      state: miss2.nextState,
      rawTranscript: 'Нужно торт сделать больше и поменять слои',
      parsedCommand: null,
      gender: 'female',
      goalSnapshot: {
        pantryNames: ['Сливки 33%'],
        subRecipeNames: [],
      },
    });

    expect(goalReply.nextState.stage).toBe('confirm_save_or_preview');
    expect(goalReply.nextState.pendingGoalSteps?.length).toBeGreaterThanOrEqual(3);
    expect(goalReply.ttsMessage).toContain('Перезаполнить поля с сохранением в основной рецепт');

    const saveConfirm = stepVoiceDialog({
      state: goalReply.nextState,
      rawTranscript: 'перезаполнить с сохранением',
      parsedCommand: null,
      gender: 'female',
    });
    expect(saveConfirm.resolvedSaveMode).toBe('save');
    expect(saveConfirm.executeCandidate?.params.voiceSaveMode).toBe('save');
  });
});

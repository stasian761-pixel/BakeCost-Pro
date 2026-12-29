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

  it('Надстройка Добавь/Внеси: «Давай внесём ганаш» (с проверкой БД) -> редактировать/создать -> защита рецепта', () => {
    // 1. Похожая заготовка найдена в базе
    const foundStep = stepVoiceDialog({
      state: INITIAL_VOICE_DIALOG_STATE,
      rawTranscript: 'Давай внесем ганаш',
      parsedCommand: parseKitchenVoiceCommand('Давай внесем ганаш'),
      gender: 'female',
      goalSnapshot: {
        pantryNames: ['Сливки 33%'],
        subRecipeNames: ['Ганаш тёмный'],
      },
    });
    expect(foundStep.nextState.stage).toBe('confirm_create_or_edit');
    expect(foundStep.ttsMessage).toContain('В базе есть заготовка «Ганаш тёмный»');
    expect(foundStep.ttsMessage).toContain(
      'Будем редактировать из кладовой или создаём новую заготовку?',
    );

    // Выбираем «редактировать» -> попадаем под защиту основного рецепта (confirm_save_or_preview)
    const editChoice = stepVoiceDialog({
      state: foundStep.nextState,
      rawTranscript: 'будем редактировать из кладовой',
      parsedCommand: null,
      gender: 'female',
    });
    expect(editChoice.nextState.stage).toBe('confirm_save_or_preview');
    expect(editChoice.ttsMessage).toContain('Открываю редактирование заготовки «Ганаш тёмный»');
    expect(editChoice.ttsMessage).toContain(
      'Перезаполнить поля с сохранением в основной рецепт или просто заполнить поля для проверки?',
    );

    // 2. Позиции нет в базе -> выбираем «создаём новую» -> мгновенный отклик и запуск создания
    const missingStep = stepVoiceDialog({
      state: INITIAL_VOICE_DIALOG_STATE,
      rawTranscript: 'Нужно добавить ганаш белый',
      parsedCommand: parseKitchenVoiceCommand('Нужно добавить ганаш белый'),
      gender: 'male',
      goalSnapshot: { pantryNames: [], subRecipeNames: [] },
    });
    expect(missingStep.nextState.stage).toBe('confirm_create_or_edit');
    expect(missingStep.ttsMessage).toContain('В базе пока нет заготовки');

    const createChoice = stepVoiceDialog({
      state: missingStep.nextState,
      rawTranscript: 'создаём новую',
      parsedCommand: null,
      gender: 'male',
    });
    expect(createChoice.executeCandidate?.intent).toBe('CREATE_SUBRECIPE');
    expect(createChoice.ttsMessage).toBe('Перехожу в создание новой заготовки');
  });

  it('Надстройка Добавь/Внеси: уточняет категорию при неопределённости и не ломает быстрые команды («Добавь стандартную коробку»)', () => {
    const unknownCat = stepVoiceDialog({
      state: INITIAL_VOICE_DIALOG_STATE,
      rawTranscript: 'Добавь позитивчик',
      parsedCommand: parseKitchenVoiceCommand('Добавь позитивчик'),
      gender: 'female',
    });
    expect(unknownCat.nextState.stage).toBe('clarify_add_category');
    expect(unknownCat.ttsMessage).toContain('К какому разделу отнести «позитивчик»');

    const clarified = stepVoiceDialog({
      state: unknownCat.nextState,
      rawTranscript: 'в десерты',
      parsedCommand: null,
      gender: 'female',
    });
    expect(clarified.nextState.stage).toBe('confirm_create_or_edit');
    expect(clarified.ttsMessage).toContain('Создаём новый десерт');

    const fastBox = stepVoiceDialog({
      state: INITIAL_VOICE_DIALOG_STATE,
      rawTranscript: 'Добавь стандартную коробку',
      parsedCommand: parseKitchenVoiceCommand('Добавь стандартную коробку'),
      gender: 'female',
    });
    expect(fastBox.nextState.stage).toBe('root');
    expect(fastBox.executeCandidate?.intent).toBe('SET_PACKAGING');
  });

  it('передаёт voiceTtsReply с вычисленным ответом в executeCandidate для ORAL_KITCHEN_MATH', () => {
    const parsed = parseKitchenVoiceCommand(
      'Сколько будет двести пятьдесят грамм умножить на полтора?',
    );
    const out = stepVoiceDialog({
      state: INITIAL_VOICE_DIALOG_STATE,
      rawTranscript: parsed.rawTranscript,
      parsedCommand: parsed,
      gender: 'female',
    });

    expect(out.executeCandidate?.intent).toBe('ORAL_KITCHEN_MATH');
    expect(out.executeCandidate?.params.voiceTtsReply).toBe('250 умножить на 1.5, будет 375 грамм');
  });

  it('останавливает авто-перезапуск микрофона после 3 последовательных сбоев без бесконечного цикла', () => {
    const m1 = stepVoiceDialog({
      state: INITIAL_VOICE_DIALOG_STATE,
      rawTranscript: '',
      parsedCommand: null,
      gender: 'female',
    });
    const m2 = stepVoiceDialog({
      state: m1.nextState,
      rawTranscript: '',
      parsedCommand: null,
      gender: 'female',
    });
    expect(m2.shouldAutoListenAfterTts).toBe(true);

    const m3 = stepVoiceDialog({
      state: m2.nextState,
      rawTranscript: '',
      parsedCommand: null,
      gender: 'female',
    });
    expect(m3.nextState.missCount).toBe(3);
    expect(m3.shouldAutoListenAfterTts).toBe(false);
  });

  it('выходит из confirm_save_or_preview и сразу выполняет явную команду «новый заказ» или отменяет на «отмена»', () => {
    const stuckState = {
      stage: 'confirm_save_or_preview' as const,
      missCount: 0,
      selectedSection: 'desserts' as const,
      pendingCandidate: {
        intent: 'NAVIGATE_PAN_RESCALE' as const,
        confidence: 90,
        label: 'Пересчитать диаметр формы',
        icon: 'ruler' as const,
        params: { targetDiameter: 22 },
        requiresSaveConfirmation: true,
      },
    };

    const newOrderParsed = parseKitchenVoiceCommand('новый заказ');
    const outOrder = stepVoiceDialog({
      state: stuckState,
      rawTranscript: 'новый заказ',
      parsedCommand: newOrderParsed,
      gender: 'female',
    });

    expect(outOrder.nextState.stage).toBe('root');
    expect(outOrder.executeCandidate?.intent).toBe('CREATE_ORDER');
    expect(outOrder.shouldAutoListenAfterTts).toBe(false);

    const outCancel = stepVoiceDialog({
      state: stuckState,
      rawTranscript: 'отмена',
      parsedCommand: parseKitchenVoiceCommand('отмена'),
      gender: 'female',
    });
    expect(outCancel.nextState.stage).toBe('root');
    expect(outCancel.executeCandidate).toBeUndefined();
    expect(outCancel.shouldAutoListenAfterTts).toBe(false);
  });

  it('выполняет прямую команду расчёта из промежуточных стадий clarify_add_category и choose_section', () => {
    const mathParsed = parseKitchenVoiceCommand('сколько будет упёк 12% от 1 кг 50 г');

    const fromCategory = stepVoiceDialog({
      state: { stage: 'clarify_add_category', missCount: 0, pendingAddSubject: 'ваниль' },
      rawTranscript: mathParsed.rawTranscript,
      parsedCommand: mathParsed,
      gender: 'female',
    });
    expect(fromCategory.nextState.stage).toBe('root');
    expect(fromCategory.executeCandidate?.intent).toBe('ORAL_KITCHEN_MATH');
    expect(fromCategory.executeCandidate?.params.result).toBe(924);

    const fromSection = stepVoiceDialog({
      state: { stage: 'choose_section', missCount: 0 },
      rawTranscript: 'новый заказ',
      parsedCommand: parseKitchenVoiceCommand('новый заказ'),
      gender: 'female',
    });
    expect(fromSection.nextState.stage).toBe('root');
    expect(fromSection.executeCandidate?.intent).toBe('CREATE_ORDER');
  });
});

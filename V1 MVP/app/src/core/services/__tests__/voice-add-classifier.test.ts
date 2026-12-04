import { describe, expect, it } from 'vitest';
import {
  buildConfirmCreateOrEditPrompt,
  buildVoiceAddActionCandidate,
  classifyVoiceAddIntent,
  detectExplicitAddCategory,
  isVoiceAddOrInsertTrigger,
} from '../voice-add-classifier';

describe('VoiceAddClassifier (VF-013: триггеры Добавь / Внеси, род и поиск категории)', () => {
  it('распознаёт все триггеры добавления/внесения и не перехватывает явную команду «Создай»', () => {
    expect(isVoiceAddOrInsertTrigger('Добавь ганаш')).toBe(true);
    expect(isVoiceAddOrInsertTrigger('Давай добавим новое сырье')).toBe(true);
    expect(isVoiceAddOrInsertTrigger('Нужно добавить заказ для Марины')).toBe(true);
    expect(isVoiceAddOrInsertTrigger('Внеси в кладовую сливки')).toBe(true);
    expect(isVoiceAddOrInsertTrigger('Давай внесем смету')).toBe(true);
    expect(isVoiceAddOrInsertTrigger('Нужно внести крем чиз')).toBe(true);

    expect(isVoiceAddOrInsertTrigger('Создай новый торт')).toBe(false);
    expect(isVoiceAddOrInsertTrigger('Сколько стоит сливочное масло')).toBe(false);
  });

  it('находит похожую заготовку в БД («Давай внесем ганаш») и формирует вопрос с верным родом', () => {
    const withDb = classifyVoiceAddIntent('Давай внесем ганаш', {
      pantryNames: ['Сливки 33%'],
      subRecipeNames: ['Ганаш тёмный', 'Бисквит ванильный'],
      dessertNames: ['Медовик'],
    });

    expect(withDb.isAddTrigger).toBe(true);
    expect(withDb.category).toBe('subrecipe');
    expect(withDb.matchedExistingName).toBe('Ганаш тёмный');
    expect(withDb.grammar?.adjNewAcc).toBe('новую');

    const foundPrompt = buildConfirmCreateOrEditPrompt(
      'subrecipe',
      withDb.subjectQuery,
      withDb.matchedExistingName,
    );
    expect(foundPrompt).toContain('В базе есть заготовка «Ганаш тёмный»');
    expect(foundPrompt).toContain('Будем редактировать из кладовой или создаём новую заготовку?');

    const withoutDb = classifyVoiceAddIntent('Давай внесем ганаш', {
      pantryNames: [],
      subRecipeNames: [],
    });
    expect(withoutDb.category).toBe('subrecipe');
    expect(withoutDb.matchedExistingName).toBeUndefined();

    const notFoundPrompt = buildConfirmCreateOrEditPrompt('subrecipe', withoutDb.subjectQuery);
    expect(notFoundPrompt).toContain('В базе пока нет заготовки «ганаш»');
    expect(notFoundPrompt).toContain('Создаём новую заготовку');
  });

  it('правильно определяет категории по смыслу и грамматический род (новый/новое/новую)', () => {
    const pantry = classifyVoiceAddIntent('Нужно добавить маскарпоне');
    expect(pantry.category).toBe('pantry');
    expect(pantry.grammar?.adjNewAcc).toBe('новое');
    expect(buildConfirmCreateOrEditPrompt('pantry', pantry.subjectQuery)).toContain(
      'Создаём новое сырьё',
    );

    const dessert = classifyVoiceAddIntent('Внеси капкейк фисташковый');
    expect(dessert.category).toBe('dessert');
    expect(dessert.grammar?.adjNewAcc).toBe('новый');
    expect(buildConfirmCreateOrEditPrompt('dessert', dessert.subjectQuery)).toContain(
      'Создаём новый десерт',
    );

    const order = classifyVoiceAddIntent('Нужно добавить заказ для Елены');
    expect(order.category).toBe('order');
    expect(order.grammar?.adjNewAcc).toBe('новый');

    const quote = classifyVoiceAddIntent('Давай добавим смету для клиента');
    expect(quote.category).toBe('quote');
    expect(quote.grammar?.adjNewAcc).toBe('новую');
    expect(buildConfirmCreateOrEditPrompt('quote', quote.subjectQuery)).toContain(
      'Создаём новую смету',
    );
  });

  it('возвращает category = null при непонятной категории и распознаёт уточнение категории', () => {
    const unknown = classifyVoiceAddIntent('Давай внесем позитивчик');
    expect(unknown.isAddTrigger).toBe(true);
    expect(unknown.category).toBeNull();
    expect(unknown.subjectQuery).toBe('позитивчик');

    expect(detectExplicitAddCategory('это в кладовую')).toBe('pantry');
    expect(detectExplicitAddCategory('пусть будет заготовка')).toBe('subrecipe');
    expect(detectExplicitAddCategory('в заказы')).toBe('order');
    expect(detectExplicitAddCategory('в десерты')).toBe('dessert');
    expect(detectExplicitAddCategory('смета')).toBe('quote');
  });

  it('строит действия с живым стартовым откликом и флагом сохранения при редактировании рецепта', () => {
    const createDessert = buildVoiceAddActionCandidate({
      category: 'dessert',
      mode: 'create',
      subjectQuery: 'Наполеон',
    });
    expect(createDessert.intent).toBe('CREATE_DESSERT');
    expect(createDessert.params.voiceTtsReply).toBe('Перехожу в создание десерта');
    expect(createDessert.params.prefillName).toBe('Наполеон');

    const editSub = buildVoiceAddActionCandidate({
      category: 'subrecipe',
      mode: 'edit',
      matchedExistingName: 'Ганаш тёмный',
    });
    expect(editSub.requiresSaveConfirmation).toBe(true);
    expect(editSub.params.voiceTtsReply).toContain('Открываю редактирование заготовки');
  });
});

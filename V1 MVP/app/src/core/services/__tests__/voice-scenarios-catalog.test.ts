import { describe, expect, it } from 'vitest';
import {
  VOICE_FEATURE_CATALOG,
  buildGoalWorkflowPlan,
  getSectionSuggestions,
  inferSubRecipeCategoryFromText,
  searchFeaturesVector,
} from '../voice-scenarios-catalog';

describe('VoiceScenariosCatalog (Единая DRY-матрица VF-01..VF-13 и цепочка Сценария 5)', () => {
  it('покрывает ключевые разделы вкладок (Заказы, Десерты, Кладовая, Настройки, Главная)', () => {
    expect(VOICE_FEATURE_CATALOG.length).toBeGreaterThanOrEqual(20);

    const dessertsCreate = getSectionSuggestions('desserts', 'create');
    expect(dessertsCreate.some((s) => s.intent === 'CREATE_DESSERT')).toBe(true);
    expect(dessertsCreate.some((s) => s.intent === 'CREATE_SUBRECIPE')).toBe(true);

    const ordersEdit = getSectionSuggestions('orders', 'edit');
    expect(ordersEdit.some((s) => s.intent === 'OPEN_ORDER_HANDOVER')).toBe(true);
    expect(ordersEdit.some((s) => s.intent === 'OPEN_ORDER_QUOTE')).toBe(true);

    const pantryCreate = getSectionSuggestions('pantry', 'create');
    expect(pantryCreate[0]?.intent).toBe('CREATE_PANTRY_ITEM');
  });

  it('векторно находит нужную фичу при редактировании внутри раздела', () => {
    const hits = searchFeaturesVector('испарение влаги у крема', {
      section: 'desserts',
      crudMode: 'edit',
    });
    expect(hits[0]?.feature.id).toBe('edit_culinary_losses');
  });

  it('строит полную цепочку для «Нужно торт сделать больше и поменять слои» и проверяет БД', () => {
    const plan = buildGoalWorkflowPlan(
      'Нужно торт сделать больше и поменять слои на малиновое конфи',
      {
        pantryNames: ['Сливки 33%', 'Масло 82.5%'],
        subRecipeNames: ['Ванильный бисквит'],
      },
    );

    const stepIds = plan.steps.map((s) => s.feature.id);
    expect(plan.chunks.length).toBe(2);
    expect(stepIds).toContain('scale_weight_pan');
    expect(stepIds).toContain('subrecipe_create');
    expect(stepIds).toContain('pantry_create_ingredient');
    expect(stepIds).toContain('edit_culinary_losses');
    expect(stepIds).toContain('edit_flavor_filling');
    expect(plan.needsSaveOrPreviewConfirm).toBe(true);

    const pantryStep = plan.steps.find((s) => s.feature.id === 'pantry_create_ingredient');
    expect(pantryStep?.candidate.params.prefillName).toBe('Малина');
    expect(inferSubRecipeCategoryFromText('малиновое конфи')).toBe('confit');
  });

  it('не добавляет шаг создания сырья, если продукт уже есть в Кладовой', () => {
    const plan = buildGoalWorkflowPlan(
      'Добавить шоколадный крем и поменять слои',
      {
        pantryNames: ['Тёмный шоколад Callebaut', 'Сливки 33%'],
        subRecipeNames: [],
      },
      'preview',
    );

    expect(plan.steps.some((s) => s.feature.id === 'pantry_create_ingredient')).toBe(false);
    expect(plan.needsSaveOrPreviewConfirm).toBe(false);
    expect(plan.steps[0]?.candidate.params.voiceSaveMode).toBe('preview');
  });
});

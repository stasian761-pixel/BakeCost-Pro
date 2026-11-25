import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_TEMPLATE_IDS, useOrderTemplatesStore } from '../order-templates-store';

describe('OrderTemplatesStore (Быстрые шаблоны заказов)', () => {
  beforeEach(() => {
    useOrderTemplatesStore.setState({
      templateIds: [...DEFAULT_TEMPLATE_IDS],
    });
  });

  it('содержит дефолтные шаблоны десертов при инициализации', () => {
    const state = useOrderTemplatesStore.getState();
    expect(state.templateIds).toHaveLength(4);
    expect(state.isTemplate('seed_dessert_bento_berry')).toBe(true);
    expect(state.isTemplate('unknown_dessert')).toBe(false);
  });

  it('toggleTemplate добавляет десерт, если его нет, и удаляет, если он есть', () => {
    const store = useOrderTemplatesStore.getState();

    // Добавление нового
    store.toggleTemplate('custom_dessert_1');
    expect(useOrderTemplatesStore.getState().isTemplate('custom_dessert_1')).toBe(true);

    // Удаление существующего
    store.toggleTemplate('custom_dessert_1');
    expect(useOrderTemplatesStore.getState().isTemplate('custom_dessert_1')).toBe(false);
  });

  it('addTemplate и removeTemplate управляют списком шаблонов', () => {
    const store = useOrderTemplatesStore.getState();

    store.addTemplate('dessert_99');
    expect(useOrderTemplatesStore.getState().isTemplate('dessert_99')).toBe(true);

    // Повторное добавление не дублирует id
    store.addTemplate('dessert_99');
    const count = useOrderTemplatesStore
      .getState()
      .templateIds.filter((id) => id === 'dessert_99').length;
    expect(count).toBe(1);

    store.removeTemplate('dessert_99');
    expect(useOrderTemplatesStore.getState().isTemplate('dessert_99')).toBe(false);
  });

  it('setTemplates полностью перезаписывает список, а clearTemplates полностью очищает его', () => {
    const store = useOrderTemplatesStore.getState();
    store.setTemplates(['id_1', 'id_2']);
    expect(useOrderTemplatesStore.getState().templateIds).toEqual(['id_1', 'id_2']);

    store.clearTemplates();
    expect(useOrderTemplatesStore.getState().templateIds).toEqual([]);
  });

  it('удаление всех 4 дефолтных шаблонов оставляет массив пустым (без восстановления)', () => {
    const store = useOrderTemplatesStore.getState();
    for (const id of DEFAULT_TEMPLATE_IDS) {
      store.removeTemplate(id);
    }
    expect(useOrderTemplatesStore.getState().templateIds).toEqual([]);
  });
});

import { getDb } from '@/core/database/client';
import { usageEvents } from '@/core/database/schema';
import {
  ORDER_TEMPLATES_EVENT_TYPE,
  ORDER_TEMPLATES_STORAGE_KEY,
  loadPersistedTemplateIds,
  persistTemplateIds,
} from '@/core/services/order-templates-storage';
import { Platform } from 'react-native';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_TEMPLATE_IDS, useOrderTemplatesStore } from '../order-templates-store';

describe('OrderTemplatesStore (Быстрые шаблоны заказов)', () => {
  const originalOs = Platform.OS;

  beforeEach(() => {
    vi.clearAllMocks();
    useOrderTemplatesStore.setState({
      templateIds: [...DEFAULT_TEMPLATE_IDS],
      isHydrated: false,
    });
  });

  afterEach(() => {
    (Platform as { OS: string }).OS = originalOs;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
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

  it('на платформе Web сохраняет и гидратирует шаблоны через localStorage (включая пустой список)', async () => {
    (Platform as { OS: string }).OS = 'web';
    const storageMap = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => storageMap.get(key) ?? null,
        setItem: (key: string, val: string) => {
          storageMap.set(key, val);
        },
      },
    });

    persistTemplateIds(['d_custom_1']);
    expect(storageMap.get(ORDER_TEMPLATES_STORAGE_KEY)).toBe(JSON.stringify(['d_custom_1']));

    const loaded = await useOrderTemplatesStore.getState().hydrateTemplates();
    expect(loaded).toEqual(['d_custom_1']);
    expect(useOrderTemplatesStore.getState().templateIds).toEqual(['d_custom_1']);
    expect(useOrderTemplatesStore.getState().isHydrated).toBe(true);

    // Пустой список [] не откатывается к дефолтному
    useOrderTemplatesStore.getState().clearTemplates();
    const loadedEmpty = await loadPersistedTemplateIds();
    expect(loadedEmpty).toEqual([]);
  });

  it('на нативном устройстве (Android/iOS) сохраняет и восстанавливает шаблоны из SQLite usage_events', async () => {
    (Platform as { OS: string }).OS = 'android';
    const drizzleDb = getDb();

    // 1. Первое сохранение (insert)
    vi.spyOn(drizzleDb, 'select').mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({ get: vi.fn().mockReturnValue(undefined) }),
      }),
    } as never);
    const mockInsertRun = vi.fn();
    const mockValues = vi.fn().mockReturnValue({ run: mockInsertRun });
    const insertSpy = vi
      .spyOn(drizzleDb, 'insert')
      .mockReturnValue({ values: mockValues } as never);

    useOrderTemplatesStore.getState().toggleTemplate('d_new_cake');

    expect(insertSpy).toHaveBeenCalledWith(usageEvents);
    expect(mockValues).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: ORDER_TEMPLATES_EVENT_TYPE,
        metadataJson: JSON.stringify([...DEFAULT_TEMPLATE_IDS, 'd_new_cake']),
      }),
    );
    expect(mockInsertRun).toHaveBeenCalledTimes(1);

    // 2. Повторное сохранение (update) и гидратация при холодном старте
    const savedIds = ['d_velvet', 'd_bento'];
    vi.spyOn(drizzleDb, 'select').mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          get: vi.fn().mockReturnValue({
            id: 'order_templates_config_event',
            eventType: ORDER_TEMPLATES_EVENT_TYPE,
            metadataJson: JSON.stringify(savedIds),
          }),
        }),
      }),
    } as never);
    const mockUpdateRun = vi.fn();
    const mockUpdateWhere = vi.fn().mockReturnValue({ run: mockUpdateRun });
    const mockSet = vi.fn().mockReturnValue({ where: mockUpdateWhere });
    const updateSpy = vi.spyOn(drizzleDb, 'update').mockReturnValue({ set: mockSet } as never);

    useOrderTemplatesStore.getState().setTemplates(['d_velvet', 'd_bento']);
    expect(updateSpy).toHaveBeenCalledWith(usageEvents);
    expect(mockSet).toHaveBeenCalledWith(
      expect.objectContaining({
        metadataJson: JSON.stringify(savedIds),
      }),
    );
    expect(mockUpdateRun).toHaveBeenCalledTimes(1);

    // Сброс и гидратация из SQLite
    useOrderTemplatesStore.setState({ templateIds: [], isHydrated: false });
    await useOrderTemplatesStore.getState().hydrateTemplates();
    expect(useOrderTemplatesStore.getState().templateIds).toEqual(savedIds);
    expect(useOrderTemplatesStore.getState().isHydrated).toBe(true);
  });
});

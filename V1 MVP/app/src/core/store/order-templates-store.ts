import { Platform } from 'react-native';
import { create } from 'zustand';

export interface OrderTemplatesState {
  templateIds: string[];
  isTemplate: (dessertId: string) => boolean;
  toggleTemplate: (dessertId: string) => void;
  addTemplate: (dessertId: string) => void;
  removeTemplate: (dessertId: string) => void;
  setTemplates: (ids: string[]) => void;
  clearTemplates: () => void;
}

const STORAGE_KEY = 'bakecost_order_template_ids_v1';

/**
 * Идентификаторы десертов стартового каталога, назначенных шаблонами по умолчанию.
 */
export const DEFAULT_TEMPLATE_IDS = [
  'seed_dessert_velvet_cloud',
  'seed_dessert_bento_berry',
  'seed_dessert_cupcakes_choc',
  'seed_dessert_cheesecake_truffle',
];

function loadInitialTemplateIds(): string[] {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((id): id is string => typeof id === 'string');
        }
      }
    } catch {
      // Fallback к дефолтным шаблонам
    }
  }
  return [...DEFAULT_TEMPLATE_IDS];
}

function persistTemplateIds(ids: string[]): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export const useOrderTemplatesStore = create<OrderTemplatesState>((set, get) => ({
  templateIds: loadInitialTemplateIds(),

  isTemplate: (dessertId: string) => {
    return get().templateIds.includes(dessertId);
  },

  toggleTemplate: (dessertId: string) => {
    set((state) => {
      const exists = state.templateIds.includes(dessertId);
      const next = exists
        ? state.templateIds.filter((id) => id !== dessertId)
        : [...state.templateIds, dessertId];
      persistTemplateIds(next);
      return { templateIds: next };
    });
  },

  addTemplate: (dessertId: string) => {
    set((state) => {
      if (state.templateIds.includes(dessertId)) return state;
      const next = [...state.templateIds, dessertId];
      persistTemplateIds(next);
      return { templateIds: next };
    });
  },

  removeTemplate: (dessertId: string) => {
    set((state) => {
      const next = state.templateIds.filter((id) => id !== dessertId);
      persistTemplateIds(next);
      return { templateIds: next };
    });
  },

  setTemplates: (ids: string[]) => {
    const next = [...ids];
    persistTemplateIds(next);
    set({ templateIds: next });
  },

  clearTemplates: () => {
    persistTemplateIds([]);
    set({ templateIds: [] });
  },
}));

import {
  DEFAULT_TEMPLATE_IDS as STORAGE_DEFAULT_TEMPLATE_IDS,
  loadInitialTemplateIdsSync,
  loadPersistedTemplateIds,
  persistTemplateIds,
} from '@/core/services/order-templates-storage';
import { create } from 'zustand';

export { STORAGE_DEFAULT_TEMPLATE_IDS as DEFAULT_TEMPLATE_IDS };

export interface OrderTemplatesState {
  templateIds: string[];
  isHydrated: boolean;
  isTemplate: (dessertId: string) => boolean;
  hydrateTemplates: () => Promise<string[]>;
  toggleTemplate: (dessertId: string) => void;
  addTemplate: (dessertId: string) => void;
  removeTemplate: (dessertId: string) => void;
  setTemplates: (ids: string[]) => void;
  clearTemplates: () => void;
}

export const useOrderTemplatesStore = create<OrderTemplatesState>((set, get) => ({
  templateIds: loadInitialTemplateIdsSync(),
  isHydrated: false,

  isTemplate: (dessertId: string) => {
    return get().templateIds.includes(dessertId);
  },

  hydrateTemplates: async () => {
    const loaded = await loadPersistedTemplateIds();
    set({ templateIds: loaded, isHydrated: true });
    return loaded;
  },

  toggleTemplate: (dessertId: string) => {
    set((state) => {
      const exists = state.templateIds.includes(dessertId);
      const next = exists
        ? state.templateIds.filter((id) => id !== dessertId)
        : [...state.templateIds, dessertId];
      persistTemplateIds(next);
      return { templateIds: next, isHydrated: true };
    });
  },

  addTemplate: (dessertId: string) => {
    set((state) => {
      if (state.templateIds.includes(dessertId)) return state;
      const next = [...state.templateIds, dessertId];
      persistTemplateIds(next);
      return { templateIds: next, isHydrated: true };
    });
  },

  removeTemplate: (dessertId: string) => {
    set((state) => {
      if (!state.templateIds.includes(dessertId)) return state;
      const next = state.templateIds.filter((id) => id !== dessertId);
      persistTemplateIds(next);
      return { templateIds: next, isHydrated: true };
    });
  },

  setTemplates: (ids: string[]) => {
    const next = [...ids];
    persistTemplateIds(next);
    set({ templateIds: next, isHydrated: true });
  },

  clearTemplates: () => {
    persistTemplateIds([]);
    set({ templateIds: [], isHydrated: true });
  },
}));

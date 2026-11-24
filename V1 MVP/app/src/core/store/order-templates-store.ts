import { create } from 'zustand';

export interface OrderTemplatesState {
  templateIds: string[];
  isTemplate: (dessertId: string) => boolean;
  toggleTemplate: (dessertId: string) => void;
  addTemplate: (dessertId: string) => void;
  removeTemplate: (dessertId: string) => void;
  setTemplates: (ids: string[]) => void;
}

/**
 * Идентификаторы десертов стартового каталога, назначенных шаблонами по умолчанию.
 */
export const DEFAULT_TEMPLATE_IDS = [
  'seed_dessert_velvet_cloud',
  'seed_dessert_bento_berry',
  'seed_dessert_cupcakes_choc',
  'seed_dessert_cheesecake_truffle',
];

export const useOrderTemplatesStore = create<OrderTemplatesState>((set, get) => ({
  templateIds: [...DEFAULT_TEMPLATE_IDS],

  isTemplate: (dessertId: string) => {
    return get().templateIds.includes(dessertId);
  },

  toggleTemplate: (dessertId: string) => {
    set((state) => {
      const exists = state.templateIds.includes(dessertId);
      const next = exists
        ? state.templateIds.filter((id) => id !== dessertId)
        : [...state.templateIds, dessertId];
      return { templateIds: next };
    });
  },

  addTemplate: (dessertId: string) => {
    set((state) => {
      if (state.templateIds.includes(dessertId)) return state;
      return { templateIds: [...state.templateIds, dessertId] };
    });
  },

  removeTemplate: (dessertId: string) => {
    set((state) => ({
      templateIds: state.templateIds.filter((id) => id !== dessertId),
    }));
  },

  setTemplates: (ids: string[]) => set({ templateIds: [...ids] }),
}));

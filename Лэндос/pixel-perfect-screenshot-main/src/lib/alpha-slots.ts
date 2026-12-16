export interface AlphaSlots {
  total: number;
  remaining: number;
  taken: number;
}

export const DEFAULT_ALPHA_SLOTS: AlphaSlots = {
  total: 15,
  remaining: 15,
  taken: 0,
};

export function parseAlphaSlots(payload: unknown): AlphaSlots | null {
  if (!payload || typeof payload !== "object") return null;

  const { total, remaining, taken } = payload as Record<string, unknown>;
  const values = [total, remaining, taken];

  if (
    !values.every((value) => typeof value === "number" && Number.isInteger(value) && value >= 0) ||
    typeof total !== "number" ||
    typeof remaining !== "number" ||
    typeof taken !== "number" ||
    total === 0 ||
    remaining > total ||
    taken > total
  ) {
    return null;
  }

  return { total, remaining, taken };
}

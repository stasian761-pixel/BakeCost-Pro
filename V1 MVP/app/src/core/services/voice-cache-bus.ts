const epochByDb = new WeakMap<object, number>();
let globalVoiceEpoch = 0;

/**
 * Повышает ревизию кэша голосового поиска после любой мутации БД (O(1), без циклических импортов).
 */
export function bumpVoiceCacheEpoch(database?: unknown): void {
  globalVoiceEpoch += 1;
  if (database && typeof database === 'object') {
    const next = (epochByDb.get(database) ?? 0) + 1;
    epochByDb.set(database, next);
  }
}

/**
 * Возвращает текущую ревизию кэша для указанного экземпляра БД.
 */
export function getVoiceCacheEpoch(database?: unknown): number {
  if (database && typeof database === 'object') {
    return (epochByDb.get(database) ?? 0) + globalVoiceEpoch;
  }
  return globalVoiceEpoch;
}

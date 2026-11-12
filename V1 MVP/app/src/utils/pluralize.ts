/**
 * Склоняет русские существительные по числительному (1 торт, 2 торта, 5 тортов).
 */
export function pluralizeRu(count: number, forms: readonly [string, string, string]): string {
  const abs = Math.abs(Math.trunc(count));
  const mod100 = abs % 100;
  const mod10 = abs % 10;

  if (mod100 > 10 && mod100 < 20) {
    return forms[2];
  }
  if (mod10 === 1) {
    return forms[0];
  }
  if (mod10 >= 2 && mod10 <= 4) {
    return forms[1];
  }
  return forms[2];
}

export function formatCountRu(count: number, forms: readonly [string, string, string]): string {
  return `${count} ${pluralizeRu(count, forms)}`;
}

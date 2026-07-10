const TINT_MAP: Record<string, string> = {
  'cat-food': '#4a2e22',
  'cat-transport': '#223347',
  'cat-shopping': '#3d2430',
  'cat-entertainment': '#2e2540',
  'cat-housing': '#223327',
  'cat-medical': '#3d2222',
  'cat-education': '#3d3220',
  'cat-utilities': '#33291c',
  'cat-subscription': '#23283d',
  'cat-other-expense': '#2e2822',
  'cat-salary': '#223327',
  'cat-bonus': '#3d3220',
  'cat-investment': '#223347',
  'cat-other-income': '#2e2822',
};

const FALLBACK_TINTS = Object.values(TINT_MAP);

export function categoryTint(categoryId: string): string {
  const known = TINT_MAP[categoryId];
  if (known) return known;
  let hash = 0;
  for (let i = 0; i < categoryId.length; i++) {
    hash = (hash * 31 + categoryId.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_TINTS[hash % FALLBACK_TINTS.length];
}

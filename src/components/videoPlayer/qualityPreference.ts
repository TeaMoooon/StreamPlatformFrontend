export type QualityPreference = 'auto' | number;

const STORAGE_KEY = 'video-player-quality';

/** Remember Auto or a target height (1080, 720, …), never an HLS level index. */
export const getQualityPreference = (): QualityPreference => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved == null || saved === '' || saved === 'auto' || saved === '-1') return 'auto';
  const height = Number.parseInt(saved, 10);
  // Old builds stored an HLS level index (0/1/2). Ignore those.
  if (!Number.isFinite(height) || height < 144) return 'auto';
  return height;
};

export const setQualityPreference = (preference: QualityPreference) => {
  if (preference === 'auto') {
    localStorage.setItem(STORAGE_KEY, 'auto');
    return;
  }
  localStorage.setItem(STORAGE_KEY, String(preference));
};

/** Pick the HLS level for a saved height. Prefer exact, else the next lower, else the lowest. */
export const levelIndexForHeight = (levels: { index: number; height: number }[], height: number): number | null => {
  if (levels.length === 0) return null;
  const exact = levels.find((level) => level.height === height);
  if (exact) return exact.index;
  const lower = levels
    .filter((level) => level.height > 0 && level.height <= height)
    .sort((a, b) => b.height - a.height);
  if (lower.length > 0) return lower[0].index;
  const sorted = [...levels].sort((a, b) => a.height - b.height);
  return sorted[0]?.index ?? null;
};

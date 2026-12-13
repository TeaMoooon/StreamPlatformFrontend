import { levelIndexForHeight } from './qualityPreference';

describe('levelIndexForHeight', () => {
  const levels = [
    { index: 0, height: 1080 },
    { index: 1, height: 720 },
    { index: 2, height: 480 },
  ];

  it('matches an exact height', () => {
    expect(levelIndexForHeight(levels, 720)).toBe(1);
  });

  it('falls back to the next lower height', () => {
    expect(levelIndexForHeight(levels, 900)).toBe(1);
  });

  it('uses the lowest when nothing is at or below the target', () => {
    expect(levelIndexForHeight(levels, 360)).toBe(2);
  });

  it('returns null when there are no levels', () => {
    expect(levelIndexForHeight([], 1080)).toBeNull();
  });
});

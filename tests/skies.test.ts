import { describe, expect, it } from 'vitest';
import { SKIES, currentSky, skyAfter, turnSky } from '../src/services/skies';

describe('skies', () => {
  it('starts with the first scene and goes around all of them', () => {
    let id: string | null = null;
    const seen = SKIES.map(() => (id = skyAfter(id).id));
    expect(seen).toEqual(SKIES.map((s) => s.id));
    expect(skyAfter(id).id).toBe(SKIES[0].id);
  });

  it('starts over when the remembered scene no longer exists', () => {
    expect(skyAfter('silinmiş').id).toBe(SKIES[0].id);
  });

  it('keeps one scene until it is turned', () => {
    const now = currentSky();
    expect(currentSky()).toBe(now);
    expect(turnSky()).not.toBe(now);
  });
});

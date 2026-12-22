import type { AiVoicePersonaId } from './speechService';

const STORAGE_KEY = 'muneccime_preferences_v1';

export interface UserPreferences {
  voiceEnabled: boolean;
  aiVoice: AiVoicePersonaId;
}

// Off at first: every spoken answer is a second, dearer AI request. "Dinle" still reads one aloud.
const DEFAULTS: UserPreferences = { voiceEnabled: false, aiVoice: 'Kore' };

export function loadPreferences(): UserPreferences {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as Partial<UserPreferences>;
    return {
      voiceEnabled:
        typeof parsed.voiceEnabled === 'boolean' ? parsed.voiceEnabled : DEFAULTS.voiceEnabled,
      aiVoice: ['Kore', 'Zephyr', 'Charon'].includes(String(parsed.aiVoice))
        ? parsed.aiVoice!
        : DEFAULTS.aiVoice,
    };
  } catch {
    return DEFAULTS;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // storage may be unavailable in private mode
  }
}

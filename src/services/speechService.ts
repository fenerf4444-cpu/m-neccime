import { apiUrl } from './platform';

// High-quality AI Voice Synthesis service (Gemini 3.8 Flash Lite TTS) with clean browser fallback

export type AiVoicePersonaId = 'Kore' | 'Zephyr' | 'Charon';

export const AI_VOICE_PERSONAS: {
  id: AiVoicePersonaId;
  label: string;
  hint: string;
}[] = [
  { id: 'Kore', label: 'Zümrüt · Gizemli', hint: 'Sıcak ve tok falcı sesi' },
  { id: 'Zephyr', label: 'Duru · Akıcı', hint: 'Genç ve enerjik ton' },
  { id: 'Charon', label: 'Derin · Bilge', hint: 'Ağırbaşlı ve otoriter' },
];

let currentAudio: HTMLAudioElement | null = null;
let currentAudioUrl: string | null = null;
let currentPlaybackToken = 0;
let activeAbortController: AbortController | null = null;

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined';
}

export function stopSpeaking(): void {
  currentPlaybackToken += 1;
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.src = '';
    } catch {
      // ignore
    }
    currentAudio = null;
  }
  if (currentAudioUrl) {
    try {
      URL.revokeObjectURL(currentAudioUrl);
    } catch {
      // ignore
    }
    currentAudioUrl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function speakWithBrowserFallback(
  text: string,
  token: number,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
  }
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    callbacks?.onEnd?.();
    return;
  }

  const cleaned = text.replace(/\s+/g, ' ').replace(/✦|★|·/g, ', ').trim();
  if (!cleaned || token !== currentPlaybackToken) {
    callbacks?.onEnd?.();
    return;
  }

  const voices = window.speechSynthesis.getVoices();
  const trVoice =
    voices.find((v) => v.lang.toLowerCase().startsWith('tr') && /yelda|emel|filiz|seda|natural|google/i.test(v.name)) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('tr')) ||
    null;

  const utter = new SpeechSynthesisUtterance(cleaned);
  utter.lang = trVoice?.lang || 'tr-TR';
  if (trVoice) utter.voice = trVoice;
  utter.rate = 1.0;
  utter.pitch = 1.03;

  utter.onstart = () => {
    if (token === currentPlaybackToken) callbacks?.onStart?.();
  };
  utter.onend = () => {
    if (token === currentPlaybackToken) callbacks?.onEnd?.();
  };
  utter.onerror = () => {
    if (token === currentPlaybackToken) callbacks?.onEnd?.();
  };

  window.speechSynthesis.speak(utter);
}

export async function speakTurkish(
  text: string,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
    voice?: AiVoicePersonaId;
  }
): Promise<void> {
  if (!isSpeechSupported()) {
    callbacks?.onEnd?.();
    return;
  }

  stopSpeaking();
  const token = currentPlaybackToken;
  const cleaned = text.replace(/\s+/g, ' ').replace(/✦|★|·/g, ', ').trim();
  if (!cleaned) {
    callbacks?.onEnd?.();
    return;
  }

  const controller = new AbortController();
  activeAbortController = controller;

  try {
    const resp = await fetch(apiUrl('/api/tts'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: cleaned,
        voice: callbacks?.voice || 'Kore',
      }),
      signal: controller.signal,
    });

    if (token !== currentPlaybackToken) return;

    if (!resp.ok) {
      throw new Error(`TTS HTTP ${resp.status}`);
    }

    const blob = await resp.blob();
    if (token !== currentPlaybackToken || blob.size < 100) return;

    const url = URL.createObjectURL(blob);
    currentAudioUrl = url;
    const audio = new Audio(url);
    currentAudio = audio;

    audio.onplay = () => {
      if (token === currentPlaybackToken) callbacks?.onStart?.();
    };
    audio.onended = () => {
      if (token === currentPlaybackToken) {
        stopSpeaking();
        callbacks?.onEnd?.();
      }
    };
    audio.onerror = () => {
      if (token === currentPlaybackToken) {
        stopSpeaking();
        speakWithBrowserFallback(cleaned, token, callbacks);
      }
    };

    callbacks?.onStart?.();
    await audio.play();
  } catch (err) {
    if (controller.signal.aborted || token !== currentPlaybackToken) {
      return;
    }
    // Seamless browser fallback only if Gemini TTS is unavailable or mobile autoplay blocks
    speakWithBrowserFallback(cleaned, token, callbacks);
  }
}

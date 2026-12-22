// Safe micro-haptic feedback helpers for mobile touch interactions.
// Gracefully no-ops on devices/browsers without Vibration API support.

export function hapticTick(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(9);
    }
  } catch {
    // ignore unsupported environments
  }
}

export function hapticSelect(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([16, 20, 12]);
    }
  } catch {
    // ignore unsupported environments
  }
}

export function hapticFlip(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([10, 18, 22]);
    }
  } catch {
    // ignore unsupported environments
  }
}

export function hapticShuffle(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([12, 24, 12, 24, 16]);
    }
  } catch {
    // ignore unsupported environments
  }
}

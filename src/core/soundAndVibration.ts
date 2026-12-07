import { storageGet, storageSet } from './storage.ts';

export type SoundCategory = 'messages' | 'notifications' | 'buttons' | 'calls';
export type SoundTonePreset = 'soft_click' | 'crisp_key' | 'chime' | 'silent';

export interface SoundVibrationSettings {
  messagesEnabled: boolean;
  notificationsEnabled: boolean;
  buttonsEnabled: boolean;
  callsEnabled: boolean;
  vibrationEnabled: boolean;
  buttonTone: SoundTonePreset;
  messageTone: SoundTonePreset;
  notificationTone: SoundTonePreset;
  callTone: SoundTonePreset;
  volume: number;
}

const SOUND_SETTINGS_KEY = 'worklife_sound_vibration_v1';

export const DEFAULT_SOUND_SETTINGS: SoundVibrationSettings = {
  messagesEnabled: true,
  notificationsEnabled: true,
  buttonsEnabled: true,
  callsEnabled: true,
  vibrationEnabled: true,
  buttonTone: 'soft_click',
  messageTone: 'chime',
  notificationTone: 'chime',
  callTone: 'chime',
  volume: 0.65,
};

type Listener = (next: SoundVibrationSettings) => void;
const listeners = new Set<Listener>();

let cachedAudioCtx: AudioContext | null = null;
let audioClickCounter = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (cachedAudioCtx) return cachedAudioCtx;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  try {
    cachedAudioCtx = new Ctx();
    return cachedAudioCtx;
  } catch {
    return null;
  }
}

export function loadSoundVibrationSettings(): SoundVibrationSettings {
  const saved = storageGet<Partial<SoundVibrationSettings> | null>(SOUND_SETTINGS_KEY, null);
  return {
    ...DEFAULT_SOUND_SETTINGS,
    ...(saved ?? {}),
  };
}

export function saveSoundVibrationSettings(next: SoundVibrationSettings): SoundVibrationSettings {
  storageSet(SOUND_SETTINGS_KEY, next);
  listeners.forEach((fn) => fn(next));
  return next;
}

export function subscribeSoundSettings(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function triggerVibration(pattern: number | number[] = 12): void {
  const settings = loadSoundVibrationSettings();
  if (!settings.vibrationEnabled) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Non-blocking fallback on browsers/emulators without Vibration API
  }
}

function synthesizeTone(params: {
  startFreq: number;
  endFreq: number;
  durationSec: number;
  gainPeak: number;
  type?: OscillatorType;
}): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = params.type ?? 'triangle';
    osc.frequency.setValueAtTime(params.startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(80, params.endFreq),
      now + params.durationSec
    );
    gain.gain.setValueAtTime(Math.max(0.001, params.gainPeak), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + params.durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + params.durationSec + 0.005);
  } catch {
    // Ignore Web Audio blocks prior to first gesture or inside test DOM
  }
}

export function getAudioClickCountForTest(): number {
  return audioClickCounter;
}

export function resetAudioClickCountForTest(): void {
  audioClickCounter = 0;
}

export function playKeyboardClickSound(): void {
  const settings = loadSoundVibrationSettings();
  if (!settings.buttonsEnabled || settings.buttonTone === 'silent') return;

  audioClickCounter += 1;
  const vol = Math.min(1, Math.max(0.05, settings.volume));

  if (settings.buttonTone === 'crisp_key') {
    synthesizeTone({
      startFreq: 1850,
      endFreq: 520,
      durationSec: 0.016,
      gainPeak: 0.14 * vol,
      type: 'square',
    });
  } else if (settings.buttonTone === 'chime') {
    synthesizeTone({
      startFreq: 980,
      endFreq: 1320,
      durationSec: 0.032,
      gainPeak: 0.1 * vol,
      type: 'sine',
    });
  } else {
    synthesizeTone({
      startFreq: 1450,
      endFreq: 420,
      durationSec: 0.018,
      gainPeak: 0.12 * vol,
      type: 'triangle',
    });
  }

  triggerVibration(8);
}

export function playSoundForCategory(category: SoundCategory): void {
  const settings = loadSoundVibrationSettings();
  const vol = Math.min(1, Math.max(0.05, settings.volume));

  if (category === 'buttons') {
    playKeyboardClickSound();
    return;
  }

  if (category === 'messages') {
    if (!settings.messagesEnabled || settings.messageTone === 'silent') return;
    synthesizeTone({
      startFreq: 660,
      endFreq: 990,
      durationSec: 0.09,
      gainPeak: 0.14 * vol,
      type: 'sine',
    });
    triggerVibration(18);
    return;
  }

  if (category === 'notifications') {
    if (!settings.notificationsEnabled || settings.notificationTone === 'silent') return;
    synthesizeTone({
      startFreq: 780,
      endFreq: 1170,
      durationSec: 0.13,
      gainPeak: 0.16 * vol,
      type: 'triangle',
    });
    triggerVibration([24, 30, 24]);
    return;
  }

  if (category === 'calls') {
    if (!settings.callsEnabled || settings.callTone === 'silent') return;
    synthesizeTone({
      startFreq: 520,
      endFreq: 780,
      durationSec: 0.18,
      gainPeak: 0.18 * vol,
      type: 'sine',
    });
    triggerVibration([60, 40, 60]);
  }
}

export function installGlobalButtonClickSound(): () => void {
  if (typeof document === 'undefined') return () => {};
  const handleCaptureClick = (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;
    const interactive = target?.closest('button, [role="button"], a[href]');
    if (!interactive) return;
    if ((interactive as HTMLButtonElement).disabled) return;
    playKeyboardClickSound();
  };
  document.addEventListener('click', handleCaptureClick, true);
  return () => {
    document.removeEventListener('click', handleCaptureClick, true);
  };
}

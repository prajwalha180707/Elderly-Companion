import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from '../i18n';
import {
  BRIGHTNESS_DEFAULT,
  BRIGHTNESS_MAX,
  BRIGHTNESS_MIN,
  BRIGHTNESS_STEP,
  DEFAULT_THEME,
  TEXT_SCALE_DEFAULT,
  TEXT_SCALE_MAX,
  TEXT_SCALE_MIN,
  TEXT_SCALE_STEP,
  isTheme,
  type Theme,
} from '../theme/theme';

export type Lang = 'en' | 'kn' | 'hi';
export type { Theme };

export interface Settings {
  language: Lang;
  /** Text size percentage, 80–150 in steps of 5. */
  textScale: number;
  /** Selected colour theme; Teal & Sage is the official default. */
  theme: Theme;
  /** Interface brightness percentage, 50–100 in steps of 5. */
  brightness: number;
  highContrast: boolean;
  onboarded: boolean;
}

const KEY = 'ec.settings.v1';

const DEFAULTS: Settings = {
  language: 'en',
  textScale: TEXT_SCALE_DEFAULT,
  theme: DEFAULT_THEME,
  brightness: BRIGHTNESS_DEFAULT,
  highContrast: false,
  onboarded: false,
};

/** Values written by the earlier Standard/Large/Extra-large selector. */
const LEGACY_TEXT_SIZE: Record<string, number> = {
  standard: 100,
  large: 125,
  xl: 150,
};

function isLang(value: unknown): value is Lang {
  return value === 'en' || value === 'hi' || value === 'kn';
}

function clampStep(value: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, value));
  return Math.round(clamped / step) * step;
}

/**
 * Build a complete settings object from stored data.
 *
 * Each field is validated on its own, so a single missing or invalid value can
 * never reset the person's saved preferences back to the defaults.
 */
function readSettings(raw: unknown): Settings {
  const record: Record<string, unknown> =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};

  let textScale = DEFAULTS.textScale;
  if (typeof record.textScale === 'number' && Number.isFinite(record.textScale)) {
    textScale = clampStep(record.textScale, TEXT_SCALE_MIN, TEXT_SCALE_MAX, TEXT_SCALE_STEP);
  } else if (typeof record.textSize === 'string' && LEGACY_TEXT_SIZE[record.textSize] !== undefined) {
    textScale = LEGACY_TEXT_SIZE[record.textSize];
  }

  let brightness = DEFAULTS.brightness;
  if (typeof record.brightness === 'number' && Number.isFinite(record.brightness)) {
    brightness = clampStep(record.brightness, BRIGHTNESS_MIN, BRIGHTNESS_MAX, BRIGHTNESS_STEP);
  }

  return {
    language: isLang(record.language) ? record.language : DEFAULTS.language,
    textScale,
    theme: isTheme(record.theme) ? record.theme : DEFAULTS.theme,
    brightness,
    highContrast:
      typeof record.highContrast === 'boolean' ? record.highContrast : DEFAULTS.highContrast,
    onboarded: typeof record.onboarded === 'boolean' ? record.onboarded : DEFAULTS.onboarded,
  };
}

interface Ctx {
  settings: Settings;
  loaded: boolean;
  update: (patch: Partial<Settings>) => void;
}

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const settingsRef = useRef(settings);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            const next = readSettings(parsed);
            settingsRef.current = next;
            setSettings(next);
          } else {
            console.warn('Saved settings have an unexpected format; using defaults');
          }
        }
      } catch (e) {
        console.warn('Could not load settings', e);
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  useEffect(() => {
    i18n.changeLanguage(settings.language).catch((e) =>
      console.warn('Could not apply language setting', e)
    );
  }, [settings.language]);

  const update = useCallback((patch: Partial<Settings>) => {
    const next = { ...settingsRef.current, ...patch };
    settingsRef.current = next;
    setSettings(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch((e) =>
      console.warn('Could not save settings', e)
    );
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, loaded, update }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}

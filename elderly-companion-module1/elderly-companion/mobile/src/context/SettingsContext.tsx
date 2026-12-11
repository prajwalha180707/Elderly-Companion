import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from '../i18n';

export type Lang = 'en' | 'kn' | 'hi';
export type TextSize = 'standard' | 'large' | 'xl';

export interface Settings {
  language: Lang;
  textSize: TextSize;
  highContrast: boolean;
  onboarded: boolean;
}

const KEY = 'ec.settings.v1';
const DEFAULTS: Settings = {
  language: 'en',
  textSize: 'standard',
  highContrast: false,
  onboarded: false,
};

function isSettings(value: unknown): value is Partial<Settings> {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    (candidate.language === undefined || candidate.language === 'en' || candidate.language === 'kn' || candidate.language === 'hi') &&
    (candidate.textSize === undefined || candidate.textSize === 'standard' || candidate.textSize === 'large' || candidate.textSize === 'xl') &&
    (candidate.highContrast === undefined || typeof candidate.highContrast === 'boolean') &&
    (candidate.onboarded === undefined || typeof candidate.onboarded === 'boolean')
  );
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
          if (isSettings(parsed)) {
            const next = { ...DEFAULTS, ...parsed };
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

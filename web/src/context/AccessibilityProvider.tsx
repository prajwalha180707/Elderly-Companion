import { useEffect, useMemo, type ReactNode } from 'react';
import { usePersistentNumber, usePersistentState } from '../hooks/usePersistentState';
import {
  AccessibilityContext,
  type AccessibilityContextValue,
  type Contrast,
  type Theme,
  type VoiceSpeed,
  BRIGHTNESS_DEFAULT,
  BRIGHTNESS_MAX,
  BRIGHTNESS_MIN,
  BRIGHTNESS_STEP,
  TEXT_SCALE_DEFAULT,
  TEXT_SCALE_MAX,
  TEXT_SCALE_MIN,
  TEXT_SCALE_STEP,
  THEMES,
} from './AccessibilityContext';

const TEXT_SCALE_KEY = 'ec.web.text-scale';
const THEME_KEY = 'ec.web.theme';
const BRIGHTNESS_KEY = 'ec.web.brightness';
const CONTRAST_KEY = 'ec.web.contrast';
const READ_ALOUD_KEY = 'ec.web.read-aloud';
const VOICE_SPEED_KEY = 'ec.web.voice-speed';
const SIMPLE_NAV_KEY = 'ec.web.simple-nav';

const CONTRASTS: readonly Contrast[] = ['standard', 'high'];
const VOICE_SPEEDS: readonly VoiceSpeed[] = ['slow', 'normal'];
const ON_OFF = ['on', 'off'] as const;
type OnOff = (typeof ON_OFF)[number];

/** The base root font size in percent when text scale is 100%. */
const BASE_FONT_PERCENT = 112.5;

/** Brightness below 100% dims surfaces by at most this many percent. */
const MAX_SURFACE_DIM = 25;

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [textScale, setTextScale] = usePersistentNumber(TEXT_SCALE_KEY, TEXT_SCALE_DEFAULT, {
    min: TEXT_SCALE_MIN,
    max: TEXT_SCALE_MAX,
    step: TEXT_SCALE_STEP,
  });
  const [theme, setTheme] = usePersistentState<Theme>(THEME_KEY, 'teal_sage', THEMES);
  const [brightness, setBrightness] = usePersistentNumber(
    BRIGHTNESS_KEY,
    BRIGHTNESS_DEFAULT,
    { min: BRIGHTNESS_MIN, max: BRIGHTNESS_MAX, step: BRIGHTNESS_STEP },
  );
  const [contrast, setContrast] = usePersistentState<Contrast>(
    CONTRAST_KEY,
    'standard',
    CONTRASTS,
  );
  const [readAloudSetting, setReadAloudSetting] = usePersistentState<OnOff>(
    READ_ALOUD_KEY,
    'on',
    ON_OFF,
  );
  const [voiceSpeed, setVoiceSpeed] = usePersistentState<VoiceSpeed>(
    VOICE_SPEED_KEY,
    'normal',
    VOICE_SPEEDS,
  );
  const [simpleNavSetting, setSimpleNavSetting] = usePersistentState<OnOff>(
    SIMPLE_NAV_KEY,
    'off',
    ON_OFF,
  );

  // Scale the whole rem-based layout so headings, text, controls and spacing
  // grow together. Icons sized in rem scale too, which keeps them aligned.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.textScale = String(textScale);
    root.style.fontSize = `${(BASE_FONT_PERCENT * textScale) / 100}%`;
  }, [textScale]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Dim the surfaces only. Text keeps its colour, so contrast stays readable.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.brightness = String(brightness);
    const dim = ((BRIGHTNESS_MAX - brightness) / (BRIGHTNESS_MAX - BRIGHTNESS_MIN)) * MAX_SURFACE_DIM;
    root.style.setProperty('--ui-dim', `${dim}%`);
  }, [brightness]);

  useEffect(() => {
    document.documentElement.dataset.contrast = contrast;
  }, [contrast]);

  const value = useMemo<AccessibilityContextValue>(
    () => ({
      textScale,
      setTextScale,
      theme,
      setTheme,
      brightness,
      setBrightness,
      contrast,
      setContrast,
      readAloud: readAloudSetting === 'on',
      setReadAloud: (enabled) => setReadAloudSetting(enabled ? 'on' : 'off'),
      voiceSpeed,
      setVoiceSpeed,
      simpleNav: simpleNavSetting === 'on',
      setSimpleNav: (enabled) => setSimpleNavSetting(enabled ? 'on' : 'off'),
    }),
    [
      textScale,
      setTextScale,
      theme,
      setTheme,
      brightness,
      setBrightness,
      contrast,
      setContrast,
      readAloudSetting,
      setReadAloudSetting,
      voiceSpeed,
      setVoiceSpeed,
      simpleNavSetting,
      setSimpleNavSetting,
    ],
  );

  return (
    <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>
  );
}

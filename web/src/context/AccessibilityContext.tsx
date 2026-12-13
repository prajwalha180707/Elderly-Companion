import { createContext, useContext } from 'react';

export type Contrast = 'standard' | 'high';
export type VoiceSpeed = 'slow' | 'normal';

/** Colour themes. Teal & Sage is the official Elderly Companion default. */
export type Theme =
  | 'teal_sage'
  | 'ocean_blue'
  | 'warm_sand'
  | 'forest_green'
  | 'black_white'
  | 'lavender_calm';

export const THEMES: readonly Theme[] = [
  'teal_sage',
  'ocean_blue',
  'warm_sand',
  'forest_green',
  'black_white',
  'lavender_calm',
];

/** Narrow an arbitrary string to a supported theme. */
export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value);
}

export const TEXT_SCALE_MIN = 80;
export const TEXT_SCALE_MAX = 150;
export const TEXT_SCALE_STEP = 5;
export const TEXT_SCALE_DEFAULT = 100;

export const BRIGHTNESS_MIN = 50;
export const BRIGHTNESS_MAX = 100;
export const BRIGHTNESS_STEP = 5;
export const BRIGHTNESS_DEFAULT = 100;

export type AccessibilityContextValue = {
  /** Text size as a percentage of the base size (80–150, step 5). */
  textScale: number;
  setTextScale: (value: number) => void;
  theme: Theme;
  setTheme: (value: Theme) => void;
  /** Interface brightness of the app surfaces (50–100, step 5). */
  brightness: number;
  setBrightness: (value: number) => void;
  contrast: Contrast;
  setContrast: (value: Contrast) => void;
  readAloud: boolean;
  setReadAloud: (value: boolean) => void;
  voiceSpeed: VoiceSpeed;
  setVoiceSpeed: (value: VoiceSpeed) => void;
  simpleNav: boolean;
  setSimpleNav: (value: boolean) => void;
};

export const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

export function useAccessibility(): AccessibilityContextValue {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error('useAccessibility must be used within an AccessibilityProvider');
  }
  return context;
}

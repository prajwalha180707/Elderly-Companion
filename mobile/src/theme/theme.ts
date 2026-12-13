/**
 * Centralized theme tokens for the mobile application.
 *
 * A screen never hardcodes a colour: it reads the semantic tokens from
 * `useTheme()`. Swapping `THEME_PALETTES[theme]` therefore repaints the whole
 * application, and `dimSurfaces()` applies the interface-brightness preference
 * to surfaces only (never the whole screen) so text stays readable.
 */

export const THEMES = [
  'teal_sage',
  'ocean_blue',
  'warm_sand',
  'forest_green',
  'black_white',
  'lavender_calm',
] as const;
export type Theme = (typeof THEMES)[number];

/** Teal & Sage is the official Elderly Companion brand theme. */
export const DEFAULT_THEME: Theme = 'teal_sage';

export const THEME_ORDER: readonly Theme[] = THEMES;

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

/** Maximum surface darkening at the lowest brightness setting. */
const MAX_SURFACE_DIM = 25;

export interface Palette {
  /** Page background. */
  bg: string;
  /** Cards, headers and the navigation bar. */
  surface: string;
  /** Soft brand tint used for selected states and info panels. */
  soft: string;
  /** Secondary sage accent. */
  sage: string;
  /** Primary readable text colour. */
  text: string;
  /** Secondary text colour for descriptions and hints. */
  muted: string;
  /** Primary action colour. */
  primary: string;
  /** Darker brand shade for pressed accents and borders. */
  primaryDeep: string;
  /** Text drawn on top of `primary`. */
  primaryText: string;
  border: string;
  danger: string;
  dangerText: string;
  success: string;
  warning: string;
}

/**
 * The six selectable themes. Each keeps a dark text colour on a light surface
 * so readable contrast is preserved; Teal & Sage uses the official brand
 * values (primary #287D78, deep #205D59, soft sage #E8F3EF, background #F5F7F5).
 * Black & White is deliberately monochrome for people who prefer no colour.
 */
export const THEME_PALETTES: Record<Theme, Palette> = {
  teal_sage: {
    bg: '#F5F7F5',
    surface: '#FFFFFF',
    soft: '#E8F3EF',
    sage: '#A9C9B5',
    text: '#26332D',
    muted: '#44544C',
    primary: '#287D78',
    primaryDeep: '#205D59',
    primaryText: '#FFFFFF',
    border: '#93AAA1',
    danger: '#B42318',
    dangerText: '#FFFFFF',
    success: '#1E6B4F',
    warning: '#8A5A00',
  },
  ocean_blue: {
    bg: '#F4F8FB',
    surface: '#FFFFFF',
    soft: '#E6F0F8',
    sage: '#AFC9DD',
    text: '#22323D',
    muted: '#455868',
    primary: '#1E5E8C',
    primaryDeep: '#143F61',
    primaryText: '#FFFFFF',
    border: '#90A9BC',
    danger: '#B42318',
    dangerText: '#FFFFFF',
    success: '#1E6B4F',
    warning: '#8A5A00',
  },
  warm_sand: {
    bg: '#FBF7F1',
    surface: '#FFFFFF',
    soft: '#F6EEE4',
    sage: '#DCC6AC',
    text: '#3A2F26',
    muted: '#5D4E42',
    primary: '#9A5A24',
    primaryDeep: '#6E3F16',
    primaryText: '#FFFFFF',
    border: '#C3AC94',
    danger: '#B42318',
    dangerText: '#FFFFFF',
    success: '#3F6B3A',
    warning: '#8A5A00',
  },
  forest_green: {
    bg: '#F4F8F4',
    surface: '#FFFFFF',
    soft: '#E7F1E8',
    sage: '#B6D2BA',
    text: '#233026',
    muted: '#435548',
    primary: '#2E6B3E',
    primaryDeep: '#1F4B2B',
    primaryText: '#FFFFFF',
    border: '#8FAB94',
    danger: '#B42318',
    dangerText: '#FFFFFF',
    success: '#1E6B4F',
    warning: '#8A5A00',
  },
  black_white: {
    bg: '#FFFFFF',
    surface: '#FFFFFF',
    soft: '#F2F2F2',
    sage: '#000000',
    text: '#000000',
    muted: '#1F1F1F',
    primary: '#000000',
    primaryDeep: '#000000',
    primaryText: '#FFFFFF',
    border: '#000000',
    danger: '#000000',
    dangerText: '#FFFFFF',
    success: '#000000',
    warning: '#000000',
  },
  lavender_calm: {
    bg: '#F7F5FB',
    surface: '#FFFFFF',
    soft: '#EFEAF8',
    sage: '#C5B8DA',
    text: '#2B2436',
    muted: '#50465F',
    primary: '#5F4F8A',
    primaryDeep: '#493B6E',
    primaryText: '#FFFFFF',
    border: '#A798BF',
    danger: '#B42318',
    dangerText: '#FFFFFF',
    success: '#1E6B4F',
    warning: '#8A5A00',
  },
};

/**
 * High-contrast palette. It replaces every surface with black/white and uses
 * yellow for primary actions, and works on top of any selected theme.
 */
export const HIGH_CONTRAST_PALETTE: Palette = {
  bg: '#000000',
  surface: '#000000',
  soft: '#000000',
  sage: '#FFFFFF',
  text: '#FFFFFF',
  muted: '#FFFFFF',
  primary: '#FFD400',
  primaryDeep: '#FFD400',
  primaryText: '#000000',
  border: '#FFFFFF',
  danger: '#FFD400',
  dangerText: '#000000',
  success: '#FFD400',
  warning: '#FFD400',
};

function mixTowardBlack(hex: string, keep: number): string {
  const value = hex.replace('#', '');
  const toHex = (channel: number) => Math.round(channel * keep).toString(16).padStart(2, '0');
  return `#${toHex(parseInt(value.slice(0, 2), 16))}${toHex(parseInt(value.slice(2, 4), 16))}${toHex(parseInt(value.slice(4, 6), 16))}`;
}

/**
 * Apply the interface-brightness preference to *surfaces only*.
 *
 * Text, button and border colours keep their full value, so lowering the
 * brightness darkens the interface without fading or hiding the content.
 */
export function dimSurfaces(palette: Palette, brightness: number): Palette {
  const dim = ((BRIGHTNESS_MAX - brightness) / (BRIGHTNESS_MAX - BRIGHTNESS_MIN)) * MAX_SURFACE_DIM;
  const keep = 1 - Math.max(0, Math.min(MAX_SURFACE_DIM, dim)) / 100;
  if (keep >= 1) {
    return palette;
  }
  return {
    ...palette,
    bg: mixTowardBlack(palette.bg, keep),
    surface: mixTowardBlack(palette.surface, keep),
    soft: mixTowardBlack(palette.soft, keep),
    sage: mixTowardBlack(palette.sage, keep),
  };
}

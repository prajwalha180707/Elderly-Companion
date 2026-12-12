import { useSettings } from '../context/SettingsContext';
import { HIGH_CONTRAST_PALETTE, THEME_PALETTES, dimSurfaces } from './theme';

/**
 * Resolve the active theme, brightness and text scale for a screen.
 *
 * `colors` already includes the interface-brightness preference, so components
 * only ever read semantic tokens. `fs(size)` scales a base font size by the
 * text-size percentage so the whole interface grows or shrinks together.
 */
export function useTheme() {
  const { settings } = useSettings();
  const base = settings.highContrast
    ? HIGH_CONTRAST_PALETTE
    : THEME_PALETTES[settings.theme];
  const colors = dimSurfaces(base, settings.brightness);
  const scale = settings.textScale / 100;
  const fs = (size: number) => Math.round(size * scale);
  return {
    colors,
    scale,
    fs,
    highContrast: settings.highContrast,
    theme: settings.theme,
  };
}

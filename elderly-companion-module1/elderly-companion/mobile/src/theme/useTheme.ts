import { useSettings } from '../context/SettingsContext';
import { PALETTES, TEXT_SCALE } from './theme';

export function useTheme() {
  const { settings } = useSettings();
  const colors = settings.highContrast ? PALETTES.contrast : PALETTES.normal;
  const scale = TEXT_SCALE[settings.textSize];
  const fs = (size: number) => Math.round(size * scale);
  return { colors, scale, fs, highContrast: settings.highContrast };
}

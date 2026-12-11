export const TEXT_SCALE = { standard: 1, large: 1.25, xl: 1.5 } as const;

export const PALETTES = {
  normal: {
    bg: '#FAF8F3',
    surface: '#FFFFFF',
    text: '#1A1A1A',
    muted: '#444444',
    primary: '#1F4E8C',
    primaryText: '#FFFFFF',
    border: '#6B7688',
  },
  contrast: {
    bg: '#000000',
    surface: '#000000',
    text: '#FFFFFF',
    muted: '#FFFFFF',
    primary: '#FFD400',
    primaryText: '#000000',
    border: '#FFFFFF',
  },
} as const;

import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from './AppText';
import { BigButton } from './BigButton';
import { PercentSlider } from './PercentSlider';
import { SettingsCard } from './SettingsCard';
import { useAccount } from '../context/AccountContext';
import { useSettings, type Lang, type Theme } from '../context/SettingsContext';
import { updatePreferences } from '../services/account';
import { useTheme } from '../theme/useTheme';
import {
  BRIGHTNESS_MAX,
  BRIGHTNESS_MIN,
  BRIGHTNESS_STEP,
  DEFAULT_THEME,
  TEXT_SCALE_DEFAULT,
  TEXT_SCALE_MAX,
  TEXT_SCALE_MIN,
  TEXT_SCALE_STEP,
  THEME_ORDER,
  THEME_PALETTES,
} from '../theme/theme';

const LANGS: readonly { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'kn', label: 'ಕನ್ನಡ' },
];

const THEME_LABEL_KEYS: Record<Theme, string> = {
  teal_sage: 'themeTealSage',
  ocean_blue: 'themeOceanBlue',
  warm_sand: 'themeWarmSand',
  forest_green: 'themeForestGreen',
  black_white: 'themeBlackWhite',
  lavender_calm: 'themeLavenderCalm',
};

function ThemeOption({
  theme,
  label,
  selected,
  isDefault,
  defaultLabel,
  onPress,
}: {
  theme: Theme;
  label: string;
  selected: boolean;
  isDefault: boolean;
  defaultLabel: string;
  onPress: () => void;
}) {
  const { colors, fs } = useTheme();
  const palette = THEME_PALETTES[theme];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={[
        styles.themeOption,
        {
          borderWidth: selected ? 4 : 2,
          borderColor: selected ? colors.primary : colors.border,
          backgroundColor: selected ? colors.soft : colors.surface,
        },
      ]}
    >
      <View
        style={[
          styles.swatch,
          { backgroundColor: palette.soft, borderColor: colors.border },
        ]}
      >
        <View style={[styles.swatchDot, { backgroundColor: palette.primary }]} />
      </View>
      <View style={styles.themeText}>
        <AppText variant="label" style={{ fontSize: fs(18) }}>
          {label}
        </AppText>
        {isDefault ? (
          <AppText style={{ fontSize: fs(14), color: colors.muted }}>{defaultLabel}</AppText>
        ) : null}
      </View>
      {selected ? (
        <AppText variant="label" style={{ color: colors.primary }}>
          ✓
        </AppText>
      ) : null}
    </Pressable>
  );
}

export function SettingsControls() {
  const { t } = useTranslation();
  const { settings, update } = useSettings();
  const { status, updateProfile } = useAccount();
  const { colors, fs } = useTheme();
  const signedIn = status === 'authenticated';

  const selectLanguage = (language: Lang) => {
    update({ language });
    if (signedIn) {
      void updateProfile({ preferred_language: language }).catch(() => {});
    }
  };

  const selectTextScale = (textScale: number) => {
    update({ textScale });
    if (signedIn) {
      void updatePreferences({ text_scale: textScale }).catch(() => {});
    }
  };

  const selectTheme = (theme: Theme) => {
    update({ theme });
    if (signedIn) {
      void updatePreferences({ theme }).catch(() => {});
    }
  };

  const selectBrightness = (brightness: number) => {
    update({ brightness });
    if (signedIn) {
      void updatePreferences({ brightness }).catch(() => {});
    }
  };

  const selectContrast = (highContrast: boolean) => {
    update({ highContrast });
    if (signedIn) {
      void updatePreferences({ high_contrast: highContrast }).catch(() => {});
    }
  };

  return (
    <View>
      <SettingsCard title={t('language')}>
        {LANGS.map((lang) => (
          <BigButton
            key={lang.id}
            label={lang.label}
            variant="secondary"
            selected={settings.language === lang.id}
            onPress={() => selectLanguage(lang.id)}
          />
        ))}
      </SettingsCard>

      <SettingsCard title={t('textSize')} description={t('textSizeHelp')}>
        <PercentSlider
          label={t('textSize')}
          value={settings.textScale}
          min={TEXT_SCALE_MIN}
          max={TEXT_SCALE_MAX}
          step={TEXT_SCALE_STEP}
          onChange={selectTextScale}
          decreaseLabel={t('decrease')}
          increaseLabel={t('increase')}
        />
        {settings.textScale !== TEXT_SCALE_DEFAULT ? (
          <BigButton
            label={t('resetDefault')}
            variant="secondary"
            icon="↺"
            onPress={() => selectTextScale(TEXT_SCALE_DEFAULT)}
          />
        ) : null}
      </SettingsCard>

      <SettingsCard title={t('contrast')}>
        <BigButton
          label={t('contrastStandard')}
          variant="secondary"
          selected={!settings.highContrast}
          onPress={() => selectContrast(false)}
        />
        <BigButton
          label={t('contrastHigh')}
          variant="secondary"
          selected={settings.highContrast}
          onPress={() => selectContrast(true)}
        />
      </SettingsCard>

      <SettingsCard title={t('themeTitle')} description={t('themeHelp')}>
        <View accessibilityRole="radiogroup">
          {THEME_ORDER.map((theme) => (
            <ThemeOption
              key={theme}
              theme={theme}
              label={t(THEME_LABEL_KEYS[theme])}
              selected={settings.theme === theme}
              isDefault={theme === DEFAULT_THEME}
              defaultLabel={t('themeDefault')}
              onPress={() => selectTheme(theme)}
            />
          ))}
        </View>
      </SettingsCard>

      <SettingsCard title={t('brightness')} description={t('brightnessHelp')}>
        <PercentSlider
          label={t('brightness')}
          value={settings.brightness}
          min={BRIGHTNESS_MIN}
          max={BRIGHTNESS_MAX}
          step={BRIGHTNESS_STEP}
          onChange={selectBrightness}
          decreaseLabel={t('decrease')}
          increaseLabel={t('increase')}
        />
      </SettingsCard>

      <AppText style={{ fontSize: fs(16), color: colors.muted }}>{t('settingsSaved')}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginVertical: 6,
  },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchDot: { width: 22, height: 22, borderRadius: 6 },
  themeText: { flex: 1, minWidth: 0 },
});

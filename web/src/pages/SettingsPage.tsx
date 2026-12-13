import { Badge } from '../components/ui/Badge';
import { ButtonLink } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ChoiceGroup } from '../components/ui/ChoiceGroup';
import { PageHeader } from '../components/ui/PageHeader';
import { RangeControl } from '../components/ui/RangeControl';
import { SettingsCard } from '../components/ui/SettingsCard';
import { ThemePicker } from '../components/ui/ThemePicker';
import {
  useAccessibility,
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
} from '../context/AccessibilityContext';
import { useLanguage } from '../context/LanguageContext';
import { updatePreferences } from '../features/account/accountApi';
import { useAccount } from '../features/account/useAccount';
import { SUPPORTED_LANGUAGES, type Language, type TranslationKey } from '../i18n';

const THEME_OPTIONS: readonly { value: Theme; labelKey: TranslationKey }[] = [
  { value: 'teal_sage', labelKey: 'settings.themeTealSage' },
  { value: 'ocean_blue', labelKey: 'settings.themeOceanBlue' },
  { value: 'warm_sand', labelKey: 'settings.themeWarmSand' },
  { value: 'forest_green', labelKey: 'settings.themeForestGreen' },
  { value: 'black_white', labelKey: 'settings.themeBlackWhite' },
  { value: 'lavender_calm', labelKey: 'settings.themeLavenderCalm' },
];

const CONTRAST_OPTIONS: readonly { value: Contrast; labelKey: TranslationKey }[] = [
  { value: 'standard', labelKey: 'settings.contrastStandard' },
  { value: 'high', labelKey: 'settings.contrastHigh' },
];

const VOICE_SPEED_OPTIONS: readonly { value: VoiceSpeed; labelKey: TranslationKey }[] = [
  { value: 'slow', labelKey: 'settings.voiceSlow' },
  { value: 'normal', labelKey: 'settings.voiceNormal' },
];

export function SettingsPage() {
  const { t, language, setLanguage } = useLanguage();
  const account = useAccount();
  const {
    textScale,
    setTextScale,
    theme,
    setTheme,
    brightness,
    setBrightness,
    contrast,
    setContrast,
    readAloud,
    setReadAloud,
    voiceSpeed,
    setVoiceSpeed,
    simpleNav,
    setSimpleNav,
  } = useAccessibility();

  const signedIn = account.status === 'authenticated';

  // Every change is applied locally at once and only mirrored to the account
  // when signed in, so the interface never waits for the network.
  function handleLanguageChange(next: Language) {
    setLanguage(next);
    if (signedIn) {
      void account.updateProfile({ preferred_language: next }).catch(() => {
        // Keep the local selection if the network is temporarily unavailable.
      });
    }
  }

  function handleTextScaleChange(next: number) {
    setTextScale(next);
    if (signedIn) {
      void updatePreferences({ text_scale: next }).catch(() => {});
    }
  }

  function handleThemeChange(next: Theme) {
    setTheme(next);
    if (signedIn) {
      void updatePreferences({ theme: next }).catch(() => {});
    }
  }

  function handleBrightnessChange(next: number) {
    setBrightness(next);
    if (signedIn) {
      void updatePreferences({ brightness: next }).catch(() => {});
    }
  }

  function handleContrastChange(next: Contrast) {
    setContrast(next);
    if (signedIn) {
      void updatePreferences({ high_contrast: next === 'high' }).catch(() => {});
    }
  }

  function handleReadAloudChange(next: boolean) {
    setReadAloud(next);
    if (signedIn) {
      void updatePreferences({ read_aloud: next }).catch(() => {});
    }
  }

  function handleVoiceSpeedChange(next: VoiceSpeed) {
    setVoiceSpeed(next);
    if (signedIn) {
      void updatePreferences({ speech_speed: next === 'slow' ? 0.75 : 1.0 }).catch(
        () => {},
      );
    }
  }

  function handleSimpleNavChange(next: boolean) {
    setSimpleNav(next);
    if (signedIn) {
      void updatePreferences({ simplified_navigation: next }).catch(() => {});
    }
  }

  return (
    <>
      <PageHeader
        title={t('nav.settings')}
        description={t('settings.intro')}
        eyebrow={signedIn ? t('settings.syncedAccountNote') : t('common.savedOnDevice')}
      />

      <div className="grid max-w-5xl gap-6 lg:grid-cols-2">
        <SettingsCard
          className="lg:col-span-2"
          title={t('settings.language')}
          description={t('settings.languageHelp')}
        >
          <ChoiceGroup
            label={t('settings.language')}
            value={language}
            options={SUPPORTED_LANGUAGES.map((item) => ({
              value: item.code,
              label: item.label,
            }))}
            onChange={handleLanguageChange}
          />
        </SettingsCard>

        <SettingsCard title={t('settings.textSize')} description={t('settings.textSizeHelp')}>
          <RangeControl
            label={t('settings.textSize')}
            value={textScale}
            min={TEXT_SCALE_MIN}
            max={TEXT_SCALE_MAX}
            step={TEXT_SCALE_STEP}
            defaultValue={TEXT_SCALE_DEFAULT}
            onChange={handleTextScaleChange}
            onReset={() => handleTextScaleChange(TEXT_SCALE_DEFAULT)}
            resetLabel={t('settings.resetDefault')}
          />
        </SettingsCard>

        <SettingsCard title={t('settings.contrast')} description={t('settings.contrastHelp')}>
          <ChoiceGroup
            label={t('settings.contrast')}
            value={contrast}
            options={CONTRAST_OPTIONS.map((item) => ({
              value: item.value,
              label: t(item.labelKey),
            }))}
            onChange={handleContrastChange}
          />
        </SettingsCard>

        <SettingsCard title={t('settings.theme')} description={t('settings.themeHelp')}>
          <ThemePicker
            label={t('settings.theme')}
            value={theme}
            options={THEME_OPTIONS.map((item) => ({
              value: item.value,
              label: t(item.labelKey),
              isDefault: item.value === 'teal_sage',
            }))}
            onChange={handleThemeChange}
            selectedLabel={t('settings.themeSelected')}
            defaultLabel={t('settings.themeDefault')}
          />
        </SettingsCard>

        <SettingsCard
          title={t('settings.brightness')}
          description={t('settings.brightnessHelp')}
        >
          <RangeControl
            label={t('settings.brightness')}
            value={brightness}
            min={BRIGHTNESS_MIN}
            max={BRIGHTNESS_MAX}
            step={BRIGHTNESS_STEP}
            defaultValue={BRIGHTNESS_DEFAULT}
            onChange={handleBrightnessChange}
            onReset={() => handleBrightnessChange(BRIGHTNESS_DEFAULT)}
            resetLabel={t('settings.resetDefault')}
          />
        </SettingsCard>

        <SettingsCard title={t('settings.voiceTitle')} description={t('settings.voiceHelp')}>
          <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-control border-2 border-line-strong bg-surface px-4 py-3 text-base font-semibold text-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus">
            <input
              type="checkbox"
              checked={readAloud}
              onChange={(event) => handleReadAloudChange(event.target.checked)}
              className="h-6 w-6 shrink-0 accent-brand"
            />
            <span>
              {t('settings.readAloud')}
              <span className="mt-1 block text-sm font-normal text-muted">
                {t('settings.readAloudHelp')}
              </span>
            </span>
          </label>

          <h3 className="mt-5 text-base font-bold text-ink">{t('settings.voiceSpeed')}</h3>
          <ChoiceGroup
            className="mt-2"
            label={t('settings.voiceSpeed')}
            value={voiceSpeed}
            options={VOICE_SPEED_OPTIONS.map((item) => ({
              value: item.value,
              label: t(item.labelKey),
            }))}
            onChange={handleVoiceSpeedChange}
          />

          <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-muted">
            <Badge tone="warning">{t('common.notConnected')}</Badge>
            <span>{t('settings.voiceNote')}</span>
          </p>
        </SettingsCard>

        <SettingsCard title={t('settings.navigationTitle')}>
          <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-control border-2 border-line-strong bg-surface px-4 py-3 text-base font-semibold text-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus">
            <input
              type="checkbox"
              checked={simpleNav}
              onChange={(event) => handleSimpleNavChange(event.target.checked)}
              className="h-6 w-6 shrink-0 accent-brand"
            />
            <span>
              {t('settings.simpleNav')}
              <span className="mt-1 block text-sm font-normal text-muted">
                {t('settings.simpleNavHelp')}
              </span>
            </span>
          </label>

          <div className="mt-4 rounded-control border border-line bg-surface-muted p-4">
            <p className="text-base font-semibold text-ink">
              {simpleNav ? t('settings.simpleNav') : t('settings.navigationTitle')}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              {t('settings.voiceNote')}
            </p>
          </div>
        </SettingsCard>

        <div className="lg:col-span-2">
          <Card
            headingLevel={2}
            title={t('settings.accountTitle')}
            footer={
              <ButtonLink to="/profile" variant="secondary">
                {t('settings.viewProfile')}
              </ButtonLink>
            }
          >
            {t('settings.accountText')}
          </Card>
        </div>

        <SettingsCard title={t('settings.privacyTitle')}>
          {t('settings.privacyText')}
        </SettingsCard>

        <SettingsCard title={t('settings.notificationsTitle')}>
          {t('settings.notificationsText')}
        </SettingsCard>

        <p className="text-base text-muted lg:col-span-2" aria-live="polite">
          {t('settings.savedNote')}
        </p>
      </div>
    </>
  );
}

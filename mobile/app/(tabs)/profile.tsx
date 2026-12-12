import React, { useEffect, useState } from 'react';
import { ActivityIndicator, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppText } from '../../src/components/AppText';
import { BigButton } from '../../src/components/BigButton';
import { Screen } from '../../src/components/Screen';
import { useAccount } from '../../src/context/AccountContext';
import { useSettings, type Lang } from '../../src/context/SettingsContext';
import {
  authErrorKey,
  isValidDateOfBirth,
  isValidPhone,
  type Gender,
} from '../../src/services/account';
import { useTheme } from '../../src/theme/useTheme';

const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  hi: 'हिन्दी',
  kn: 'ಕನ್ನಡ',
};

const LANGS: readonly { id: Lang; label: string }[] = [
  { id: 'kn', label: 'ಕನ್ನಡ' },
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
];

const THEME_LABEL_KEYS: Record<string, string> = {
  teal_sage: 'themeTealSage',
  ocean_blue: 'themeOceanBlue',
  warm_sand: 'themeWarmSand',
  forest_green: 'themeForestGreen',
};

const GENDERS: readonly { value: Gender; labelKey: string }[] = [
  { value: 'female', labelKey: 'profile.genderFemale' },
  { value: 'male', labelKey: 'profile.genderMale' },
  { value: 'other', labelKey: 'profile.genderOther' },
  { value: 'prefer_not_to_say', labelKey: 'profile.genderPreferNot' },
];

export default function Profile() {
  const { t } = useTranslation();
  const { settings } = useSettings();
  const { status, profile, updateProfile, signOut } = useAccount();
  const { colors, fs } = useTheme();
  const router = useRouter();

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<Lang>(settings.language);
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<Gender | ''>('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name);
    if (
      profile.preferred_language === 'en' ||
      profile.preferred_language === 'hi' ||
      profile.preferred_language === 'kn'
    ) {
      setPreferredLanguage(profile.preferred_language);
    }
    setDateOfBirth(profile.date_of_birth ?? '');
    setGender((profile.gender as Gender | null) ?? '');
    setPhone(profile.phone ?? '');
  }, [profile]);

  const inputStyle = {
    minHeight: 56,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: fs(18),
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 6,
  };

  const resetFormFromProfile = () => {
    if (!profile) return;
    setFullName(profile.full_name);
    if (
      profile.preferred_language === 'en' ||
      profile.preferred_language === 'hi' ||
      profile.preferred_language === 'kn'
    ) {
      setPreferredLanguage(profile.preferred_language);
    }
    setDateOfBirth(profile.date_of_birth ?? '');
    setGender((profile.gender as Gender | null) ?? '');
    setPhone(profile.phone ?? '');
  };

  const handleSave = async () => {
    setError(null);
    setSaved(false);

    if (fullName.trim().length < 2) {
      setError(t('profile.errorName'));
      return;
    }
    if (!isValidDateOfBirth(dateOfBirth)) {
      setError(t('profile.errorDob'));
      return;
    }
    if (!isValidPhone(phone)) {
      setError(t('profile.errorPhone'));
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        full_name: fullName.trim(),
        preferred_language: preferredLanguage,
        date_of_birth: dateOfBirth.trim() === '' ? null : dateOfBirth.trim(),
        gender: gender === '' ? null : gender,
        phone: phone.trim() === '' ? null : phone.trim(),
      });
      setSaved(true);
      setEditing(false);
    } catch (saveError) {
      setError(t(authErrorKey(saveError)));
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    setEditing(false);
    setSaved(false);
    setError(null);
    await signOut();
  };

  const isGuest = status === 'guest';
  const isLoading = status === 'loading';
  const notAdded = t('profile.notAdded');
  const genderLabel = profile?.gender
    ? t(GENDERS.find((item) => item.value === profile.gender)?.labelKey ?? 'profile.notAdded')
    : notAdded;

  return (
    <Screen>
      <AppText variant="title">{t('profile.title')}</AppText>
      <AppText style={{ marginTop: 8, marginBottom: 16 }}>{t('profile.intro')}</AppText>

      {isLoading ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 16 }}>
          <ActivityIndicator color={colors.primary} />
          <AppText>{t('profile.loading')}</AppText>
        </View>
      ) : isGuest ? (
        <View
          style={{
            borderWidth: 2,
            borderColor: colors.border,
            borderRadius: 16,
            padding: 16,
            backgroundColor: colors.soft,
            marginBottom: 20,
          }}
        >
          <AppText variant="label" style={{ color: colors.primary }}>
            {t('profile.guestBadge')}
          </AppText>
          <AppText variant="title" style={{ fontSize: fs(22), marginTop: 6 }}>
            {t('profile.nameGuest')}
          </AppText>
          <AppText style={{ marginTop: 6 }}>{t('profile.guest')}</AppText>
          <View style={{ marginTop: 10 }}>
            <BigButton label={t('auth.signIn')} onPress={() => router.push('/signin')} />
            <BigButton
              label={t('auth.createAccount')}
              variant="secondary"
              onPress={() => router.push('/register')}
            />
          </View>
        </View>
      ) : (
        <>
          <View
            style={{
              borderWidth: 2,
              borderColor: colors.primary,
              borderRadius: 16,
              padding: 16,
              backgroundColor: colors.soft,
              marginBottom: 16,
            }}
          >
            <AppText variant="label" style={{ color: colors.primary }}>
              {t('profile.signedInBadge')}
            </AppText>
            <AppText variant="title" style={{ fontSize: fs(24), marginTop: 4 }}>
              {profile?.full_name}
            </AppText>
            <AppText style={{ marginTop: 4, color: colors.muted }}>{profile?.email}</AppText>
            <View style={{ marginTop: 10 }}>
              <BigButton
                label={editing ? t('profile.cancelEdit') : t('profile.editOpen')}
                variant={editing ? 'secondary' : 'primary'}
                onPress={() => {
                  setError(null);
                  setSaved(false);
                  if (editing) {
                    resetFormFromProfile();
                  }
                  setEditing((current) => !current);
                }}
              />
            </View>
          </View>

          {saved ? (
            <View
              accessibilityRole="summary"
              style={{
                borderWidth: 2,
                borderColor: colors.success,
                borderRadius: 14,
                padding: 14,
                backgroundColor: colors.surface,
                marginBottom: 16,
              }}
            >
              <AppText variant="label" style={{ color: colors.success }}>
                {t('profile.savedTitle')}
              </AppText>
              <AppText style={{ marginTop: 4 }}>{t('profile.savedText')}</AppText>
            </View>
          ) : null}

          {editing ? (
            <View
              style={{
                borderWidth: 2,
                borderColor: colors.border,
                borderRadius: 16,
                padding: 16,
                backgroundColor: colors.surface,
                marginBottom: 20,
              }}
            >
              <AppText variant="label">{t('profile.editTitle')}</AppText>
              <AppText style={{ marginTop: 4, color: colors.muted }}>
                {t('profile.editText')}
              </AppText>

              {error ? (
                <View
                  accessibilityRole="alert"
                  style={{
                    marginTop: 12,
                    borderWidth: 2,
                    borderColor: colors.danger,
                    borderRadius: 12,
                    padding: 12,
                    backgroundColor: colors.surface,
                  }}
                >
                  <AppText style={{ color: colors.danger }}>{error}</AppText>
                </View>
              ) : null}

              <AppText variant="label" style={{ marginTop: 14 }}>
                {t('profile.name')}
              </AppText>
              <TextInput
                accessibilityLabel={t('profile.name')}
                value={fullName}
                onChangeText={setFullName}
                maxLength={120}
                style={inputStyle}
              />

              <AppText variant="label" style={{ marginTop: 14 }}>
                {t('profile.preferredLanguage')}
              </AppText>
              {LANGS.map((lang) => (
                <BigButton
                  key={lang.id}
                  label={lang.label}
                  variant="secondary"
                  selected={preferredLanguage === lang.id}
                  onPress={() => setPreferredLanguage(lang.id)}
                />
              ))}

              <AppText variant="label" style={{ marginTop: 14 }}>
                {t('profile.dateOfBirth')}
              </AppText>
              <AppText style={{ marginTop: 2, color: colors.muted }}>
                {t('profile.dateOfBirthHelp')}
              </AppText>
              <TextInput
                accessibilityLabel={t('profile.dateOfBirth')}
                value={dateOfBirth}
                onChangeText={setDateOfBirth}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.muted}
                keyboardType="numbers-and-punctuation"
                maxLength={10}
                style={inputStyle}
              />

              <AppText variant="label" style={{ marginTop: 14 }}>
                {t('profile.gender')}
              </AppText>
              {GENDERS.map((item) => (
                <BigButton
                  key={item.value}
                  label={t(item.labelKey)}
                  variant="secondary"
                  selected={gender === item.value}
                  onPress={() =>
                    setGender((current) => (current === item.value ? '' : item.value))
                  }
                />
              ))}

              <AppText variant="label" style={{ marginTop: 14 }}>
                {t('profile.phone')}
              </AppText>
              <AppText style={{ marginTop: 2, color: colors.muted }}>
                {t('profile.phoneHelp')}
              </AppText>
              <TextInput
                accessibilityLabel={t('profile.phone')}
                value={phone}
                onChangeText={setPhone}
                placeholder="+91 98765 43210"
                placeholderTextColor={colors.muted}
                keyboardType="phone-pad"
                maxLength={20}
                style={inputStyle}
              />

              <View style={{ marginTop: 14 }}>
                <BigButton
                  label={saving ? t('profile.saving') : t('profile.save')}
                  icon="✓"
                  disabled={saving}
                  onPress={() => {
                    void handleSave();
                  }}
                />
                <BigButton
                  label={t('profile.cancelEdit')}
                  variant="secondary"
                  disabled={saving}
                  onPress={() => {
                    setEditing(false);
                    setError(null);
                    resetFormFromProfile();
                  }}
                />
              </View>
            </View>
          ) : (
            <View
              style={{
                borderWidth: 2,
                borderColor: colors.border,
                borderRadius: 16,
                padding: 16,
                backgroundColor: colors.surface,
                marginBottom: 20,
              }}
            >
              <AppText variant="label">{t('profile.name')}</AppText>
              <AppText style={{ marginTop: 2, marginBottom: 14 }}>
                {profile?.full_name ?? notAdded}
              </AppText>

              <AppText variant="label">{t('profile.email')}</AppText>
              <AppText style={{ marginTop: 2, marginBottom: 14 }}>
                {profile?.email ?? notAdded}
              </AppText>

              <AppText variant="label">{t('profile.dateOfBirth')}</AppText>
              <AppText style={{ marginTop: 2, marginBottom: 14 }}>
                {profile?.date_of_birth ?? notAdded}
              </AppText>

              <AppText variant="label">{t('profile.age')}</AppText>
              <AppText style={{ marginTop: 2, marginBottom: 14 }}>
                {profile?.age != null
                  ? t('profile.ageValue', { count: profile.age })
                  : notAdded}
              </AppText>

              <AppText variant="label">{t('profile.gender')}</AppText>
              <AppText style={{ marginTop: 2, marginBottom: 14 }}>{genderLabel}</AppText>

              <AppText variant="label">{t('profile.phone')}</AppText>
              <AppText style={{ marginTop: 2 }}>{profile?.phone ?? notAdded}</AppText>
            </View>
          )}
        </>
      )}

      <AppText variant="label">{t('language')}</AppText>
      <AppText style={{ marginTop: 4, marginBottom: 16 }}>
        {LANGUAGE_LABELS[settings.language]}
      </AppText>

      <AppText variant="label">{t('textSize')}</AppText>
      <AppText style={{ marginTop: 4, marginBottom: 16 }}>{settings.textScale}%</AppText>

      <AppText variant="label">{t('theme')}</AppText>
      <AppText style={{ marginTop: 4, marginBottom: 16 }}>
        {t(THEME_LABEL_KEYS[settings.theme] ?? 'themeTealSage')}
      </AppText>

      <AppText variant="label">{t('brightness')}</AppText>
      <AppText style={{ marginTop: 4, marginBottom: 16 }}>{settings.brightness}%</AppText>

      <AppText variant="label">{t('contrast')}</AppText>
      <AppText style={{ marginTop: 4, marginBottom: 16 }}>
        {settings.highContrast ? t('contrastHigh') : t('contrastStandard')}
      </AppText>

      <AppText
        style={{
          marginTop: 4,
          padding: 14,
          borderWidth: 2,
          borderColor: colors.border,
          borderRadius: 12,
          backgroundColor: colors.surface,
        }}
      >
        {t('profile.privacy')}
      </AppText>
      <AppText style={{ marginTop: 10 }}>{t('profile.settingsHint')}</AppText>
      <BigButton
        label={t('profile.openSettings')}
        icon="⚙️"
        variant="secondary"
        onPress={() => router.navigate('/(tabs)/settings')}
      />

      {!isGuest && !isLoading ? (
        <View style={{ marginTop: 12 }}>
          <BigButton
            label={t('profile.signOut')}
            variant="secondary"
            onPress={() => {
              void handleSignOut();
            }}
          />
        </View>
      ) : null}
    </Screen>
  );
}

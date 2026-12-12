import React, { useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppText } from '../src/components/AppText';
import { BigButton } from '../src/components/BigButton';
import { Screen } from '../src/components/Screen';
import { useAccount } from '../src/context/AccountContext';
import { useSettings, type Lang } from '../src/context/SettingsContext';
import {
  authErrorKey,
  isStrongPassword,
  isValidEmail,
  isValidPassword,
} from '../src/services/account';
import { useTheme } from '../src/theme/useTheme';

const LANGS: readonly { id: Lang; label: string }[] = [
  { id: 'kn', label: 'ಕನ್ನಡ' },
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
];

export default function RegisterScreen() {
  const { t } = useTranslation();
  const { colors, fs } = useTheme();
  const { settings, update: updateSettings } = useSettings();
  const { register } = useAccount();
  const router = useRouter();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const inputStyle = (hasError: boolean) => ({
    minHeight: 56,
    borderWidth: 2,
    borderColor: hasError ? colors.danger : colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: fs(18),
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 8,
  });

  const clearFieldError = (field: string) => {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError(null);
  };

  const handleSubmit = async () => {
    const nextErrors: Record<string, string> = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      nextErrors.fullName = trimmedName ? t('profile.errorName') : t('auth.errorRequired');
    }

    if (!trimmedEmail) {
      nextErrors.email = t('auth.errorRequired');
    } else if (!isValidEmail(trimmedEmail)) {
      nextErrors.email = t('auth.errorEmail');
    }

    if (!password) {
      nextErrors.password = t('auth.errorRequired');
    } else if (!isValidPassword(password)) {
      nextErrors.password = t('auth.errorPasswordShort');
    } else if (!isStrongPassword(password)) {
      nextErrors.password = t('auth.errorPasswordStrength');
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = t('auth.errorRequired');
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = t('auth.errorPasswordMatch');
    }

    if (!consent) {
      nextErrors.consent = t('auth.errorConsent');
    }

    setErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: trimmedName,
        email: trimmedEmail,
        password,
        language: settings.language,
      });
      setPassword('');
      setConfirmPassword('');
      router.replace('/(tabs)/profile');
    } catch (error) {
      setFormError(t(authErrorKey(error)));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen keyboardAware>
      <BigButton
        label={t('auth.back')}
        icon="←"
        variant="secondary"
        onPress={() => router.back()}
      />

      <AppText variant="title" style={{ marginTop: 10 }}>
        {t('auth.registerTitle')}
      </AppText>
      <AppText style={{ marginTop: 6, color: colors.muted }}>
        {t('auth.registerIntro')}
      </AppText>

      {formError ? (
        <View
          accessibilityRole="alert"
          style={{
            marginTop: 16,
            borderWidth: 2,
            borderColor: colors.danger,
            borderRadius: 14,
            padding: 14,
            backgroundColor: colors.surface,
          }}
        >
          <AppText variant="label" style={{ color: colors.danger }}>
            {t('auth.errorTitle')}
          </AppText>
          <AppText style={{ marginTop: 4 }}>{formError}</AppText>
        </View>
      ) : null}

      <AppText variant="label" style={{ marginTop: 18 }}>
        {t('auth.fullName')}
      </AppText>
      <TextInput
        accessibilityLabel={t('auth.fullName')}
        value={fullName}
        onChangeText={(value) => {
          setFullName(value);
          clearFieldError('fullName');
        }}
        placeholder={t('auth.fullName')}
        placeholderTextColor={colors.muted}
        autoComplete="name"
        returnKeyType="next"
        maxLength={120}
        style={inputStyle(Boolean(errors.fullName))}
      />
      {errors.fullName ? (
        <AppText style={{ marginTop: 4, color: colors.danger }}>{errors.fullName}</AppText>
      ) : null}

      <AppText variant="label" style={{ marginTop: 16 }}>
        {t('auth.email')}
      </AppText>
      <TextInput
        accessibilityLabel={t('auth.email')}
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          clearFieldError('email');
        }}
        placeholder={t('auth.emailHelp')}
        placeholderTextColor={colors.muted}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        returnKeyType="next"
        style={inputStyle(Boolean(errors.email))}
      />
      {errors.email ? (
        <AppText style={{ marginTop: 4, color: colors.danger }}>{errors.email}</AppText>
      ) : null}

      <AppText variant="label" style={{ marginTop: 16 }}>
        {t('auth.password')}
      </AppText>
      <TextInput
        accessibilityLabel={t('auth.password')}
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          clearFieldError('password');
        }}
        placeholder={t('auth.passwordHelp')}
        placeholderTextColor={colors.muted}
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        autoCorrect={false}
        style={inputStyle(Boolean(errors.password))}
      />
      {errors.password ? (
        <AppText style={{ marginTop: 4, color: colors.danger }}>{errors.password}</AppText>
      ) : null}

      <AppText variant="label" style={{ marginTop: 16 }}>
        {t('auth.confirmPassword')}
      </AppText>
      <TextInput
        accessibilityLabel={t('auth.confirmPassword')}
        value={confirmPassword}
        onChangeText={(value) => {
          setConfirmPassword(value);
          clearFieldError('confirmPassword');
        }}
        placeholder={t('auth.confirmPassword')}
        placeholderTextColor={colors.muted}
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        autoCorrect={false}
        style={inputStyle(Boolean(errors.confirmPassword))}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: showPassword }}
        onPress={() => setShowPassword((current) => !current)}
        style={{ minHeight: 48, justifyContent: 'center', marginTop: 4, paddingVertical: 4 }}
      >
        <AppText variant="label" style={{ color: colors.primary, textDecorationLine: 'underline' }}>
          {showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
        </AppText>
      </Pressable>
      {errors.confirmPassword ? (
        <AppText style={{ marginTop: 4, color: colors.danger }}>
          {errors.confirmPassword}
        </AppText>
      ) : null}

      <AppText variant="label" style={{ marginTop: 16 }}>
        {t('auth.preferredLanguage')}
      </AppText>
      {LANGS.map((lang) => (
        <BigButton
          key={lang.id}
          label={lang.label}
          variant="secondary"
          selected={settings.language === lang.id}
          onPress={() => updateSettings({ language: lang.id })}
        />
      ))}

      <View
        style={{
          marginTop: 18,
          borderWidth: 2,
          borderColor: errors.consent ? colors.danger : colors.border,
          borderRadius: 14,
          padding: 14,
          backgroundColor: colors.soft,
        }}
      >
        <AppText variant="label">{t('auth.consentTitle')}</AppText>
        <AppText style={{ marginTop: 4 }}>{t('auth.consentText')}</AppText>
        <BigButton
          label={t('auth.consentCheckbox')}
          variant="secondary"
          selected={consent}
          onPress={() => {
            setConsent((current) => !current);
            clearFieldError('consent');
          }}
        />
        {errors.consent ? (
          <AppText style={{ marginTop: 4, color: colors.danger }}>{errors.consent}</AppText>
        ) : null}
      </View>

      {submitting ? (
        <View
          accessibilityLiveRegion="polite"
          style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}
        >
          <ActivityIndicator color={colors.primary} />
          <AppText>{t('auth.creatingAccount')}</AppText>
        </View>
      ) : null}

      <View style={{ marginTop: 14 }}>
        <BigButton
          label={submitting ? t('auth.creatingAccount') : t('auth.createAccount')}
          icon="✓"
          disabled={submitting}
          onPress={() => {
            void handleSubmit();
          }}
        />
      </View>

      <View style={{ marginTop: 16 }}>
        <AppText style={{ color: colors.muted }}>{t('auth.haveAccount')}</AppText>
        <BigButton
          label={t('auth.signIn')}
          variant="secondary"
          onPress={() => router.replace('/signin')}
        />
      </View>
    </Screen>
  );
}

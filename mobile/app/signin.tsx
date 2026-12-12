import React, { useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppText } from '../src/components/AppText';
import { BigButton } from '../src/components/BigButton';
import { Screen } from '../src/components/Screen';
import { useAccount } from '../src/context/AccountContext';
import {
  authErrorKey,
  isValidEmail,
  isValidPassword,
} from '../src/services/account';
import { useTheme } from '../src/theme/useTheme';

export default function SignInScreen() {
  const { t } = useTranslation();
  const { colors, fs } = useTheme();
  const { signIn } = useAccount();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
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

  const handleSubmit = async () => {
    const trimmedEmail = email.trim();
    let nextEmailError: string | null = null;
    let nextPasswordError: string | null = null;

    if (!trimmedEmail) {
      nextEmailError = t('auth.errorRequired');
    } else if (!isValidEmail(trimmedEmail)) {
      nextEmailError = t('auth.errorEmail');
    }

    if (!password) {
      nextPasswordError = t('auth.errorRequired');
    } else if (!isValidPassword(password)) {
      nextPasswordError = t('auth.errorPasswordShort');
    }

    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setFormError(null);

    if (nextEmailError || nextPasswordError) {
      return;
    }

    setSubmitting(true);
    try {
      await signIn({ email: trimmedEmail, password });
      setPassword('');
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
        {t('auth.signInTitle')}
      </AppText>
      <AppText style={{ marginTop: 6, color: colors.muted }}>
        {t('auth.signInIntro')}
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
        {t('auth.email')}
      </AppText>
      <TextInput
        accessibilityLabel={t('auth.email')}
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          setEmailError(null);
          setFormError(null);
        }}
        placeholder={t('auth.emailHelp')}
        placeholderTextColor={colors.muted}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        returnKeyType="next"
        style={inputStyle(emailError !== null)}
      />
      {emailError ? (
        <AppText style={{ marginTop: 4, color: colors.danger }}>{emailError}</AppText>
      ) : null}

      <AppText variant="label" style={{ marginTop: 16 }}>
        {t('auth.password')}
      </AppText>
      <TextInput
        accessibilityLabel={t('auth.password')}
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          setPasswordError(null);
          setFormError(null);
        }}
        placeholder={t('auth.passwordHelp')}
        placeholderTextColor={colors.muted}
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="password"
        returnKeyType="done"
        onSubmitEditing={() => void handleSubmit()}
        style={inputStyle(passwordError !== null)}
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
      {passwordError ? (
        <AppText style={{ marginTop: 4, color: colors.danger }}>{passwordError}</AppText>
      ) : null}

      {submitting ? (
        <View
          accessibilityLiveRegion="polite"
          style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}
        >
          <ActivityIndicator color={colors.primary} />
          <AppText>{t('auth.signingIn')}</AppText>
        </View>
      ) : null}

      <View style={{ marginTop: 14 }}>
        <BigButton
          label={submitting ? t('auth.signingIn') : t('auth.signIn')}
          icon="✓"
          disabled={submitting}
          onPress={() => {
            void handleSubmit();
          }}
        />
      </View>

      <View
        style={{
          marginTop: 20,
          borderWidth: 2,
          borderColor: colors.border,
          borderRadius: 14,
          padding: 16,
          backgroundColor: colors.soft,
        }}
      >
        <AppText variant="label">{t('auth.newHere')}</AppText>
        <BigButton
          label={t('auth.createAccount')}
          variant="secondary"
          onPress={() => router.replace('/register')}
        />
      </View>
    </Screen>
  );
}

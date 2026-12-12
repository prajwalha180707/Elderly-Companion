import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/useTheme';
import { AppHeader } from './AppHeader';

export function Screen({
  children,
  header = true,
  keyboardAware = false,
}: {
  children: React.ReactNode;
  header?: boolean;
  keyboardAware?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.bg }}>
      {header ? <AppHeader /> : null}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={keyboardAware && Platform.OS === 'ios' ? 'padding' : undefined}
        enabled={keyboardAware}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, padding: 20, paddingBottom: 40 }}
          keyboardShouldPersistTaps={keyboardAware ? 'handled' : 'never'}
          keyboardDismissMode={keyboardAware ? 'on-drag' : 'none'}
          automaticallyAdjustKeyboardInsets={keyboardAware && Platform.OS === 'ios'}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

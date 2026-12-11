import React from 'react';
import { Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../src/theme/useTheme';

function NavIcon({ glyph, profile = false, highContrast = false }: {
  glyph: string;
  profile?: boolean;
  highContrast?: boolean;
}) {
  const accent = highContrast ? '#FFD400' : '#7042A0';
  return (
    <View
      style={{
        width: 42,
        height: 42,
        borderRadius: 21,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: profile ? (highContrast ? '#000000' : '#F0E7F8') : 'transparent',
        borderWidth: profile ? 2 : 0,
        borderColor: profile ? accent : 'transparent',
      }}
    >
      <Text style={{ fontSize: profile ? 30 : 24, color: profile ? accent : undefined }}>{glyph}</Text>
    </View>
  );
}

export default function TabsLayout() {
  const { t } = useTranslation();
  const { colors, fs, scale, highContrast } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: fs(14), fontWeight: '700' },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 2,
          height: 64 + (scale - 1) * 40 + insets.bottom,
          paddingBottom: insets.bottom + 4,
          paddingTop: 6,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.home'),
          tabBarAccessibilityLabel: t('tabs.home'),
          tabBarIcon: () => <NavIcon glyph="🏠" />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabs.profile'),
          tabBarAccessibilityLabel: t('tabs.profile'),
          tabBarActiveTintColor: highContrast ? colors.primary : '#7042A0',
          tabBarIcon: () => <NavIcon glyph="👤" profile highContrast={highContrast} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('tabs.settings'),
          tabBarAccessibilityLabel: t('tabs.settings'),
          tabBarIcon: () => <NavIcon glyph="⚙️" />,
        }}
      />
      <Tabs.Screen name="services" options={{ href: null }} />
      <Tabs.Screen name="learn" options={{ href: null }} />
      <Tabs.Screen name="help" options={{ href: null }} />
    </Tabs>
  );
}

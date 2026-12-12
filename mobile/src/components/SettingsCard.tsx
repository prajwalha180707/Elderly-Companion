import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { useTheme } from '../theme/useTheme';

/**
 * One card in the accessibility control centre.
 *
 * The heading sits fully inside the card border (no floating label above the
 * box) and every card shares the same padding, border and radius so the screen
 * reads as a single consistent control panel.
 */
export function SettingsCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <AppText variant="label" accessibilityRole="header">
        {title}
      </AppText>
      {description ? (
        <AppText style={[styles.description, { color: colors.muted }]}>{description}</AppText>
      ) : null}
      {children ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 2,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  description: { marginTop: 4 },
  body: { marginTop: 12 },
});

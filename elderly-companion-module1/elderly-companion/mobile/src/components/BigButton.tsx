import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { useTheme } from '../theme/useTheme';

interface Props {
  label: string;
  onPress: () => void;
  icon?: string;
  variant?: 'primary' | 'secondary';
  selected?: boolean;
  disabled?: boolean;
}

export function BigButton({ label, onPress, icon, variant = 'primary', selected, disabled }: Props) {
  const { colors } = useTheme();
  const filled = variant === 'primary' || selected;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: filled ? colors.primary : colors.surface,
          borderColor: selected ? colors.text : colors.border,
          borderWidth: selected ? 4 : 2,
          opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        },
      ]}
    >
      <View style={styles.row}>
        {icon ? <AppText variant="label" style={{ color: filled ? colors.primaryText : colors.text }}>{icon}</AppText> : null}
        <AppText
          variant="label"
          style={{ color: filled ? colors.primaryText : colors.text, flexShrink: 1, textAlign: 'center' }}
        >
          {selected ? '✓ ' : ''}
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 56, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, justifyContent: 'center', marginVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
});

import React from 'react';
import { Text, TextProps } from 'react-native';
import { useTheme } from '../theme/useTheme';

type Variant = 'body' | 'title' | 'label';
const SIZES: Record<Variant, number> = { body: 18, title: 28, label: 20 };

export function AppText({
  variant = 'body',
  style,
  ...props
}: TextProps & { variant?: Variant }) {
  const { colors, fs } = useTheme();
  const size = fs(SIZES[variant]);
  return (
    <Text
      {...props}
      style={[
        {
          color: colors.text,
          fontSize: size,
          lineHeight: Math.round(size * 1.4),
          fontWeight: variant === 'body' ? '400' : '700',
        },
        style,
      ]}
    />
  );
}

import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '../theme/useTheme';

/**
 * Official Elderly Companion mark: an open book with a heart resting between the
 * pages — learning plus companionship. It is drawn with plain React Native views
 * so it needs no SVG runtime and stays crisp at any size.
 */
export function Logo({ size = 40 }: { size?: number }) {
  const { colors } = useTheme();
  const radius = Math.round(size * 0.28);
  const pageWidth = Math.round(size * 0.26);
  const pageHeight = Math.round(size * 0.34);
  const pageRadius = Math.round(size * 0.06);
  const gap = Math.max(1, Math.round(size * 0.03));
  const heartSize = Math.round(size * 0.24);

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: colors.soft,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap }}>
        <View
          style={{
            width: pageWidth,
            height: pageHeight,
            backgroundColor: colors.primary,
            borderRadius: pageRadius,
            transform: [{ rotate: '-9deg' }],
          }}
        />
        <View
          style={{
            width: pageWidth,
            height: pageHeight,
            backgroundColor: colors.primary,
            borderRadius: pageRadius,
            transform: [{ rotate: '9deg' }],
          }}
        />
      </View>
      <View
        pointerEvents="none"
        style={{ position: 'absolute', alignItems: 'center', justifyContent: 'center' }}
      >
        <Text style={{ fontSize: heartSize, lineHeight: heartSize * 1.05, color: colors.surface }}>
          ♥
        </Text>
      </View>
    </View>
  );
}

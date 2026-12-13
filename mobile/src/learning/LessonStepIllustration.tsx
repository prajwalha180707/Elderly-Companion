import { View } from 'react-native';
import { AppText } from '../components/AppText';
import { useTheme } from '../theme/useTheme';

type Props = {
  number: number;
  instruction: string;
  label: string;
};

export function LessonStepIllustration({ number, instruction, label }: Props) {
  const { colors } = useTheme();
  const focus = instruction.trim().split(/\s+/).slice(0, 4).join(' ');

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={`${label}: ${instruction}`}
      style={{
        minHeight: 176,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 20,
        borderWidth: 2,
        borderColor: colors.border,
        borderRadius: 14,
        padding: 16,
        paddingBottom: 30,
        backgroundColor: colors.surface,
      }}
    >
      <View
        style={{
          width: 82,
          height: 118,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 4,
          borderColor: colors.primary,
          borderRadius: 18,
          padding: 8,
          backgroundColor: colors.surface,
        }}
      >
        <View style={{ width: '100%', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 24, height: 4, borderRadius: 4, backgroundColor: colors.muted }} />
          <View style={{ width: 42, height: 4, borderRadius: 4, backgroundColor: colors.border }} />
          <View style={{ width: 34, height: 4, borderRadius: 4, backgroundColor: colors.border }} />
          <View
            style={{
              position: 'absolute',
              right: 0,
              top: 24,
              width: 28,
              height: 28,
              borderRadius: 20,
              borderWidth: 4,
              borderColor: colors.primaryDeep,
            }}
          />
        </View>
        <View
          style={{
            position: 'absolute',
            left: -10,
            top: -10,
            width: 34,
            height: 34,
            borderRadius: 20,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 2,
            borderColor: colors.primary,
            backgroundColor: colors.surface,
          }}
        >
          <AppText variant="label">{number}</AppText>
        </View>
      </View>
      <View style={{ maxWidth: 190, flexShrink: 1 }}>
        <AppText style={{ color: colors.primary, fontSize: 28 }}>↖</AppText>
        <AppText variant="label" style={{ marginTop: 4 }}>{focus}</AppText>
      </View>
      <AppText style={{ position: 'absolute', bottom: 4, left: 12, right: 12, fontSize: 12, textAlign: 'center' }}>
        {label}
      </AppText>
    </View>
  );
}

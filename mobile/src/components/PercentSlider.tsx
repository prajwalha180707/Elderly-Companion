import React, { useCallback, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { AppText } from './AppText';
import { useTheme } from '../theme/useTheme';

interface Props {
  /** Accessible name of the control, e.g. "Text size". */
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  decreaseLabel: string;
  increaseLabel: string;
}

const THUMB = 36;
const TRACK_HEIGHT = 12;

/**
 * A large, dependency-free percentage slider.
 *
 * It supports three ways of adjusting the value so it stays usable for everyone:
 * dragging the thumb, tapping a point on the track, and the large -/+ buttons.
 * The track exposes an "adjustable" accessibility role with increment and
 * decrement actions for screen readers.
 */
export function PercentSlider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  decreaseLabel,
  increaseLabel,
}: Props) {
  const { colors, fs } = useTheme();
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);

  const snap = useCallback(
    (next: number) => {
      const clamped = Math.min(max, Math.max(min, next));
      return Math.round(clamped / step) * step;
    },
    [max, min, step],
  );

  const applyFromTouch = useCallback(
    (x: number) => {
      const usable = widthRef.current - THUMB;
      if (usable <= 0) {
        return;
      }
      const ratio = Math.min(1, Math.max(0, (x - THUMB / 2) / usable));
      onChange(snap(min + ratio * (max - min)));
    },
    [max, min, onChange, snap],
  );

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_event, gesture) =>
          Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderGrant: (event) => applyFromTouch(event.nativeEvent.locationX),
        onPanResponderMove: (event) => applyFromTouch(event.nativeEvent.locationX),
      }),
    [applyFromTouch],
  );

  const onLayout = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.width;
    widthRef.current = next;
    setWidth(next);
  };

  const usable = Math.max(0, width - THUMB);
  const ratio = max > min ? (value - min) / (max - min) : 0;
  const thumbLeft = Math.round(ratio * usable);

  const stepButton = {
    minWidth: 56,
    minHeight: 56,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.soft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };

  return (
    <View>
      <AppText variant="title" style={{ fontSize: fs(30), textAlign: 'center' }}>
        {value}%
      </AppText>
      <View style={styles.row}>
        <Pressable
          onPress={() => onChange(snap(value - step))}
          disabled={value <= min}
          accessibilityRole="button"
          accessibilityLabel={decreaseLabel}
          style={[stepButton, { opacity: value <= min ? 0.4 : 1 }]}
        >
          <AppText variant="title" style={{ fontSize: fs(28) }}>
            −
          </AppText>
        </Pressable>

        <View
          onLayout={onLayout}
          style={styles.trackWrap}
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          accessibilityValue={{ min, max, now: value, text: `${value}%` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(event) => {
            const action = event.nativeEvent.actionName;
            if (action === 'increment') {
              onChange(snap(value + step));
            } else if (action === 'decrement') {
              onChange(snap(value - step));
            }
          }}
          {...responder.panHandlers}
        >
          <View
            style={[
              styles.track,
              { backgroundColor: colors.soft, borderColor: colors.border },
            ]}
          />
          <View
            style={[
              styles.fill,
              { width: thumbLeft + THUMB / 2, backgroundColor: colors.primary },
            ]}
          />
          <View
            style={[
              styles.thumb,
              {
                left: thumbLeft,
                backgroundColor: colors.primary,
                borderColor: colors.surface,
              },
            ]}
          />
        </View>

        <Pressable
          onPress={() => onChange(snap(value + step))}
          disabled={value >= max}
          accessibilityRole="button"
          accessibilityLabel={increaseLabel}
          style={[stepButton, { opacity: value >= max ? 0.4 : 1 }]}
        >
          <AppText variant="title" style={{ fontSize: fs(28) }}>
            +
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  trackWrap: {
    flex: 1,
    minWidth: 0,
    height: THUMB,
    justifyContent: 'center',
  },
  track: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    borderWidth: 2,
  },
  fill: {
    position: 'absolute',
    left: 0,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
  },
  thumb: {
    position: 'absolute',
    top: 0,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    borderWidth: 3,
  },
});

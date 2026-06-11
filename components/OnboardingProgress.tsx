import { View, StyleSheet } from 'react-native';

interface Props {
  current: number; // 1-19
  total?: number;  // 19
  fillColor?: string;
  trackColor?: string;
}

export function OnboardingProgress({ current, total = 19, fillColor = '#D4521C', trackColor = '#E8DCC8' }: Props) {
  return (
    <View style={[styles.container, { backgroundColor: trackColor }]}>
      <View style={[styles.fill, { width: `${(current / total) * 100}%`, backgroundColor: fillColor }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 3,
    marginHorizontal: 24,
    marginTop: 16,
    borderRadius: 2,
  },
  fill: {
    height: 3,
    borderRadius: 2,
  },
});

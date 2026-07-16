import { t } from "@/src/i18n";
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

// Day labels keyed by getDay() index (0=Sunday), loaded from locale
const getDayLabel = (dayIndex: number) => t(`calendar.days.${dayIndex}`);

type Props = {
  completedDays: number; // consecutive days completed, today included
  light?: boolean; // light variant (for crema backgrounds)
};

export default function StreakCalendar({
  completedDays,
  light = false,
}: Props) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(scaleAnim, {
        toValue: 1.3,
        useNativeDriver: true,
        bounciness: 12,
        speed: 14,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        bounciness: 8,
        speed: 10,
      }),
    ]).start();
  }, []);

  // Build last 7 days: index 0 = 6 days ago, index 6 = today
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    const isToday = i === 6;
    // Today and past days within the streak window are completed
    const isCompleted = 6 - i < completedDays;
    return { label: getDayLabel(date.getDay()), isToday, isCompleted };
  });

  return (
    <View style={styles.row}>
      {days.map(({ label, isToday, isCompleted }, i) => (
        <View key={i} style={styles.col}>
          {isToday && isCompleted ? (
            <Animated.View
              style={[
                styles.circle,
                light && styles.circleSmall,
                styles.circleCompleted,
                styles.circleTodayBorder,
                { transform: [{ scale: scaleAnim }] },
              ]}
            >
              <Text style={[styles.checkText, light && styles.checkTextSmall]}>
                ✓
              </Text>
            </Animated.View>
          ) : isToday ? (
            <Animated.View
              style={[
                styles.circle,
                light && styles.circleSmall,
                styles.circleToday,
                { transform: [{ scale: scaleAnim }] },
              ]}
            />
          ) : isCompleted ? (
            <View
              style={[
                styles.circle,
                light && styles.circleSmall,
                styles.circleCompleted,
              ]}
            >
              <Text style={[styles.checkText, light && styles.checkTextSmall]}>
                ✓
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.circle,
                light && styles.circleSmall,
                light ? styles.circleEmptyLight : styles.circleEmpty,
              ]}
            />
          )}
          <Text style={[styles.dayLabel, light && styles.dayLabelLight]}>
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  col: {
    alignItems: "center",
    gap: 5,
  },
  circle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  circleSmall: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  circleCompleted: {
    backgroundColor: "#D4521C",
  },
  circleToday: {
    backgroundColor: "#E8DCC8",
    borderWidth: 2,
    borderColor: "#D4521C",
  },
  circleTodayBorder: {
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  circleEmpty: {
    backgroundColor: "#3A3226",
  },
  circleEmptyLight: {
    backgroundColor: "#C8A882",
  },
  checkText: {
    fontSize: 14,
    color: "#FFFFFF",
    fontWeight: "700",
  },
  checkTextSmall: {
    fontSize: 11,
  },

  dayLabel: {
    fontSize: 9,
    color: "#8B5E3C",
    fontWeight: "500",
  },
  dayLabelLight: {
    color: "#6B5A40",
  },
});

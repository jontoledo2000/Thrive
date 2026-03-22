import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { t } from "@/src/i18n";

// Day labels keyed by getDay() index (0=Sunday), loaded from locale
const getDayLabel = (dayIndex: number) => t(`calendar.days.${dayIndex}`);

type Props = {
  completedDays: number; // consecutive days completed, today included
};

export default function StreakCalendar({ completedDays }: Props) {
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
    // Days before today are completed if they fall within the streak window
    const isCompleted = !isToday && 6 - i < completedDays;
    return { label: getDayLabel(date.getDay()), isToday, isCompleted };
  });

  return (
    <View style={styles.row}>
      {days.map(({ label, isToday, isCompleted }, i) => (
        <View key={i} style={styles.col}>
          {isToday ? (
            <Animated.View
              style={[styles.circle, styles.circleToday, { transform: [{ scale: scaleAnim }] }]}
            >
              <Text style={styles.todayLabel}>{label}</Text>
            </Animated.View>
          ) : isCompleted ? (
            <View style={[styles.circle, styles.circleCompleted]}>
              <Text style={styles.checkText}>✓</Text>
            </View>
          ) : (
            <View style={[styles.circle, styles.circleEmpty]}>
              <Text style={styles.emptyLabel}>{label}</Text>
            </View>
          )}
          <Text style={styles.dayLabel}>{label}</Text>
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
  circleCompleted: {
    backgroundColor: "#D4521C",
  },
  circleToday: {
    backgroundColor: "#E8DCC8",
    borderWidth: 2,
    borderColor: "#D4521C",
  },
  circleEmpty: {
    backgroundColor: "#E8DCC8",
  },
  checkText: {
    fontSize: 14,
    color: "#FFFFFF",
    fontWeight: "700",
  },
  todayLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#D4521C",
  },
  emptyLabel: {
    fontSize: 10,
    fontWeight: "500",
    color: "#8B5E3C",
  },
  dayLabel: {
    fontSize: 9,
    color: "#8B5E3C",
    fontWeight: "500",
  },
});

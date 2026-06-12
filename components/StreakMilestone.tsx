import * as Haptics from "expo-haptics";
import { useEffect } from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import { t } from "../src/i18n";

const MILESTONES = [7, 30, 100, 365];

export function isMilestone(streak: number): boolean {
  return MILESTONES.includes(streak);
}

interface Props {
  streak: number;
  visible: boolean;
  onClose: () => void;
  theme: any;
}

function getMilestoneEmoji(streak: number) {
  if (streak >= 365) return "👑";
  if (streak >= 100) return "🏆";
  if (streak >= 30) return "⚡";
  return "🔥";
}

function getMilestoneTitleKey(streak: number) {
  if (streak >= 365) return "milestone.year_title";
  if (streak >= 100) return "milestone.hundred_title";
  if (streak >= 30) return "milestone.month_title";
  return "milestone.week_title";
}

export function StreakMilestone({ streak, visible, onClose, theme }: Props) {
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      scale.value = withSequence(
        withSpring(1.2, { damping: 8 }),
        withSpring(1, { damping: 12 }),
      );
      opacity.value = withSpring(1);

      // Haptics de celebración
      setTimeout(
        () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
        0,
      );
      setTimeout(
        () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy),
        200,
      );
      setTimeout(
        () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
        400,
      );
    } else {
      scale.value = 0;
      opacity.value = 0;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.card,
            { backgroundColor: theme.backgroundCard },
            animatedStyle,
          ]}
        >
          <Text style={styles.emoji}>{getMilestoneEmoji(streak)}</Text>
          <Text style={[styles.title, { color: theme.text }]}>
            {t(getMilestoneTitleKey(streak)) as string}
          </Text>
          <Text style={[styles.streak, { color: "#D4521C" }]}>
            {t("milestone.streak", { streak }) as string}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {t("milestone.subtitle") as string}
          </Text>
          <TouchableOpacity
            style={styles.button}
            onPress={onClose}
            activeOpacity={0.85}
          >
            <Text style={styles.buttonText}>{t("milestone.cta") as string}</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    borderRadius: 24,
    padding: 32,
    alignItems: "center",
    width: "100%",
    maxWidth: 340,
  },
  emoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 8,
  },
  streak: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  button: {
    backgroundColor: "#D4521C",
    borderRadius: 14,
    paddingHorizontal: 32,
    paddingVertical: 14,
  },
  buttonText: {
    color: "#FFF5EE",
    fontSize: 16,
    fontWeight: "600",
  },
});

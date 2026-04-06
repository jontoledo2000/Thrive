import * as Haptics from "expo-haptics";
import { StyleSheet, Text, TouchableOpacity } from "react-native";

interface Props {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "text";
}

export function OnboardingButton({
  label,
  onPress,
  disabled,
  variant = "primary",
}: Props) {
  return (
    <TouchableOpacity
      style={[
        styles.base,
        variant === "primary" && styles.primary,
        variant === "secondary" && styles.secondary,
        variant === "text" && styles.text,
        disabled && styles.disabled,
      ]}
      onPress={() => {
        if (!disabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      disabled={disabled}
      activeOpacity={0.85}
    >
      <Text
        style={[
          styles.label,
          variant === "secondary" && styles.labelSecondary,
          variant === "text" && styles.labelText,
          disabled && styles.labelDisabled,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    marginHorizontal: 24,
  },
  primary: { backgroundColor: "#D4521C" },
  secondary: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#C8A882",
  },
  text: { backgroundColor: "transparent" },
  disabled: { backgroundColor: "#C8A882" },
  label: { fontSize: 16, fontWeight: "500", color: "#FFF5EE" },
  labelSecondary: { color: "#8B5E3C" },
  labelText: { color: "#8B5E3C", fontSize: 14 },
  labelDisabled: { color: "#F5F0E8" },
});

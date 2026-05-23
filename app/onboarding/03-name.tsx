import { OnboardingButton } from "@/components/OnboardingButton";
import { OnboardingProgress } from "@/components/OnboardingProgress";
import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { OnboardingSession } from "@/src/onboardingSession";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Animated,
    Easing,
    Keyboard,
    StyleSheet,
    Text,
    TextInput,
    TouchableWithoutFeedback,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Name() {
  const router = useRouter();
  const { maxWidth } = useDeviceType();
  const [name, setName] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(8)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  async function handleContinue() {
    const trimmed = name.trim();
    if (!trimmed) return;
    await OnboardingSession.setName(trimmed);
    track('onboarding_name_completed', { name_length: trimmed.length });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.replace("/onboarding/04-sport");
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
        <OnboardingProgress current={3} />

        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <Animated.View
            style={[styles.content, { opacity, transform: [{ translateY }] }]}
          >
            <Text style={styles.eyebrow}>{t("onboarding.name.eyebrow")}</Text>
            <Text style={styles.heading}>{t("onboarding.name.heading")}</Text>

            <TextInput
              ref={inputRef}
              style={[styles.input, focused && styles.inputFocused]}
              placeholder={t("onboarding.name.placeholder")}
              placeholderTextColor="#C8A882"
              value={name}
              onChangeText={setName}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              autoFocus={false}
              autoCapitalize="words"
              returnKeyType="done"
              onSubmitEditing={handleContinue}
              maxLength={30}
            />
          </Animated.View>
        </TouchableWithoutFeedback>

        <View style={styles.bottom}>
          <OnboardingButton
            label={t("onboarding.name.button")}
            onPress={handleContinue}
            variant="primary"
            disabled={name.trim().length === 0}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F0E8",
  },
  responsiveWrapper: {
    flex: 1,
    width: "100%",
    alignSelf: "center",
  },
  content: {
    flex: 1,
    backgroundColor: "#F5F0E8",
    paddingHorizontal: 28,
    paddingTop: 48,
  },
  eyebrow: {
    fontSize: 13,
    color: "#C8A882",
    fontWeight: "400",
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  heading: {
    fontSize: 32,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 38,
    marginBottom: 32,
  },
  input: {
    backgroundColor: "#E8DCC8",
    borderRadius: 16,
    padding: 18,
    fontSize: 18,
    color: "#2D1F0E",
    fontWeight: "500",
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  inputFocused: {
    borderColor: "#D4521C",
  },
  bottom: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    backgroundColor: "#F5F0E8",
  },
});

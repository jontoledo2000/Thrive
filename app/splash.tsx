import { track } from "@/src/analytics";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";

export default function SplashScreen() {
  const logoOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.8);
  const textOpacity = useSharedValue(0);
  const taglineOpacity = useSharedValue(0);

  function navigateNext() {
    router.replace("/");
  }

  useEffect(() => {
    track("splash_viewed");

    // Logo aparece
    logoOpacity.value = withTiming(1, { duration: 500 });
    logoScale.value = withSpring(1, { damping: 12 });

    // Texto aparece
    textOpacity.value = withDelay(300, withTiming(1, { duration: 400 }));

    // Tagline aparece
    taglineOpacity.value = withDelay(600, withTiming(1, { duration: 400 }));

    // Haptic suave
    const hapticTimer = setTimeout(
      () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
      300,
    );

    // Navega después de la animación
    const navTimer = setTimeout(() => runOnJS(navigateNext)(), 1800);

    return () => {
      clearTimeout(hapticTimer);
      clearTimeout(navTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
  }));

  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
  }));

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.logoContainer, logoStyle]}>
        <Animated.Text style={styles.logo}>🔥</Animated.Text>
      </Animated.View>
      <Animated.Text style={[styles.appName, textStyle]}>THRIVE</Animated.Text>
      <Animated.Text style={[styles.tagline, taglineStyle]}>
        Sport Motivation
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1C1510",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  logoContainer: {
    marginBottom: 8,
  },
  logo: {
    fontSize: 72,
  },
  appName: {
    fontSize: 32,
    fontWeight: "800",
    color: "#F5F0E8",
    letterSpacing: 6,
  },
  tagline: {
    fontSize: 13,
    color: "#8B5E3C",
    letterSpacing: 3,
    textTransform: "uppercase",
  },
});

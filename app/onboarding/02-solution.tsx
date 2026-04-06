import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { OnboardingProgress } from '@/components/OnboardingProgress';
import { t } from '@/src/i18n';

function AnimatedSegment({
  text,
  accent,
  visible,
}: {
  text: string;
  accent: boolean;
  visible: boolean;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(8)).current;
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (visible && !hasAnimated.current) {
      hasAnimated.current = true;
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 500,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    } else if (!visible) {
      opacity.setValue(0);
      translateY.setValue(8);
      hasAnimated.current = false;
    }
  }, [visible]);

  return (
    <Animated.Text
      style={[
        accent ? styles.headingAccent : styles.heading,
        { opacity, transform: [{ translateY }] },
      ]}
    >
      {text}
    </Animated.Text>
  );
}

export default function Solution() {
  const router = useRouter();
  const [visibleSegments, setVisibleSegments] = useState(0);
  const [showBody, setShowBody] = useState(false);
  const [showButton, setShowButton] = useState(false);
  const animationDone = useRef(false);

  const bodyOpacity = useRef(new Animated.Value(0)).current;
  const hintOpacity = useRef(new Animated.Value(0)).current;

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const t1 = setTimeout(() => {
      setVisibleSegments(1);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }, 400);

    const t2 = setTimeout(() => {
      setVisibleSegments(2);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }, 1200);

    const t3 = setTimeout(() => {
      setVisibleSegments(3);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }, 1800);

    const t4 = setTimeout(() => {
      setVisibleSegments(4);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }, 2400);

    const t5 = setTimeout(() => {
      setShowBody(true);
    }, 3200);

    const t6 = setTimeout(() => {
      setShowButton(true);
      animationDone.current = true;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, 4000);

    timers.current = [t1, t2, t3, t4, t5, t6];
    return () => timers.current.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (showBody) {
      Animated.timing(bodyOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }
  }, [showBody]);

  useEffect(() => {
    if (showButton) {
      Animated.timing(hintOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    }
  }, [showButton]);

  function skipToEnd() {
    timers.current.forEach(clearTimeout);
    setVisibleSegments(4);
    setShowBody(true);
    setShowButton(true);
    animationDone.current = true;
    bodyOpacity.setValue(1);
    hintOpacity.setValue(1);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }

  function handlePress() {
    if (!animationDone.current) {
      skipToEnd();
    } else {
      router.replace('/onboarding/03-name');
    }
  }

  return (
    <TouchableWithoutFeedback onPress={handlePress}>
      <SafeAreaView style={styles.container}>
        <OnboardingProgress current={2} fillColor="#F5F0E8" trackColor="#3A3226" />

        <View style={styles.content}>
          <Text style={styles.headingWrapper}>
            <AnimatedSegment
              text={t('onboarding.solution.segment_1')}
              accent={false}
              visible={visibleSegments >= 1}
            />
            <AnimatedSegment
              text={t('onboarding.solution.segment_2')}
              accent={true}
              visible={visibleSegments >= 2}
            />
            <AnimatedSegment
              text={t('onboarding.solution.segment_3')}
              accent={false}
              visible={visibleSegments >= 3}
            />
            <AnimatedSegment
              text={t('onboarding.solution.segment_4')}
              accent={true}
              visible={visibleSegments >= 4}
            />
          </Text>

          <Animated.Text style={[styles.body, { opacity: bodyOpacity }]}>
            {t('onboarding.solution.body')}
          </Animated.Text>
        </View>

        <Animated.Text style={[styles.hint, { opacity: hintOpacity }]}>
          {t('onboarding.solution.tap')}
        </Animated.Text>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1C1510',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  headingWrapper: {
    fontSize: 30,
    fontWeight: '700',
    color: '#F5F0E8',
    lineHeight: 38,
  },
  heading: {
    fontSize: 30,
    fontWeight: '700',
    color: '#F5F0E8',
    lineHeight: 38,
  },
  headingAccent: {
    fontSize: 30,
    fontWeight: '700',
    color: '#D4521C',
    lineHeight: 38,
  },
  body: {
    fontSize: 15,
    color: '#8B5E3C',
    lineHeight: 24,
    marginTop: 24,
  },
  hint: {
    position: 'absolute',
    bottom: 48,
    alignSelf: 'center',
    fontSize: 13,
    color: '#3A3226',
    letterSpacing: 1,
  },
});

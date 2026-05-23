import { OnboardingProgress } from "@/components/OnboardingProgress";
import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Animated,
    Easing,
    StyleSheet,
    Text,
    TouchableWithoutFeedback,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Line, Path, Text as SvgText } from "react-native-svg";

const GRAPH_H = 200;
const padL = 16,
  padR = 16,
  padT = 20,
  padB = 30;
const chartH = GRAPH_H - padT - padB;

function toSVG(points: { x: number; y: number }[], chartW: number) {
  return points.map((p) => ({
    x: padL + p.x * chartW,
    y: padT + p.y * chartH,
  }));
}

function smoothPath(points: { x: number; y: number }[]): string {
  if (points.length < 2) return "";
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const cpx = (prev.x + curr.x) / 2;
    d += ` C ${cpx} ${prev.y} ${cpx} ${curr.y} ${curr.x} ${curr.y}`;
  }
  return d;
}

const WITH_THRIVE_RAW = [
  { x: 0, y: 0.75 },
  { x: 0.33, y: 0.55 },
  { x: 0.66, y: 0.3 },
  { x: 1, y: 0.1 },
];

const WITHOUT_THRIVE_RAW = [
  { x: 0, y: 0.75 },
  { x: 0.25, y: 0.45 },
  { x: 0.45, y: 0.6 },
  { x: 0.66, y: 0.5 },
  { x: 0.85, y: 0.65 },
  { x: 1, y: 0.85 },
];

const DASH_LEN = 700; // approximate path length for orange line draw animation

export default function Graph() {
  const router = useRouter();
  const { maxWidth, width: screenWidth } = useDeviceType();
  const effectiveWidth = Math.min(screenWidth, maxWidth);
  const GRAPH_W = effectiveWidth - 48;
  const chartW = GRAPH_W - padL - padR;
  const withThrivePoints = toSVG(WITH_THRIVE_RAW, chartW);
  const withoutThrivePoints = toSVG(WITHOUT_THRIVE_RAW, chartW);
  const WITH_D = smoothPath(withThrivePoints);
  const WITHOUT_D = smoothPath(withoutThrivePoints);
  const WITH_END = withThrivePoints[withThrivePoints.length - 1];
  const WITHOUT_END = withoutThrivePoints[withoutThrivePoints.length - 1];

  const animationDone = useRef(false);

  const [showGraph, setShowGraph] = useState(false);
  const [showWithoutDot, setShowWithoutDot] = useState(false);
  const [showWithDot, setShowWithDot] = useState(false);
  const [showStat, setShowStat] = useState(false);
  const [showPills, setShowPills] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(8)).current;
  const withoutOpacity = useRef(new Animated.Value(0)).current;
  const withDash = useRef(new Animated.Value(DASH_LEN)).current;
  const graphOpacity = useRef(new Animated.Value(0)).current;
  const dotPulse = useRef(new Animated.Value(1)).current;
  const withoutDotOpacity = useRef(new Animated.Value(0)).current;
  const withDotOpacity = useRef(new Animated.Value(0)).current;
  const statOpacity = useRef(new Animated.Value(0)).current;
  const pillsOpacity = useRef(new Animated.Value(0)).current;
  const hintOpacity = useRef(new Animated.Value(0)).current;

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    track('onboarding_graph_viewed');

    // Header
    Animated.parallel([
      Animated.timing(headerOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(headerY, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    // Graph lines
    const tGraph = setTimeout(() => {
      setShowGraph(true);
      Animated.timing(graphOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
      // Orange line draws itself via strokeDashoffset
      Animated.timing(withDash, {
        toValue: 0,
        duration: 1200,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }).start();
      // Gray dashed line fades in 200ms after orange
      setTimeout(() => {
        Animated.timing(withoutOpacity, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }).start();
      }, 200);
    }, 600);

    // Without dot
    const tWithout = setTimeout(() => {
      setShowWithoutDot(true);
      Animated.timing(withoutDotOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }, 1800);

    // With dot + pulse
    const tWith = setTimeout(() => {
      setShowWithDot(true);
      Animated.timing(withDotOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
      Animated.loop(
        Animated.sequence([
          Animated.timing(dotPulse, {
            toValue: 1.5,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(dotPulse, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    }, 2000);

    // Stat card
    const tStat = setTimeout(() => {
      setShowStat(true);
      Animated.timing(statOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    }, 2200);

    // Pills
    const tPills = setTimeout(() => {
      setShowPills(true);
      Animated.timing(pillsOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }, 2400);

    // Hint
    const tHint = setTimeout(() => {
      setShowHint(true);
      animationDone.current = true;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Animated.timing(hintOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    }, 2800);

    timers.current = [tGraph, tWithout, tWith, tStat, tPills, tHint];
    return () => timers.current.forEach(clearTimeout);
  }, []);

  function skipToEnd() {
    timers.current.forEach(clearTimeout);
    animationDone.current = true;
    setShowGraph(true);
    setShowWithoutDot(true);
    setShowWithDot(true);
    setShowStat(true);
    setShowPills(true);
    setShowHint(true);
    [
      headerOpacity,
      graphOpacity,
      withoutOpacity,
      withoutDotOpacity,
      withDotOpacity,
      statOpacity,
      pillsOpacity,
      hintOpacity,
    ].forEach((v) => v.setValue(1));
    withDash.setValue(0);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }

  function handlePress() {
    if (!animationDone.current) {
      skipToEnd();
    } else {
      router.replace("/onboarding/11-notifications");
    }
  }

  const weekLabels = [1, 2, 3, 4].map(
    (n) => t("onboarding.graph.week_short", { n }) as string,
  );

  return (
    <TouchableWithoutFeedback onPress={handlePress}>
      <SafeAreaView style={styles.container}>
        <View style={[styles.responsiveWrapper, { maxWidth }]}>
        <OnboardingProgress current={10} />

        <View style={styles.content}>
          {/* Header */}
          <Animated.View
            style={{
              opacity: headerOpacity,
              transform: [{ translateY: headerY }],
            }}
          >
            <Text style={styles.heading}>
              {t("onboarding.graph.heading_1")}{" "}
              <Text style={styles.headingAccent}>
                {t("onboarding.graph.heading_accent")}
              </Text>
            </Text>
            <Text style={styles.subheading}>
              {t("onboarding.graph.subheading")}
            </Text>
          </Animated.View>

          {/* Graph */}
          <Animated.View
            style={[styles.graphWrapper, { opacity: graphOpacity }]}
          >
            <Svg width={GRAPH_W} height={GRAPH_H}>
              {/* X axis line */}
              <Line
                x1={padL}
                y1={padT + chartH}
                x2={padL + chartW}
                y2={padT + chartH}
                stroke="#E8DCC8"
                strokeWidth={0.5}
              />

              {/* X axis labels */}
              {weekLabels.map((label, i) => {
                const x = padL + (chartW / 3) * i;
                return (
                  <SvgText
                    key={i}
                    x={x}
                    y={GRAPH_H - 6}
                    fontSize={10}
                    fill="#C8A882"
                    textAnchor="middle"
                  >
                    {label}
                  </SvgText>
                );
              })}

              {/* Without Thrive line — visually dashed, fades in */}
              <AnimatedPath
                d={WITHOUT_D}
                stroke="#C8A882"
                strokeWidth={2}
                fill="none"
                strokeDasharray="6 3"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={withoutOpacity as any}
              />

              {/* With Thrive line — solid, draws itself */}
              <AnimatedPath
                d={WITH_D}
                stroke="#D4521C"
                strokeWidth={2.5}
                fill="none"
                strokeDasharray={DASH_LEN}
                strokeDashoffset={withDash as any}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* End dots */}
              {showWithoutDot && (
                <AnimatedCircle
                  cx={WITHOUT_END.x}
                  cy={WITHOUT_END.y}
                  r={4}
                  fill="#C8A882"
                  opacity={withoutDotOpacity as any}
                />
              )}
              {showWithDot && (
                <AnimatedCircle
                  cx={WITH_END.x}
                  cy={WITH_END.y}
                  r={dotPulse as any}
                  fill="#D4521C"
                  opacity={withDotOpacity as any}
                />
              )}
            </Svg>

            {/* Floating pills */}
            {showPills && (
              <Animated.View
                style={[StyleSheet.absoluteFill, { opacity: pillsOpacity }]}
              >
                {/* "lo dejé" — small text near the low end of gray line */}
                <Text
                  style={[
                    styles.labelLeft,
                    {
                      left: WITHOUT_END.x - 52,
                      top: WITHOUT_END.y + 6,
                    },
                  ]}
                >
                  {t("onboarding.graph.gave_up")}
                </Text>

                {/* "racha activa 🔥" pill near end of orange line */}
                <View
                  style={[
                    styles.pillActive,
                    {
                      left: WITH_END.x - 96,
                      top: WITH_END.y - 28,
                    },
                  ]}
                >
                  <Text style={styles.pillActiveText}>
                    {t("onboarding.graph.streak_active")}
                  </Text>
                </View>
              </Animated.View>
            )}

            {/* Legend */}
            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View
                  style={[styles.legendDot, { backgroundColor: "#D4521C" }]}
                />
                <Text style={styles.legendText}>
                  {t("onboarding.graph.with_thrive")}
                </Text>
              </View>
              <View style={styles.legendItem}>
                <View
                  style={[styles.legendDot, { backgroundColor: "#C8A882" }]}
                />
                <Text style={styles.legendText}>
                  {t("onboarding.graph.without_thrive")}
                </Text>
              </View>
            </View>
          </Animated.View>

          {/* Stat card */}
          <Animated.View style={[styles.statCard, { opacity: statOpacity }]}>
            <Text style={styles.statNumber}>
              {t("onboarding.graph.stat_number")}
            </Text>
            <Text style={styles.statLabel}>
              {t("onboarding.graph.stat_label")}
            </Text>
          </Animated.View>
        </View>

        {/* Hint */}
        <Animated.Text style={[styles.hint, { opacity: hintOpacity }]}>
          {t("onboarding.graph.tap")}
        </Animated.Text>
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

// Animated wrappers for SVG elements
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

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
    paddingHorizontal: 24,
  },
  heading: {
    fontSize: 26,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 32,
    marginTop: 32,
  },
  headingAccent: {
    color: "#D4521C",
  },
  subheading: {
    fontSize: 14,
    color: "#6B5A40",
    marginTop: 10,
    lineHeight: 20,
  },
  graphWrapper: {
    marginTop: 24,
    backgroundColor: "#F5F0E8",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E8DCC8",
    overflow: "hidden",
    paddingBottom: 12,
  },
  legend: {
    flexDirection: "row",
    gap: 20,
    marginTop: 8,
    paddingLeft: padL,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 12,
    color: "#8B5E3C",
  },
  pillActive: {
    position: "absolute",
    backgroundColor: "#2D1F0E",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pillActiveText: {
    fontSize: 11,
    color: "#FFF5EE",
    fontWeight: "500",
  },
  labelLeft: {
    position: "absolute",
    fontSize: 11,
    color: "#C8A882",
  },
  statCard: {
    backgroundColor: "#2D1F0E",
    borderRadius: 14,
    padding: 16,
    marginTop: 20,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 36,
    fontWeight: "700",
    color: "#D4521C",
  },
  statLabel: {
    fontSize: 13,
    color: "#8B5E3C",
    lineHeight: 18,
    marginTop: 4,
    textAlign: "center",
  },
  hint: {
    fontSize: 13,
    color: "#C8A882",
    textAlign: "center",
    paddingBottom: 32,
  },
});

import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import {
    Animated,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useDeviceType } from "../src/device";
import { t } from "../src/i18n";

export interface TutorialStep {
  id: string;
  titleKey: string;
  descriptionKey: string;
  arrowDirection: "up" | "down" | "left" | "right";
  arrowPosition: object;
  tooltipPosition: "top" | "bottom";
  highlightPosition?: {
    /** Offset in px from screen horizontal center (negative = left). Uses centered wrapper. */
    offsetFromCenter?: number;
    bottom?: number;
    top?: number;
    left?: number | string;
    right?: number | string;
    /** Square: use size. Rectangle: use width + height + borderRadius. */
    size?: number;
    width?: number;
    height?: number;
    borderRadius?: number;
  };
}

interface Props {
  step: TutorialStep;
  stepIndex: number;
  totalSteps: number;
  onNext: () => void;
  onSkip: () => void;
}

export function TutorialOverlay({
  step,
  stepIndex,
  totalSteps,
  onNext,
  onSkip,
}: Props) {
  const { maxWidth, width: windowWidth } = useDeviceType();
  const effectiveWidth = Math.min(windowWidth, maxWidth);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    pulseLoopRef.current?.stop();
    pulseAnim.setValue(1);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.25,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
      ]),
    );
    pulseLoopRef.current = loop;
    loop.start();

    return () => {
      pulseLoopRef.current?.stop();
    };
  }, [stepIndex]);

  const arrowIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
    up: "arrow-up",
    down: "arrow-down",
    left: "arrow-back",
    right: "arrow-forward",
  };

  const getTooltipStyle = () => {
    switch (step.tooltipPosition) {
      case "bottom":
        return { bottom: 40 };
      case "top":
      default:
        return { top: 160 };
    }
  };

  return (
    <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
      {/* Semi-transparent background */}
      <View
        style={[StyleSheet.absoluteFill, styles.backdrop]}
        pointerEvents="none"
      />

      {/* Highlight ring around target element */}
      {step.highlightPosition &&
        (() => {
          const hp = step.highlightPosition;
          const w = hp.width ?? hp.size ?? 60;
          const h = hp.height ?? hp.size ?? 60;
          const br =
            hp.borderRadius ??
            (hp.size !== undefined ? hp.size / 2 : Math.min(w, h) / 2);
          const {
            offsetFromCenter,
            width: _w,
            height: _h,
            borderRadius: _br,
            size: _s,
            ...pos
          } = hp;

          if (offsetFromCenter !== undefined) {
            const left = effectiveWidth / 2 + offsetFromCenter - w / 2;
            return (
              <Animated.View
                style={[
                  styles.highlight,
                  { left, width: w, height: h, borderRadius: br },
                  pos.bottom !== undefined ? { bottom: pos.bottom } : {},
                  pos.top !== undefined ? { top: pos.top } : {},
                  { transform: [{ scale: pulseAnim }] },
                ]}
                pointerEvents="none"
              />
            );
          }
          return (
            <Animated.View
              style={[
                styles.highlight,
                pos as object,
                {
                  width: w,
                  height: h,
                  borderRadius: br,
                  transform: [{ scale: pulseAnim }],
                },
              ]}
              pointerEvents="none"
            />
          );
        })()}

      {/* Animated arrow */}
      <Animated.View
        style={[
          styles.arrow,
          step.arrowPosition as object,
          { transform: [{ scale: pulseAnim }] },
        ]}
        pointerEvents="none"
      >
        <Ionicons
          name={arrowIcons[step.arrowDirection]}
          size={32}
          color="#D4521C"
        />
      </Animated.View>

      {/* Tooltip card */}
      <View style={[styles.tooltip, getTooltipStyle()]}>
        {/* Progress dots */}
        <View style={styles.dots}>
          {Array.from({ length: totalSteps }).map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i === stepIndex && styles.dotActive]}
            />
          ))}
        </View>

        <Text style={styles.title}>
          {t(`tutorial.${step.titleKey}`) as string}
        </Text>
        <Text style={styles.description}>
          {t(`tutorial.${step.descriptionKey}`) as string}
        </Text>

        <View style={styles.buttons}>
          <TouchableOpacity
            onPress={onSkip}
            style={styles.skipBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.skipText}>{t("tutorial.skip") as string}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onNext}
            style={styles.nextBtn}
            activeOpacity={0.85}
          >
            <Text style={styles.nextText}>
              {stepIndex === totalSteps - 1
                ? (t("tutorial.got_it") as string)
                : (t("tutorial.next") as string)}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
  },
  backdrop: {
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  arrow: {
    position: "absolute",
    zIndex: 101,
  },
  highlight: {
    position: "absolute",
    borderWidth: 2,
    borderColor: "#D4521C",
    backgroundColor: "rgba(212,82,28,0.12)",
    zIndex: 101,
  },
  tooltip: {
    position: "absolute",
    left: 20,
    right: 20,
    backgroundColor: "#2D1F0E",
    borderRadius: 20,
    padding: 20,
    borderWidth: 0.5,
    borderColor: "#D4521C",
    zIndex: 101,
  },
  dots: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 12,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#3A3226",
  },
  dotActive: {
    backgroundColor: "#D4521C",
    width: 18,
  },
  title: {
    fontSize: 17,
    fontWeight: "600",
    color: "#F5F0E8",
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: "#C8A882",
    lineHeight: 20,
    marginBottom: 20,
  },
  buttons: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  skipBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: "center",
  },
  skipText: {
    fontSize: 13,
    color: "#6B5A40",
  },
  nextBtn: {
    backgroundColor: "#D4521C",
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    minHeight: 44,
    justifyContent: "center",
  },
  nextText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#FFF5EE",
  },
});

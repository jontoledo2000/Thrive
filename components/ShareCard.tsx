import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import ViewShot from "react-native-view-shot";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_SIZE = SCREEN_WIDTH - 48;

interface ShareCardProps {
  quote: string;
  sport: string;
}

const ShareCard = React.forwardRef<ViewShot, ShareCardProps>(
  ({ quote, sport }, ref) => {
    const sportLabel = sport.toUpperCase();

    return (
      <ViewShot
        ref={ref}
        options={{ format: "png", quality: 1 }}
        style={[styles.card, { width: CARD_SIZE, height: CARD_SIZE }]}
      >
        {/* Background layers for depth */}
        <View style={[StyleSheet.absoluteFill, styles.bgBase]} />
        <View style={[StyleSheet.absoluteFill, styles.bgMid]} />
        <View style={[StyleSheet.absoluteFill, styles.bgTop]} />

        {/* Top row: sport label */}
        <View style={styles.topRow}>
          <Text style={styles.sportLabel}>{sportLabel}</Text>
        </View>

        {/* Quote centered vertically */}
        <View style={styles.quoteContainer}>
          <Text style={styles.quoteText}>{quote}</Text>
          <View style={styles.accentLine} />
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.separator} />
          <View style={styles.footerRow}>
            <Text style={styles.brandText}>THRIVE</Text>
            <View style={styles.footerRight}>
              <Ionicons name="flame" size={14} color="#D4521C" />
              <Text style={styles.footerTagline}>Sport Motivation</Text>
            </View>
          </View>
        </View>
      </ViewShot>
    );
  },
);

ShareCard.displayName = "ShareCard";

export default ShareCard;

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    overflow: "hidden",
    padding: 28,
    justifyContent: "space-between",
  },
  bgBase: {
    backgroundColor: "#2D1F0E",
  },
  bgMid: {
    backgroundColor: "#1C1510",
    opacity: 0.6,
    top: 8,
    left: 8,
    right: -8,
    bottom: -8,
  },
  bgTop: {
    backgroundColor: "#3A3226",
    opacity: 0.3,
    top: -4,
    left: -4,
    right: 4,
    bottom: 4,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sportLabel: {
    fontSize: 11,
    fontWeight: "500",
    letterSpacing: 2,
    color: "#D4521C",
    textTransform: "uppercase",
  },
  quoteContainer: {
    flex: 1,
    justifyContent: "center",
    paddingVertical: 24,
  },
  quoteText: {
    fontSize: 26,
    fontWeight: "500",
    color: "#F5F0E8",
    lineHeight: 34,
    textAlign: "left",
  },
  accentLine: {
    width: 32,
    height: 2,
    backgroundColor: "#D4521C",
    marginTop: 20,
    borderRadius: 1,
  },
  footer: {
    gap: 10,
  },
  separator: {
    height: 0.5,
    backgroundColor: "#3A3226",
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandText: {
    fontSize: 12,
    fontWeight: "500",
    letterSpacing: 3,
    color: "#8B5E3C",
  },
  footerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  footerTagline: {
    fontSize: 10,
    color: "#6B5A40",
  },
});

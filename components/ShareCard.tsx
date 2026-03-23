import React from "react";
import { StyleSheet, Text, View } from "react-native";

interface Props {
  quote: string;
  sport: string;
}

// Rendered off-screen in home.tsx and captured with react-native-view-shot
const ShareCard = React.forwardRef<View, Props>(({ quote, sport }, ref) => (
  <View ref={ref} style={styles.card} collapsable={false}>
    <Text style={styles.sport}>{sport.toUpperCase()}</Text>

    <View style={styles.body}>
      <Text style={styles.quote}>{quote}</Text>
      <View style={styles.line} />
    </View>

    <View style={styles.footer}>
      <View style={styles.dot} />
      <Text style={styles.brand}>MotivaApp</Text>
    </View>
  </View>
));

ShareCard.displayName = "ShareCard";
export default ShareCard;

const styles = StyleSheet.create({
  card: {
    width: 360,
    height: 360,
    backgroundColor: "#2D1F0E",
    borderRadius: 0,
    padding: 36,
    justifyContent: "space-between",
  },
  sport: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2,
    color: "#D4521C",
  },
  body: {
    flex: 1,
    justifyContent: "center",
  },
  quote: {
    fontSize: 24,
    fontWeight: "500",
    color: "#F5F0E8",
    lineHeight: 34,
  },
  line: {
    width: 32,
    height: 2,
    backgroundColor: "#D4521C",
    marginTop: 18,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#D4521C",
  },
  brand: {
    fontSize: 12,
    fontWeight: "600",
    color: "#8B5E3C",
    letterSpacing: 0.5,
  },
});

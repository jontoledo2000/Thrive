import { StyleSheet, View } from "react-native";

type Props = {
  total: number;
  active: number;
};

export default function ProgressDots({ total, active }: Props) {
  return (
    <View style={styles.container}>
      {Array.from({ length: total }).map((_, i) => (
        <View key={i} style={[styles.dot, i === active && styles.dotActive]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#C8A882",
  },
  dotActive: {
    width: 24,
    backgroundColor: "#D4521C",
  },
});

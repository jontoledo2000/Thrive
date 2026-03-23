import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { t } from "@/src/i18n";
import { Storage } from "@/src/storage";

export default function Saved() {
  const [quotes, setQuotes] = useState<string[]>([]);

  useFocusEffect(
    useCallback(() => {
      Storage.getSavedQuotes().then(setQuotes);
    }, [])
  );

  const handleRemove = async (quote: string) => {
    await Storage.removeQuote(quote);
    setQuotes((prev) => prev.filter((q) => q !== quote));
  };

  return (
    <SafeAreaView style={styles.safe}>
      <Text style={styles.header}>{t("saved.title")}</Text>

      {quotes.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="bookmark-outline" size={48} color="#C8A882" />
          <Text style={styles.emptyText}>{t("saved.empty")}</Text>
          <Text style={styles.emptyHint}>{t("saved.empty_hint")}</Text>
        </View>
      ) : (
        <FlatList
          data={quotes}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.quoteText}>{item}</Text>
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => handleRemove(item)}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="trash-outline" size={16} color="#8B5E3C" />
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#F5F0E8",
  },
  header: {
    fontSize: 22,
    fontWeight: "500",
    color: "#2D1F0E",
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 40,
    paddingBottom: 60,
  },
  emptyText: {
    fontSize: 16,
    color: "#6B5A40",
    textAlign: "center",
    fontWeight: "500",
  },
  emptyHint: {
    fontSize: 13,
    color: "#C8A882",
    textAlign: "center",
    lineHeight: 18,
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 12,
  },
  card: {
    backgroundColor: "#2D1F0E",
    borderRadius: 14,
    padding: 20,
  },
  quoteText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#F5F0E8",
    lineHeight: 24,
    paddingRight: 28,
  },
  deleteBtn: {
    position: "absolute",
    top: 16,
    right: 16,
  },
});

import { ScreenHeader } from "@/components/ScreenHeader";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { SavedQuoteEntry, Storage } from "@/src/storage";
import { useTheme } from "@/src/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Saved() {
  const { theme } = useTheme();
  const { maxWidth } = useDeviceType();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const [savedCount, setSavedCount] = useState(0);
  const [myQuotesCount, setMyQuotesCount] = useState(0);
  const [totalViews, setTotalViews] = useState(0);
  const [recentQuotes, setRecentQuotes] = useState<SavedQuoteEntry[]>([]);

  useFocusEffect(
    useCallback(() => {
      async function load() {
        const [entries, myQuotes, views] = await Promise.all([
          Storage.getSavedQuoteEntries(),
          Storage.getMyQuotes(),
          Storage.getTotalViews(),
        ]);
        setSavedCount(entries.length);
        setMyQuotesCount(myQuotes.length);
        setTotalViews(views);
        setRecentQuotes(entries.slice(-5).reverse());
      }
      load();
    }, []),
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
      <ScreenHeader
        title={t("saved.title") as string}
        onBack={() =>
          from === "settings" ? router.push("/settings") : router.back()
        }
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {/* Grid 2×2 */}
        <View style={styles.grid}>
          {/* Row 1 */}
          <View style={styles.gridRow}>
            <TouchableOpacity
              style={[styles.card, { backgroundColor: theme.backgroundCard }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push("/saved/favorites");
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="heart" size={28} color="#D4521C" />
              <View>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  {t("saved.favorites") as string}
                </Text>
                <Text style={[styles.cardCount, { color: theme.textMuted }]}>
                  {savedCount} {t("saved.quotes_label") as string}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.card, { backgroundColor: theme.backgroundCard }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push("/saved/myquotes");
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="create-outline" size={28} color="#D4521C" />
              <View>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  {t("saved.my_quotes") as string}
                </Text>
                <Text style={[styles.cardCount, { color: theme.textMuted }]}>
                  {myQuotesCount}{" "}
                  {t("saved.quotes_label") as string}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Row 2 */}
          <View style={styles.gridRow}>
            <TouchableOpacity
              style={[styles.card, { backgroundColor: theme.backgroundCard }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push("/saved/history");
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="time-outline" size={28} color="#D4521C" />
              <View>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  {t("saved.history") as string}
                </Text>
                <Text style={[styles.cardCount, { color: theme.textMuted }]}>
                  {totalViews} {(t("saved.views_label") as string) ?? "vistas"}
                </Text>
              </View>
            </TouchableOpacity>

            <View
              style={[
                styles.card,
                styles.cardDisabled,
                { backgroundColor: theme.backgroundCard },
              ]}
            >
              <Ionicons name="bookmark-outline" size={28} color="#D4521C" />
              <View>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  {t("saved.collections") as string}
                </Text>
                <Text style={styles.cardComingSoon}>
                  {t("saved.coming_soon") as string}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Recientes */}
        <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
          {t("saved.recent") as string}
        </Text>

        {recentQuotes.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="bookmark-outline" size={44} color="#C8A882" />
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              {t("saved.empty") as string}
            </Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recentList}
          >
            {recentQuotes.map((entry, index) => (
              <View key={`${entry.quote}-${index}`} style={styles.recentCard}>
                <Text style={styles.recentText} numberOfLines={3}>
                  {entry.quote}
                </Text>
              </View>
            ))}
          </ScrollView>
        )}
      </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#F5F0E8",
  },
  responsiveWrapper: {
    flex: 1,
    width: "100%",
    alignSelf: "center",
  },
  scroll: {
    paddingBottom: 40,
    paddingTop: 0,
  },
  grid: {
    marginHorizontal: 20,
    marginTop: 24,
    gap: 12,
  },
  gridRow: {
    flexDirection: "row",
    gap: 12,
  },
  card: {
    flex: 1,
    backgroundColor: "#E8DCC8",
    borderRadius: 16,
    padding: 20,
    height: 130,
    justifyContent: "space-between",
  },
  cardDisabled: {
    opacity: 0.6,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: "#2D1F0E",
  },
  cardCount: {
    fontSize: 12,
    color: "#8B5E3C",
    marginTop: 2,
  },
  cardComingSoon: {
    fontSize: 11,
    color: "#C8A882",
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "500",
    letterSpacing: 1,
    textTransform: "uppercase",
    color: "#8B5E3C",
    marginTop: 32,
    marginHorizontal: 24,
    marginBottom: 12,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 32,
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 14,
    color: "#8B5E3C",
    textAlign: "center",
  },
  recentList: {
    paddingHorizontal: 20,
    paddingRight: 20,
    gap: 12,
  },
  recentCard: {
    backgroundColor: "#2D1F0E",
    borderRadius: 12,
    padding: 16,
    width: 200,
    marginRight: 12,
    justifyContent: "flex-start",
  },
  recentText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#F5F0E8",
    lineHeight: 20,
  },
});

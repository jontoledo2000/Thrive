import ShareCard from "@/components/ShareCard";
import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { captureAndShare } from "@/src/share";
import { SavedQuoteEntry, Storage } from "@/src/storage";
import { useTheme } from "@/src/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    ToastAndroid,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ViewShot from "react-native-view-shot";

function formatDate(isoString?: string): string {
  if (!isoString) return "";
  try {
    return new Date(isoString).toLocaleDateString(undefined, {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

function showToast(message: string) {
  if (Platform.OS === "android") {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  } else {
    Alert.alert("", message);
  }
}

export default function Favorites() {
  const { theme } = useTheme();
  const { maxWidth } = useDeviceType();
  const [quotes, setQuotes] = useState<SavedQuoteEntry[]>([]);
  const [search, setSearch] = useState("");
  const shareCardRef = useRef<ViewShot>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [shareQuote, setShareQuote] = useState<{
    text: string;
    sport: string;
  } | null>(null);

  useFocusEffect(
    useCallback(() => {
      Storage.getSavedQuoteEntries().then(setQuotes);
    }, []),
  );

  const handleUnsave = async (quote: string) => {
    await Storage.removeQuote(quote);
    setQuotes((prev) => prev.filter((entry) => entry.quote !== quote));
  };

  const handleShare = async (entry: SavedQuoteEntry) => {
    if (isSharing) return;
    const modes = await Storage.getModes();
    setShareQuote({ text: entry.quote, sport: entry.sport ?? "running" });
    await new Promise((resolve) => setTimeout(resolve, 100));
    const shared = await captureAndShare(
      shareCardRef,
      () => setIsSharing(true),
      () => {
        setIsSharing(false);
        setShareQuote(null);
      },
    );
    if (shared) {
      track('quote_shared', {
        sport: entry.sport ?? 'running',
        mode: modes[0] ?? 'impulso',
      });
    }
  };

  const handleCollections = () => {
    showToast(t("favorites.collections_soon") as string);
  };

  const filtered = search.trim()
    ? quotes.filter((q) =>
        q.quote.toLowerCase().includes(search.trim().toLowerCase()),
      )
    : quotes;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.back();
          }}
          style={styles.backBtn}
          activeOpacity={0.7}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text style={[styles.backIcon, { color: theme.text }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          {t("favorites.title") as string}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Pill "Mostrar en el feed" */}
      <View style={styles.pillRow}>
        <TouchableOpacity
          style={styles.feedPill}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push("/saved/favoritesfeed");
          }}
          activeOpacity={0.8}
        >
          <Ionicons name="play-outline" size={15} color="#F5F0E8" />
          <Text style={styles.feedPillText}>
            {t("favorites.show_in_feed") as string}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Barra búsqueda */}
      <View
        style={[styles.searchBar, { backgroundColor: theme.backgroundCard }]}
      >
        <Ionicons name="search-outline" size={18} color={theme.textMuted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          style={[styles.searchInput, { color: theme.text }]}
          placeholder={t("favorites.search_placeholder") as string}
          placeholderTextColor={theme.textMuted}
          returnKeyType="search"
        />
        {search.length > 0 && (
          <TouchableOpacity
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setSearch("");
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="close-circle" size={16} color="#C8A882" />
          </TouchableOpacity>
        )}
      </View>

      {filtered.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="heart-outline" size={52} color="#C8A882" />
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
            {search
              ? (t("favorites.no_results") as string)
              : (t("favorites.empty") as string)}
          </Text>
          {!search && (
            <Text style={styles.emptyHint}>
              {t("favorites.empty_hint") as string}
            </Text>
          )}
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item, index) => `${item.quote}-${index}`}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const dateLabel = formatDate(item.savedAt);

            return (
              <TouchableOpacity
                style={[styles.card, { backgroundColor: theme.backgroundCard }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push({
                    pathname: "/saved/quotedetail",
                    params: { quote: item.quote, sport: item.sport ?? "" },
                  });
                }}
                activeOpacity={0.85}
              >
                <Text
                  style={[styles.quoteText, { color: theme.text }]}
                  numberOfLines={3}
                >
                  {item.quote}
                </Text>
                {dateLabel ? (
                  <Text style={[styles.dateText, { color: theme.textMuted }]}>
                    {dateLabel}
                  </Text>
                ) : null}
                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      handleUnsave(item.quote);
                    }}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <Ionicons name="heart" size={20} color="#D4521C" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      handleCollections();
                    }}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <Ionicons
                      name="bookmark-outline"
                      size={20}
                      color="#8B5E3C"
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      handleShare(item);
                    }}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    disabled={isSharing}
                  >
                    {isSharing && shareQuote?.text === item.quote ? (
                      <ActivityIndicator size="small" color="#D4521C" />
                    ) : (
                      <Ionicons
                        name="share-outline"
                        size={20}
                        color="#8B5E3C"
                      />
                    )}
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
      {/* SHARE CARD — rendered off-screen for capture */}
      {shareQuote && (
        <View style={styles.offScreen} pointerEvents="none">
          <ShareCard
            ref={shareCardRef}
            quote={shareQuote.text}
            sport={shareQuote.sport}
          />
        </View>
      )}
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  backBtn: {
    padding: 4,
  },
  backIcon: {
    fontSize: 22,
    color: "#2D1F0E",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "500",
    color: "#2D1F0E",
  },
  headerSpacer: {
    width: 30,
  },
  pillRow: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  feedPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#2D1F0E",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  feedPillText: {
    color: "#F5F0E8",
    fontSize: 14,
    fontWeight: "500",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8DCC8",
    borderRadius: 20,
    marginHorizontal: 20,
    marginBottom: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: "#2D1F0E",
    padding: 0,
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
    paddingBottom: 40,
  },
  offScreen: {
    position: "absolute",
    left: -9999,
    top: 0,
  },
  card: {
    backgroundColor: "#E8DCC8",
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
  },
  quoteText: {
    fontSize: 15,
    fontWeight: "500",
    color: "#2D1F0E",
    lineHeight: 22,
  },
  dateText: {
    fontSize: 11,
    color: "#8B5E3C",
    marginTop: 6,
  },
  actionsRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 16,
    marginTop: 12,
  },
});

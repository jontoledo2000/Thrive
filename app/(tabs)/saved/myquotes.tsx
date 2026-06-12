import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { MyQuote, Storage } from "@/src/storage";
import { useTheme } from "@/src/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
    ActionSheetIOS,
    Alert,
    FlatList,
    Platform,
    Share,
    StyleSheet,
    Text,
    TextInput,
    ToastAndroid,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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

export default function MyQuotes() {
  const { theme } = useTheme();
  const { maxWidth } = useDeviceType();
  const [quotes, setQuotes] = useState<MyQuote[]>([]);
  const [search, setSearch] = useState("");
  const [sortNewest, setSortNewest] = useState(true);
  const [likedQuotes, setLikedQuotes] = useState<string[]>([]);

  useFocusEffect(
    useCallback(() => {
      Storage.getMyQuotes().then(setQuotes);
      Storage.getLikedQuotes().then(setLikedQuotes);
    }, []),
  );

  const handleDelete = (id: string) => {
    Alert.alert(t("my_quotes.delete") as string, "", [
      { text: t("common.cancel") as string, style: "cancel" },
      {
        text: t("my_quotes.delete") as string,
        style: "destructive",
        onPress: async () => {
          await Storage.removeMyQuote(id);
          setQuotes((prev) => prev.filter((q) => q.id !== id));
        },
      },
    ]);
  };

  const handleDeleteAll = () => {
    Alert.alert(
      t("my_quotes.delete_all") as string,
      t("my_quotes.delete_all_confirm") as string,
      [
        { text: t("common.cancel") as string, style: "cancel" },
        {
          text: t("my_quotes.delete_all") as string,
          style: "destructive",
          onPress: async () => {
            await Storage.clearMyQuotes();
            setQuotes([]);
          },
        },
      ],
    );
  };

  const handleShare = async (text: string, author?: string) => {
    const [sport, modes] = await Promise.all([
      Storage.getSport(),
      Storage.getModes(),
    ]);
    const message = author ? `${text} — ${author}` : text;
    const result = await Share.share({ message });
    if (result.action !== Share.dismissedAction) {
      track('quote_shared', {
        sport: sport ?? 'running',
        mode: modes[0] ?? 'impulso',
      });
    }
  };

  const handleToggleLike = async (text: string) => {
    const nowLiked = await Storage.toggleLike(text);
    setLikedQuotes((prev) =>
      nowLiked ? [...prev, text] : prev.filter((q) => q !== text),
    );
  };

  const showCardMenu = (item: MyQuote) => {
    const options = [
      t("my_quotes.edit") as string,
      t("my_quotes.delete") as string,
      t("common.cancel") as string,
    ];
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options, cancelButtonIndex: 2, destructiveButtonIndex: 1 },
        (index) => {
          if (index === 0) {
            router.push({
              pathname: "/saved/addquote",
              params: {
                id: item.id,
                text: item.text,
                author: item.author ?? "",
              },
            });
          } else if (index === 1) {
            handleDelete(item.id);
          }
        },
      );
    } else {
      Alert.alert("", undefined, [
        {
          text: t("my_quotes.edit") as string,
          onPress: () =>
            router.push({
              pathname: "/saved/addquote",
              params: {
                id: item.id,
                text: item.text,
                author: item.author ?? "",
              },
            }),
        },
        {
          text: t("my_quotes.delete") as string,
          style: "destructive",
          onPress: () => handleDelete(item.id),
        },
        { text: t("common.cancel") as string, style: "cancel" },
      ]);
    }
  };

  const showHeaderMenu = () => {
    const options = [
      t("my_quotes.select_all") as string,
      t("my_quotes.delete_all") as string,
      t("common.cancel") as string,
    ];
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options, cancelButtonIndex: 2, destructiveButtonIndex: 1 },
        (index) => {
          if (index === 0) {
            showToast(t("saved.coming_soon") as string);
          } else if (index === 1) {
            handleDeleteAll();
          }
        },
      );
    } else {
      Alert.alert("", undefined, [
        {
          text: t("my_quotes.select_all") as string,
          onPress: () => showToast(t("saved.coming_soon") as string),
        },
        {
          text: t("my_quotes.delete_all") as string,
          style: "destructive",
          onPress: handleDeleteAll,
        },
        { text: t("common.cancel") as string, style: "cancel" },
      ]);
    }
  };

  const sorted = [...quotes].sort((a, b) => {
    const aTime = new Date(a.createdAt).getTime();
    const bTime = new Date(b.createdAt).getTime();
    return sortNewest ? bTime - aTime : aTime - bTime;
  });

  const filtered = search.trim()
    ? sorted.filter(
        (q) =>
          q.text.toLowerCase().includes(search.trim().toLowerCase()) ||
          (q.author ?? "").toLowerCase().includes(search.trim().toLowerCase()),
      )
    : sorted;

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
          {t("my_quotes.title") as string}
        </Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[
              styles.headerPill,
              { backgroundColor: theme.backgroundCard },
            ]}
            onPress={() => {
              Haptics.selectionAsync();
              setSortNewest((v) => !v);
            }}
            activeOpacity={0.7}
          >
            <Ionicons
              name="swap-vertical-outline"
              size={20}
              color={theme.text}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.headerPill,
              { backgroundColor: theme.backgroundCard },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              showHeaderMenu();
            }}
            activeOpacity={0.7}
          >
            <Ionicons
              name="ellipsis-horizontal-outline"
              size={20}
              color={theme.text}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      {filtered.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="create-outline" size={52} color="#C8A882" />
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
            {search
              ? (t("favorites.no_results") as string)
              : (t("my_quotes.empty") as string)}
          </Text>
          {!search && (
            <Text style={styles.emptyHint}>
              {t("my_quotes.empty_hint") as string}
            </Text>
          )}
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const dateLabel = formatDate(item.createdAt);
            const isLiked = likedQuotes.includes(item.text);
            return (
              <TouchableOpacity
                style={[styles.card, { backgroundColor: theme.backgroundCard }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push({
                    pathname: "/saved/quotedetail",
                    params: {
                      quote: item.text,
                      myQuoteId: item.id,
                      author: item.author ?? "",
                    },
                  });
                }}
                activeOpacity={0.85}
              >
                <TouchableOpacity
                  style={styles.cardMenuBtn}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    showCardMenu(item);
                  }}
                  hitSlop={{ top: 13, bottom: 13, left: 13, right: 13 }}
                >
                  <Ionicons
                    name="ellipsis-horizontal"
                    size={18}
                    color={theme.textMuted}
                  />
                </TouchableOpacity>
                <Text
                  style={[styles.quoteText, { color: theme.text }]}
                  numberOfLines={4}
                >
                  {item.text}
                </Text>
                {item.author ? (
                  <Text style={[styles.authorText, { color: theme.textMuted }]}>
                    — {item.author}
                  </Text>
                ) : null}
                {dateLabel ? (
                  <Text style={[styles.dateText, { color: theme.textMuted }]}>
                    {dateLabel}
                  </Text>
                ) : null}
                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      handleToggleLike(item.text);
                    }}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <Ionicons
                      name={isLiked ? "heart" : "heart-outline"}
                      size={20}
                      color={isLiked ? "#D4521C" : "#8B5E3C"}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      showToast(t("saved.coming_soon") as string);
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
                      handleShare(item.text, item.author);
                    }}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <Ionicons name="share-outline" size={20} color="#8B5E3C" />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Search bar */}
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
            hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
          >
            <Ionicons name="close-circle" size={16} color="#C8A882" />
          </TouchableOpacity>
        )}
      </View>

      {/* Add quote pill */}
      <TouchableOpacity
        style={styles.addPill}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push("/saved/addquote");
        }}
        activeOpacity={0.85}
      >
        <Ionicons name="add-outline" size={18} color="#F5F0E8" />
        <Text style={styles.addPillText}>{t("my_quotes.add") as string}</Text>
      </TouchableOpacity>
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
  headerActions: {
    flexDirection: "row",
    gap: 8,
  },
  headerPill: {
    backgroundColor: "#E8DCC8",
    borderRadius: 22,
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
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
    paddingBottom: 140,
  },
  card: {
    backgroundColor: "#E8DCC8",
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
  },
  cardMenuBtn: {
    position: "absolute",
    top: 14,
    right: 14,
    zIndex: 1,
    padding: 4,
  },
  quoteText: {
    fontSize: 15,
    fontWeight: "500",
    color: "#2D1F0E",
    lineHeight: 22,
    paddingRight: 28,
  },
  authorText: {
    fontSize: 12,
    color: "#8B5E3C",
    fontStyle: "italic",
    marginTop: 6,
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
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8DCC8",
    borderRadius: 20,
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 10,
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
  addPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#2D1F0E",
    borderRadius: 20,
    marginHorizontal: 20,
    marginBottom: 16,
    paddingVertical: 14,
  },
  addPillText: {
    color: "#F5F0E8",
    fontSize: 15,
    fontWeight: "500",
  },
});

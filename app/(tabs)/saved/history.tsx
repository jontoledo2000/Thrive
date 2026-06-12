import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { Storage } from "@/src/storage";
import { useTheme } from "@/src/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
    Alert,
    FlatList,
    Platform,
    Share,
    StyleSheet,
    Text,
    ToastAndroid,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function showToast(message: string) {
  if (Platform.OS === "android") {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  } else {
    Alert.alert("", message);
  }
}

export default function History() {
  const { theme } = useTheme();
  const { maxWidth } = useDeviceType();
  const [history, setHistory] = useState<string[]>([]);
  const [savedQuotes, setSavedQuotes] = useState<Set<string>>(new Set());

  useFocusEffect(
    useCallback(() => {
      async function load() {
        const [hist, saved] = await Promise.all([
          Storage.getHistory(),
          Storage.getSavedQuotes(),
        ]);
        setHistory(hist);
        setSavedQuotes(new Set(saved));
      }
      load();
    }, []),
  );

  const handleToggleSave = async (quote: string) => {
    const isSaved = savedQuotes.has(quote);
    if (isSaved) {
      await Storage.removeQuote(quote);
      setSavedQuotes((prev) => {
        const next = new Set(prev);
        next.delete(quote);
        return next;
      });
    } else {
      await Storage.saveQuote(quote);
      setSavedQuotes((prev) => new Set(prev).add(quote));
    }
  };

  const handleShare = async (quote: string) => {
    const [sport, modes] = await Promise.all([
      Storage.getSport(),
      Storage.getModes(),
    ]);
    const result = await Share.share({ message: quote });
    if (result.action !== Share.dismissedAction) {
      track('quote_shared', {
        sport: sport ?? 'running',
        mode: modes[0] ?? 'impulso',
      });
    }
  };

  const handleCollections = () => {
    showToast(t("favorites.collections_soon") as string);
  };

  const handleClear = () => {
    Alert.alert(
      t("saved.clear_history") as string,
      t("saved.clear_history_confirm") as string,
      [
        { text: t("common.cancel") as string, style: "cancel" },
        {
          text: t("saved.clear_history") as string,
          style: "destructive",
          onPress: async () => {
            await Storage.clearHistory();
            setHistory([]);
          },
        },
      ],
    );
  };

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
          {t("saved.history") as string}
        </Text>
        <View style={styles.spacer} />
      </View>

      {history.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="time-outline" size={48} color="#C8A882" />
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
            {t("saved.history_empty") as string}
          </Text>
        </View>
      ) : (
        <FlatList
          data={history}
          keyExtractor={(item, index) => `${item}-${index}`}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            <TouchableOpacity
              style={styles.clearBtn}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                handleClear();
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.clearBtnText}>
                {t("saved.clear_history") as string}
              </Text>
            </TouchableOpacity>
          }
          renderItem={({ item }) => (
            <View style={styles.darkCard}>
              <Text style={styles.quoteText}>{item}</Text>
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    handleToggleSave(item);
                  }}
                  hitSlop={{ top: 13, bottom: 13, left: 13, right: 13 }}
                >
                  <Ionicons
                    name={savedQuotes.has(item) ? "heart" : "heart-outline"}
                    size={18}
                    color="#D4521C"
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    handleCollections();
                  }}
                  hitSlop={{ top: 13, bottom: 13, left: 13, right: 13 }}
                >
                  <Ionicons name="bookmark-outline" size={18} color="#C8A882" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    handleShare(item);
                  }}
                  hitSlop={{ top: 13, bottom: 13, left: 13, right: 13 }}
                >
                  <Ionicons name="share-outline" size={18} color="#C8A882" />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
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
    paddingBottom: 16,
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
  spacer: {
    width: 30,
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
  list: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 12,
  },
  darkCard: {
    backgroundColor: "#2D1F0E",
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  quoteText: {
    fontSize: 15,
    fontWeight: "400",
    color: "#F5F0E8",
    lineHeight: 22,
  },
  actionsRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 16,
  },
  clearBtn: {
    marginTop: 24,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: "#3D1212",
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
  },
  clearBtnText: {
    color: "#FF6B6B",
    fontSize: 15,
    fontWeight: "600",
  },
});

import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { Storage } from "@/src/storage";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Animated,
    PanResponder,
    Share,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function FavoritesFeed() {
  const insets = useSafeAreaInsets();
  const { maxWidth } = useDeviceType();
  const [quotes, setQuotes] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [likedQuotes, setLikedQuotes] = useState<Set<string>>(new Set());
  const isAnimating = useRef(false);

  const opacity = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    async function load() {
      const [entries, liked] = await Promise.all([
        Storage.getSavedQuotes(),
        Storage.getLikedQuotes(),
      ]);
      setQuotes(entries);
      setLikedQuotes(new Set(liked));
    }
    load();
  }, []);

  const changeQuote = (direction: "up" | "down") => {
    if (isAnimating.current || quotes.length === 0) return;
    isAnimating.current = true;

    const outY = direction === "up" ? -20 : 20;
    const inY = direction === "up" ? 20 : -20;

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: outY,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setCurrentIndex((prev) => {
        return direction === "up"
          ? (prev + 1) % quotes.length
          : (prev - 1 + quotes.length) % quotes.length;
      });
      translateY.setValue(inY);
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        isAnimating.current = false;
      });
    });
  };

  const changeQuoteRef = useRef(changeQuote);
  changeQuoteRef.current = changeQuote;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gs) =>
        Math.abs(gs.dy) > 10 && Math.abs(gs.dy) > Math.abs(gs.dx),
      onPanResponderRelease: (_, gs) => {
        if (gs.dy < -50) changeQuoteRef.current("up");
        else if (gs.dy > 50) changeQuoteRef.current("down");
      },
    }),
  ).current;

  const handleToggleLike = async (quote: string) => {
    const nowLiked = await Storage.toggleLike(quote);
    setLikedQuotes((prev) => {
      const next = new Set(prev);
      if (nowLiked) next.add(quote);
      else next.delete(quote);
      return next;
    });
  };

  const handleShare = async (quote: string) => {
    const [sport, modes] = await Promise.all([
      Storage.getSport(),
      Storage.getModes(),
    ]);
    const message =
      (t("home.share_message", { quote }) as string) || `${quote} — Thrive`;
    const result = await Share.share({ message });
    if (result.action !== Share.dismissedAction) {
      track('quote_shared', {
        sport: sport ?? 'running',
        mode: modes[0] ?? 'impulso',
      });
    }
  };

  if (quotes.length === 0) {
    return (
      <View style={styles.screen}>
        <View style={[styles.responsiveWrapper, { maxWidth }]}>
          <TouchableOpacity
            style={[styles.closeBtn, { top: insets.top + 8 }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.back();
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={24} color="#8B5E3C" />
          </TouchableOpacity>
          <View style={styles.center}>
            <Ionicons name="heart-outline" size={48} color="#3A3226" />
            <Text style={styles.emptyText}>{t("favorites.empty") as string}</Text>
          </View>
        </View>
      </View>
    );
  }

  const currentQuote = quotes[currentIndex];
  const isLiked = likedQuotes.has(currentQuote);

  return (
    <View style={styles.screen} {...panResponder.panHandlers}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
      {/* Etiqueta */}
      <View style={[styles.topLabel, { top: insets.top + 10 }]}>
        <Ionicons name="heart" size={11} color="#D4521C" />
        <Text style={styles.feedLabel}>
          {(t("favorites.title") as string).toUpperCase()}
        </Text>
      </View>

      {/* Botón cerrar */}
      <TouchableOpacity
        style={[styles.closeBtn, { top: insets.top + 8 }]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.back();
        }}
        activeOpacity={0.7}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="close" size={24} color="#8B5E3C" />
      </TouchableOpacity>

      {/* Frase */}
      <View style={styles.center} pointerEvents="none">
        <Animated.Text
          style={[styles.quoteText, { opacity, transform: [{ translateY }] }]}
        >
          {currentQuote}
        </Animated.Text>
        <Animated.View style={[styles.accentLine, { opacity }]} />
      </View>

      {/* Contador */}
      <Text style={styles.counter}>
        {currentIndex + 1} / {quotes.length}
      </Text>

      {/* Acciones */}
      <View style={styles.actions}>
        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            handleToggleLike(currentQuote);
          }}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={styles.actionBtn}
        >
          <Ionicons
            name={isLiked ? "heart" : "heart-outline"}
            size={32}
            color="#D4521C"
          />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            handleShare(currentQuote);
          }}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={styles.actionBtn}
        >
          <Ionicons name="share-outline" size={32} color="#8B5E3C" />
        </TouchableOpacity>
      </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#1C1510",
  },
  responsiveWrapper: {
    flex: 1,
    width: "100%",
    alignSelf: "center",
  },
  topLabel: {
    position: "absolute",
    left: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    zIndex: 10,
  },
  feedLabel: {
    fontSize: 11,
    letterSpacing: 2,
    color: "#D4521C",
    fontWeight: "600",
  },
  closeBtn: {
    position: "absolute",
    right: 24,
    zIndex: 10,
    padding: 4,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  quoteText: {
    fontSize: 28,
    fontWeight: "500",
    color: "#F5F0E8",
    lineHeight: 38,
  },
  accentLine: {
    width: 32,
    height: 2,
    backgroundColor: "#D4521C",
    marginTop: 32,
  },
  emptyText: {
    fontSize: 16,
    color: "#3A3226",
    marginTop: 16,
  },
  counter: {
    position: "absolute",
    bottom: 140,
    right: 24,
    fontSize: 11,
    color: "#3A3226",
    letterSpacing: 1,
  },
  actions: {
    position: "absolute",
    bottom: 80,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 36,
  },
  actionBtn: {
    padding: 10,
  },
});

import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { Storage } from "@/src/storage";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
    Share,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function QuoteDetail() {
  const insets = useSafeAreaInsets();
  const { maxWidth } = useDeviceType();
  const { quote, sport, myQuoteId, author } = useLocalSearchParams<{
    quote: string;
    sport?: string;
    myQuoteId?: string;
    author?: string;
  }>();
  const [isLiked, setIsLiked] = useState(false);

  useEffect(() => {
    if (!quote) return;
    Storage.getLikedQuotes().then((liked) => setIsLiked(liked.includes(quote)));
  }, [quote]);

  const handleToggleLike = async () => {
    if (!quote) return;
    const nowLiked = await Storage.toggleLike(quote);
    setIsLiked(nowLiked);
  };

  const handleShare = async () => {
    if (!quote) return;
    const modes = await Storage.getModes();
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

  if (!quote) return null;

  const isMyQuote = !!myQuoteId;
  const sportLabel =
    !isMyQuote && sport
      ? (
          (t(`onboarding.sport.sports.${sport}`) as string) ?? sport
        ).toUpperCase()
      : null;

  return (
    <View style={styles.screen}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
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

      {/* Etiqueta deporte (solo para frases del banco) */}
      {sportLabel ? (
        <Text style={[styles.sportLabel, { top: insets.top + 12 }]}>
          {sportLabel}
        </Text>
      ) : null}

      {/* Frase centrada */}
      <View style={styles.center} pointerEvents="none">
        <Text style={styles.quoteText}>{quote}</Text>
        {author ? <Text style={styles.authorText}>— {author}</Text> : null}
        <View style={styles.accentLine} />
      </View>

      {/* Acciones flotantes */}
      <View style={styles.actions}>
        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            handleToggleLike();
          }}
          style={styles.actionBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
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
            handleShare();
          }}
          style={styles.actionBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Ionicons name="share-outline" size={32} color="#D4521C" />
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
  closeBtn: {
    position: "absolute",
    right: 24,
    zIndex: 10,
    padding: 4,
  },
  sportLabel: {
    position: "absolute",
    left: 24,
    fontSize: 11,
    letterSpacing: 2,
    color: "#D4521C",
    textTransform: "uppercase",
    fontWeight: "600",
    zIndex: 10,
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
  authorText: {
    fontSize: 16,
    color: "#8B5E3C",
    fontStyle: "italic",
    marginTop: 16,
  },
  accentLine: {
    width: 32,
    height: 2,
    backgroundColor: "#D4521C",
    marginTop: 32,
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

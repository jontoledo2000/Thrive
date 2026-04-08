import { OnboardingButton } from "@/components/OnboardingButton";
import { ScreenHeader } from "@/components/ScreenHeader";
import {
    getAnnualPackage,
    purchasePackage,
    restorePurchases,
} from "@/src/revenue";
import { Storage } from "@/src/storage";
import { useTheme } from "@/src/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Alert,
    Animated,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { PurchasesPackage } from "react-native-purchases";
import { SafeAreaView } from "react-native-safe-area-context";

const TIMELINE_ICONS = [
  "lock-open-outline",
  "notifications-outline",
  "star-outline",
] as const;

const TIMELINE = [
  {
    icon: TIMELINE_ICONS[0],
    title: "Hoy — Prueba gratis",
    desc: "Acceso completo sin cargo. Cancela cuando quieras.",
    active: true,
  },
  {
    icon: TIMELINE_ICONS[1],
    title: "Día 2 — Recordatorio",
    desc: "Te avisamos antes de que finalice el periodo de prueba.",
    active: false,
  },
  {
    icon: TIMELINE_ICONS[2],
    title: "Día 3 — Premium",
    desc: "Continúa con acceso ilimitado a todas las funciones.",
    active: false,
  },
];

const PLAN_ITEMS = [
  { icon: "flash-outline" as const, text: "Todos los modos de motivación" },
  { icon: "barbell-outline" as const, text: "Frases por deporte sin límite" },
  {
    icon: "notifications-outline" as const,
    text: "Recordatorios personalizados",
  },
];

export default function PaywallModal() {
  const router = useRouter();
  const { theme } = useTheme();
  const [pkg, setPkg] = useState<PurchasesPackage | null>(null);
  const [loading, setLoading] = useState(false);
  const [priceString, setPriceString] = useState("19,99€/año");

  const planOpacity = useRef(new Animated.Value(0)).current;
  const timelineOpacity = useRef(new Animated.Value(0)).current;
  const timelineY = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    getAnnualPackage().then((p) => {
      if (p) {
        setPkg(p);
        setPriceString(p.product.priceString + "/año");
      }
    });

    Animated.timing(planOpacity, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true,
    }).start();

    const t1 = setTimeout(() => {
      Animated.parallel([
        Animated.timing(timelineOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(timelineY, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }, 300);

    return () => clearTimeout(t1);
  }, []);

  async function handlePurchase() {
    setLoading(true);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (pkg) {
      const success = await purchasePackage(pkg);
      if (success) {
        await Storage.setPremium(true);
        setLoading(false);
        router.back();
        return;
      }
    } else {
      // Fallback desarrollo — sin RevenueCat disponible en Expo Go
      await Storage.setPremium(true);
      setLoading(false);
      router.back();
      return;
    }
    setLoading(false);
  }

  async function handleRestore() {
    setLoading(true);
    const success = await restorePurchases();
    if (success) {
      await Storage.setPremium(true);
      setLoading(false);
      router.back();
    } else {
      setLoading(false);
      Alert.alert(
        "Sin compras",
        "No encontramos compras anteriores asociadas a tu cuenta de App Store.",
      );
    }
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <ScreenHeader
        title="Premium"
        onBack={() => router.back()}
        rightElement={
          <TouchableOpacity
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.back();
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="close" size={22} color={theme.text} />
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>THRIVE PREMIUM</Text>
          <Text style={[styles.heading, { color: theme.text }]}>
            Desbloquea{" "}
            <Text style={styles.headingAccent}>todo tu potencial</Text>
          </Text>
          <Text style={[styles.subheading, { color: theme.textSecondary }]}>
            Accede a todos los modos, deportes y recordatorios ilimitados.
          </Text>
        </View>

        <Animated.View style={[styles.planCard, { opacity: planOpacity }]}>
          <Text style={styles.planLabel}>INCLUYE</Text>
          {PLAN_ITEMS.map((item, i) => (
            <View key={i}>
              {i > 0 && <View style={styles.separator} />}
              <View style={styles.planRow}>
                <Ionicons name={item.icon} size={16} color="#D4521C" />
                <Text style={styles.planItemText}>{item.text}</Text>
              </View>
            </View>
          ))}
        </Animated.View>

        <Animated.View
          style={[
            styles.timeline,
            {
              opacity: timelineOpacity,
              transform: [{ translateY: timelineY }],
            },
          ]}
        >
          {TIMELINE.map((step, i) => (
            <View key={i} style={styles.timelineRow}>
              <View style={styles.timelineLeft}>
                <View
                  style={[
                    styles.timelineCircle,
                    step.active
                      ? styles.timelineCircleActive
                      : { backgroundColor: theme.backgroundCard },
                  ]}
                >
                  <Ionicons
                    name={step.icon}
                    size={18}
                    color={step.active ? "#FFF5EE" : "#8B5E3C"}
                  />
                </View>
                {i < TIMELINE.length - 1 && (
                  <View
                    style={[
                      styles.timelineConnector,
                      { backgroundColor: theme.backgroundCard },
                    ]}
                  />
                )}
              </View>
              <View style={styles.timelineContent}>
                <Text style={[styles.timelineTitle, { color: theme.text }]}>
                  {step.title}
                </Text>
                <Text
                  style={[styles.timelineDesc, { color: theme.textSecondary }]}
                >
                  {step.desc}
                </Text>
              </View>
            </View>
          ))}
        </Animated.View>

        <Text style={[styles.price, { color: theme.textMuted }]}>
          {priceString} · Cancela cuando quieras
        </Text>
      </ScrollView>

      <View style={styles.bottom}>
        <Text style={[styles.noPayment, { color: theme.textMuted }]}>
          Sin cargo hoy. Cancela en cualquier momento.
        </Text>
        <OnboardingButton
          label={loading ? "Procesando..." : "Prueba gratis 3 días →"}
          onPress={handlePurchase}
          disabled={loading}
          variant="primary"
        />
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ paddingVertical: 12, alignItems: "center", marginTop: 4 }}
          activeOpacity={0.7}
        >
          <Text style={{ fontSize: 13, color: "#C8A882" }}>
            {"Quizás más tarde"}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            handleRestore();
          }}
          disabled={loading}
        >
          <Text style={styles.restore}>Restaurar compras</Text>
        </TouchableOpacity>
        <Text style={styles.legal}>
          Al continuar aceptas los Términos de uso y la Política de privacidad.
          La suscripción se renueva automáticamente salvo que se cancele.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F0E8" },
  scroll: { paddingBottom: 8 },
  header: { paddingHorizontal: 28, paddingTop: 16 },
  eyebrow: {
    fontSize: 12,
    color: "#C8A882",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  heading: {
    fontSize: 26,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 32,
  },
  headingAccent: { color: "#D4521C" },
  subheading: { fontSize: 14, color: "#6B5A40", marginTop: 10, lineHeight: 20 },
  planCard: {
    backgroundColor: "#2D1F0E",
    borderRadius: 20,
    marginHorizontal: 24,
    marginTop: 24,
    padding: 20,
  },
  planLabel: {
    fontSize: 10,
    color: "#8B5E3C",
    letterSpacing: 1.5,
    textTransform: "uppercase",
    marginBottom: 12,
  },
  planRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
  },
  planItemText: { fontSize: 13, color: "#F5F0E8", flex: 1 },
  separator: { height: 0.5, backgroundColor: "#3A3226" },
  timeline: { marginHorizontal: 24, marginTop: 24 },
  timelineRow: { flexDirection: "row", gap: 16 },
  timelineLeft: { alignItems: "center", width: 40 },
  timelineCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E8DCC8",
    alignItems: "center",
    justifyContent: "center",
  },
  timelineCircleActive: { backgroundColor: "#D4521C" },
  timelineConnector: {
    width: 2,
    flex: 1,
    minHeight: 16,
    backgroundColor: "#E8DCC8",
    marginVertical: 4,
  },
  timelineContent: { flex: 1, paddingBottom: 20 },
  timelineTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#2D1F0E",
    marginTop: 10,
  },
  timelineDesc: {
    fontSize: 13,
    color: "#6B5A40",
    marginTop: 3,
    lineHeight: 18,
  },
  price: {
    fontSize: 13,
    color: "#8B5E3C",
    textAlign: "center",
    marginTop: 20,
    marginBottom: 8,
  },
  bottom: { paddingHorizontal: 24, paddingBottom: 16, paddingTop: 8 },
  noPayment: {
    fontSize: 13,
    color: "#8B5E3C",
    textAlign: "center",
    marginBottom: 12,
  },
  restore: {
    fontSize: 12,
    color: "#C8A882",
    textAlign: "center",
    marginTop: 8,
  },
  legal: { fontSize: 11, color: "#C8A882", textAlign: "center", marginTop: 8 },
});

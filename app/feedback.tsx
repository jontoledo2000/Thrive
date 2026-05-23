import { OnboardingButton } from "@/components/OnboardingButton";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useDeviceType } from "@/src/device";
import { Storage } from "@/src/storage";
import { t } from "@/src/i18n";
import { useTheme } from "@/src/ThemeContext";
import { usePremium } from "@/src/usePremium";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const TYPES = [
  { id: "suggestion", labelKey: "feedback.type_suggestion", emoji: "💡" },
  { id: "bug", labelKey: "feedback.type_bug", emoji: "🐛" },
  { id: "praise", labelKey: "feedback.type_praise", emoji: "⭐" },
  { id: "other", labelKey: "feedback.type_other", emoji: "💬" },
] as const;

type FeedbackType = (typeof TYPES)[number]["id"];

export default function FeedbackScreen() {
  const { theme } = useTheme();
  const { isPremium } = usePremium();
  const { maxWidth } = useDeviceType();
  const [selectedType, setSelectedType] = useState<FeedbackType>("suggestion");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [sending, setSending] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [sport, setSport] = useState("running");

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true,
    }).start();
    Storage.getSport().then((s) => s && setSport(s));
  }, []);

  async function handleSend() {
    if (message.trim().length < 10) return;
    setSending(true);

    const typeLabel = t(`feedback.type_${selectedType}`) as string;
    const subject = encodeURIComponent(`[Thrive Feedback] ${typeLabel}`);
    const body = encodeURIComponent(
      `${t("feedback.email.type") as string}: ${typeLabel}\n` +
        `${t("feedback.email.user_email") as string}: ${email || (t("feedback.email.not_provided") as string)}\n\n` +
        `${t("feedback.email.message") as string}:\n${message}\n\n` +
        `---\n` +
        `${t("feedback.email.app") as string}: Thrive\n` +
        `${t("feedback.email.version") as string}: 1.0.0\n` +
        `${t("feedback.email.sport") as string}: ${sport}\n` +
        `${t("feedback.email.premium") as string}: ${isPremium ? (t("feedback.email.yes") as string) : (t("feedback.email.no") as string)}`,
    );

    const mailURL = `mailto:thrivefitness.app@gmail.com?subject=${subject}&body=${body}`;

    try {
      const canOpen = await Linking.canOpenURL(mailURL);
      if (canOpen) {
        await Linking.openURL(mailURL);
        setShowSuccess(true);
        setMessage("");
        setEmail("");
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        Alert.alert(
          t("feedback.no_mail_title") as string,
          t("feedback.no_mail_message") as string,
          [{ text: "OK" }],
        );
      }
    } catch {
      Alert.alert(
        t("feedback.no_mail_title") as string,
        t("feedback.no_mail_message") as string,
        [{ text: "OK" }],
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: theme.background }]}
      edges={["top", "bottom"]}
    >
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
      <ScreenHeader
        title={t("feedback.title") as string}
        onBack={() => router.back()}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {showSuccess ? (
            <Animated.View style={[styles.successContainer, { opacity: fadeAnim }]}>
              <Text style={styles.successIcon}>✉️</Text>
              <Text style={[styles.successTitle, { color: theme.text }]}>
                {t("feedback.success_title") as string}
              </Text>
              <Text style={[styles.successSubtitle, { color: theme.textMuted }]}>
                {t("feedback.success_subtitle") as string}
              </Text>
              <OnboardingButton
                label={t("feedback.back") as string}
                onPress={() => router.back()}
                variant="secondary"
              />
            </Animated.View>
          ) : (
            <Animated.View style={{ opacity: fadeAnim }}>
              <Text style={[styles.heading, { color: theme.text }]}>
                {t("feedback.heading") as string}
              </Text>
              <Text style={[styles.subheading, { color: theme.textMuted }]}>
                {t("feedback.subheading") as string}
              </Text>

              {/* Type pills */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.pillsScroll}
                contentContainerStyle={styles.pillsContent}
              >
                {TYPES.map((type) => {
                  const selected = selectedType === type.id;
                  return (
                    <TouchableOpacity
                      key={type.id}
                      onPress={() => {
                        setSelectedType(type.id);
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      }}
                      activeOpacity={0.75}
                      style={[
                        styles.pill,
                        {
                          backgroundColor: selected
                            ? "#2D1F0E"
                            : theme.backgroundCard,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.pillText,
                          {
                            color: selected ? "#F5F0E8" : theme.textSecondary,
                          },
                        ]}
                      >
                        {type.emoji} {t(type.labelKey) as string}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Message input */}
              <TextInput
                style={[
                  styles.textArea,
                  {
                    backgroundColor: theme.backgroundCard,
                    color: theme.text,
                    borderColor: isFocused ? "#D4521C" : theme.border,
                  },
                ]}
                placeholder={t("feedback.placeholder") as string}
                placeholderTextColor={theme.textMuted}
                multiline
                numberOfLines={6}
                maxLength={500}
                value={message}
                onChangeText={setMessage}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                textAlignVertical="top"
              />
              <Text style={[styles.charCount, { color: theme.textMuted }]}>
                {message.length}/500
              </Text>

              {/* Email input */}
              <TextInput
                style={[
                  styles.emailInput,
                  {
                    backgroundColor: theme.backgroundCard,
                    color: theme.text,
                    borderColor: theme.border,
                  },
                ]}
                placeholder={t("feedback.email_placeholder") as string}
                placeholderTextColor={theme.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />

              <View style={styles.sendButton}>
                <OnboardingButton
                  label={
                    sending
                      ? (t("feedback.sending") as string)
                      : (t("feedback.send") as string)
                  }
                  onPress={handleSend}
                  disabled={message.trim().length < 10 || sending}
                  variant="primary"
                />
              </View>
            </Animated.View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  responsiveWrapper: { flex: 1, width: "100%", alignSelf: "center" },
  flex: { flex: 1 },
  content: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
  },
  heading: {
    fontSize: 22,
    fontWeight: "500",
  },
  subheading: {
    fontSize: 14,
    marginTop: 8,
    lineHeight: 20,
  },
  pillsScroll: {
    marginTop: 20,
  },
  pillsContent: {
    gap: 8,
    paddingRight: 4,
  },
  pill: {
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: "center",
  },
  pillText: {
    fontSize: 13,
  },
  textArea: {
    height: 160,
    borderRadius: 14,
    padding: 14,
    fontSize: 15,
    lineHeight: 22,
    borderWidth: 1.5,
    marginTop: 16,
  },
  charCount: {
    fontSize: 11,
    textAlign: "right",
    marginTop: 6,
  },
  emailInput: {
    height: 48,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 15,
    borderWidth: 1.5,
    marginTop: 10,
  },
  sendButton: {
    marginTop: 24,
  },
  successContainer: {
    alignItems: "center",
    paddingTop: 60,
    gap: 16,
  },
  successIcon: {
    fontSize: 56,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: "500",
    textAlign: "center",
  },
  successSubtitle: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 8,
  },
});

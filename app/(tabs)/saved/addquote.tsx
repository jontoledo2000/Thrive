import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { Storage } from "@/src/storage";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function AddQuote() {
  const { maxWidth } = useDeviceType();
  const params = useLocalSearchParams<{
    id?: string;
    text?: string;
    author?: string;
  }>();
  const isEditMode = !!params.id;

  const [quoteText, setQuoteText] = useState(params.text ?? "");
  const [author, setAuthor] = useState(params.author ?? "");

  const canSave = quoteText.trim().length > 0;

  const handleSave = async () => {
    if (!canSave) return;
    if (isEditMode) {
      await Storage.updateMyQuote(params.id!, {
        text: quoteText.trim(),
        author: author.trim() || undefined,
      });
    } else {
      await Storage.addMyQuote({
        text: quoteText.trim(),
        author: author.trim() || undefined,
        createdAt: new Date().toISOString(),
      });
    }
    router.back();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={0}
      >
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
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {isEditMode
              ? (t("my_quotes.edit_title") as string)
              : (t("my_quotes.add_title") as string)}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.subtitle}>
            {t("my_quotes.subtitle") as string}
          </Text>

          {/* Campo Frase */}
          <View style={styles.fieldBlock}>
            <TextInput
              value={quoteText}
              onChangeText={setQuoteText}
              style={styles.input}
              placeholder={t("my_quotes.placeholder_quote") as string}
              placeholderTextColor="#C8A882"
              multiline
              maxLength={150}
              textAlignVertical="top"
            />
            <Text style={styles.counter}>{quoteText.length}/150</Text>
          </View>

          {/* Campo Autor */}
          <View style={styles.fieldBlock}>
            <TextInput
              value={author}
              onChangeText={setAuthor}
              style={[styles.input, styles.inputSingleLine]}
              placeholder={t("my_quotes.placeholder_author") as string}
              placeholderTextColor="#C8A882"
              maxLength={50}
              returnKeyType="done"
            />
          </View>
        </ScrollView>

        {/* Botón Guardar */}
        <TouchableOpacity
          style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            handleSave();
          }}
          disabled={!canSave}
          activeOpacity={0.85}
        >
          <Text style={styles.saveBtnText}>
            {isEditMode
              ? (t("my_quotes.save_changes") as string)
              : (t("my_quotes.save") as string)}
          </Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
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
  flex: {
    flex: 1,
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
  headerSpacer: {
    width: 30,
  },
  scroll: {
    paddingHorizontal: 24,
    paddingBottom: 120,
  },
  subtitle: {
    fontSize: 15,
    color: "#6B5A40",
    marginTop: 16,
    marginBottom: 28,
    lineHeight: 22,
  },
  fieldBlock: {
    marginBottom: 20,
  },
  input: {
    backgroundColor: "#E8DCC8",
    borderRadius: 14,
    padding: 16,
    fontSize: 16,
    color: "#2D1F0E",
    minHeight: 110,
    textAlignVertical: "top",
  },
  inputSingleLine: {
    minHeight: undefined,
    height: 52,
  },
  counter: {
    marginTop: 6,
    alignSelf: "flex-end",
    fontSize: 12,
    color: "#8B5E3C",
  },
  saveBtn: {
    position: "absolute",
    bottom: 40,
    left: 20,
    right: 20,
    backgroundColor: "#D4521C",
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
  },
  saveBtnDisabled: {
    backgroundColor: "#C8A882",
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#FFF5EE",
  },
});

import { ReactNode, useEffect, useState } from "react";
import { ActivityIndicator, Keyboard, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import BannerAdSlot from "../ads/BannerAdSlot";
import { ScreenHeader } from "../design";
import { useColors } from "../../theme/colors";
import { useAuth } from "../../hooks/useAuth";
import { CONTENT_MAX_WIDTH } from "../../theme/responsive";

/**
 * Wrapper for screens pushed above the tabs.
 * The screen frame appears immediately and its content renders on the next frame,
 * so a tap is answered at once even for heavy screens. Content is centred on tablets.
 */
export default function StackLayout({
  children,
  title,
  guestTitle,
  showAd = true,
  padTop = true,
}: {
  children: ReactNode;
  title?: string;
  /** Header shown only when signed out, for screens whose sign-in prompt has no back button. */
  guestTitle?: string;
  showAd?: boolean;
  /** Set false for screens that already pad for the status bar themselves. */
  padTop?: boolean;
}) {
  const colors = useColors();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { user } = useAuth();
  const headerTitle = title ?? (user ? undefined : guestTitle);
  const [ready, setReady] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardOpen(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardOpen(false));
    return () => {
      cancelAnimationFrame(frame);
      show.remove();
      hide.remove();
    };
  }, []);

  const adVisible = showAd && !route.params?.hideAdBar && !keyboardOpen;

  return (
    <SafeAreaView
      edges={padTop ? ["top", "left", "right", "bottom"] : ["left", "right", "bottom"]}
      style={[styles.fill, { backgroundColor: colors.background }]}
    >
      <View style={styles.column}>
        {headerTitle ? <ScreenHeader title={headerTitle} onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined} /> : null}
        {ready ? (
          children
        ) : (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.primary} />
          </View>
        )}
      </View>
      {adVisible ? <BannerAdSlot variant="sticky" /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  column: { flex: 1, width: "100%", maxWidth: CONTENT_MAX_WIDTH, alignSelf: "center" },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
});

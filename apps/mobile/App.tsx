import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useFonts } from "expo-font";
import "./src/global.css";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import AppNavigator from "./src/navigation/AppNavigator";
import { colors } from "./src/theme/colors";
import AppProviders from "./src/AppProviders";
import { SUPABASE_CONFIG_OK } from "./src/integrations/supabase/client";
import React, { useEffect } from "react";
import * as Location from "expo-location";
import * as Contacts from "expo-contacts";
import { useForceUpdate } from "./src/hooks/useForceUpdate";
import ForceUpdateScreen from "./src/components/ForceUpdateScreen";

export default function App() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  // Request location permission first, then contacts permission sequentially on app startup
  useEffect(() => {
    (async () => {
      await Location.requestForegroundPermissionsAsync();
      await Contacts.requestPermissionsAsync();
    })();
  }, []);

  // The version check runs in the background; the app opens without waiting for it.
  const {
    mustUpdate,
    shouldUpdate,
    updateUrl,
    message,
    dismiss,
  } = useForceUpdate();

  if (!fontsLoaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  // Hard block — user MUST update
  if (mustUpdate) {
    return <ForceUpdateScreen updateUrl={updateUrl} message={message} />;
  }

  // Soft nudge — user can dismiss
  if (shouldUpdate) {
    return (
      <ForceUpdateScreen
        updateUrl={updateUrl}
        message={message || "A newer version of Instantly Cards is available. We recommend updating for the best experience."}
        canSkip
        onSkip={dismiss}
      />
    );
  }

  if (!SUPABASE_CONFIG_OK) {
    return (
      <View style={styles.loading}>
        <Text style={styles.debugText}>Missing Supabase config</Text>
        <Text style={styles.debugSubText}>
          Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in EAS secrets.
        </Text>
        <StatusBar style="auto" />
      </View>
    );
  }

  return (
    <>
      <AppProviders>
        <AppNavigator />
      </AppProviders>
      <StatusBar style="auto" />
    </>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
    paddingHorizontal: 24,
  },
  debugText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.foreground,
    textAlign: "center",
  },
  debugSubText: {
    marginTop: 8,
    fontSize: 13,
    color: colors.mutedForeground,
    textAlign: "center",
  },
});

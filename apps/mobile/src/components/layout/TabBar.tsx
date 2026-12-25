import { useEffect, useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { CalendarDays, CreditCard, Gift, Home } from "lucide-react-native";
import BannerAdSlot from "../ads/BannerAdSlot";
import { useColors } from "../../theme/colors";
import { CONTENT_MAX_WIDTH } from "../../theme/responsive";

const TABS: Record<string, { label: string; icon: any }> = {
  Home: { label: "Home", icon: Home },
  MyCards: { label: "My Cards", icon: CreditCard },
  Events: { label: "Events", icon: CalendarDays },
  Vouchers: { label: "Vouchers", icon: Gift },
};

/** Ad banner plus the four main tabs. Hidden while typing so the keyboard has room. */
export default function TabBar({ state, navigation }: BottomTabBarProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardOpen(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return (
    <View style={[{ backgroundColor: colors.card }, keyboardOpen && styles.hidden]}>
      <BannerAdSlot variant="sticky" />
      <View style={[styles.bar, { borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, 6) }]}>
        <View style={styles.row}>
          {state.routes.map((route, index) => {
            const tab = TABS[route.name];
            if (!tab) return null;
            const focused = state.index === index;
            const Icon = tab.icon;
            const onPress = () => {
              const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
            };
            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={tab.label}
                testID={`tab-${route.name}`}
                android_ripple={{ color: "#2463eb22", borderless: true }}
                style={styles.item}
              >
                <View style={[styles.pill, focused && { backgroundColor: `${colors.primary}1a` }]}>
                  <Icon size={22} color={focused ? colors.primary : colors.mutedForeground} strokeWidth={focused ? 2.4 : 2} />
                </View>
                <Text
                  style={[styles.label, { color: focused ? colors.primary : colors.mutedForeground }]}
                  numberOfLines={1}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { display: "none" },
  bar: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 6 },
  row: { flexDirection: "row", width: "100%", maxWidth: CONTENT_MAX_WIDTH, alignSelf: "center" },
  item: { flex: 1, alignItems: "center", minHeight: 50, justifyContent: "center", gap: 2 },
  pill: { paddingHorizontal: 18, paddingVertical: 4, borderRadius: 16, overflow: "hidden" },
  label: { fontSize: 11, fontWeight: "700" },
});

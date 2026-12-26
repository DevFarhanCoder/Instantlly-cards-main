import { Image, StyleSheet, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Menu, MessageCircle } from "lucide-react-native";
import BrandLockup from "../BrandLockup";
import { IconButton, Tap } from "../design";
import { useUnreadCounts } from "../../hooks/useUnreadCounts";
import { useColors } from "../../theme/colors";
import { CONTENT_MAX_WIDTH, useResponsive } from "../../theme/responsive";

const iconImg = require("../../../assets/icon.png");

export default function MainHeader({ onOpenMenu }: { onOpenMenu: () => void }) {
  const navigation = useNavigation<any>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isSmall, width } = useResponsive();
  const { chats } = useUnreadCounts();
  const buttonSize = isSmall ? 36 : 40;

  return (
    <View
      style={{
        paddingTop: insets.top,
        backgroundColor: colors.card,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.border,
      }}
    >
      <View style={[styles.row, { paddingHorizontal: isSmall ? 4 : 8 }]}>
        {/* Equal-width sides keep the logo in the exact centre. */}
        <View style={styles.side}>
          <IconButton icon={Menu} label="Open menu" onPress={onOpenMenu} size={buttonSize} />
        </View>
        <Tap onPress={() => navigation.navigate("Home")} style={styles.brand} accessibilityLabel="Go to Home">
          {width >= 340 && <Image source={iconImg} style={styles.logo} />}
          <BrandLockup size="sm" />
        </Tap>
        <View style={[styles.side, styles.sideRight]}>
          <IconButton
            icon={MessageCircle}
            label="Chats"
            badge={chats}
            onPress={() => navigation.navigate("Messaging")}
            size={buttonSize}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    height: 56,
    gap: 2,
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
  },
  side: { flex: 1, flexDirection: "row", alignItems: "center" },
  sideRight: { justifyContent: "flex-end" },
  brand: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 },
  logo: { width: 28, height: 28, borderRadius: 6 },
});

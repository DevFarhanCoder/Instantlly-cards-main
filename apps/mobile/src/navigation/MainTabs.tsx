import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Send } from "lucide-react-native";
import MainHeader from "../components/layout/MainHeader";
import TabBar from "../components/layout/TabBar";
import AppMenu from "../components/layout/AppMenu";
import BulkSendModal from "../components/BulkSendModal";
import { IconButton } from "../components/design";
import Index from "../screens/Index";
import MyCards from "../screens/MyCards";
import Events from "../screens/Events";
import Vouchers from "../screens/Vouchers";
import { FEATURES } from "../lib/featureFlags";
import { useColors } from "../theme/colors";
import { CONTENT_MAX_WIDTH } from "../theme/responsive";

const Tab = createBottomTabNavigator();

const centred = (Screen: React.ComponentType<any>) => (props: any) => (
  <View style={styles.column}>
    <Screen {...props} />
  </View>
);

// Defined at module level so tabs keep their state instead of remounting.
const HomeTab = centred(Index);
const MyCardsTab = centred(MyCards);
const EventsTab = centred(Events);
const VouchersTab = centred(Vouchers);

/**
 * The four main screens. They stay mounted after the first visit, so switching
 * tabs is instant and keeps scroll position, like a messaging app.
 */
export default function MainTabs() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showBulkSend, setShowBulkSend] = useState(false);
  const colors = useColors();
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const openMenu = useCallback(() => setMenuOpen(true), []);

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <Tab.Navigator
        initialRouteName="Home"
        backBehavior="firstRoute"
        tabBar={(props) => <TabBar {...props} />}
        screenOptions={{
          header: () => <MainHeader onOpenMenu={openMenu} />,
          sceneStyle: { backgroundColor: colors.background },
        }}
      >
        <Tab.Screen name="Home" component={HomeTab} />
        <Tab.Screen name="MyCards" component={MyCardsTab} />
        <Tab.Screen name="Events" component={EventsTab} />
        <Tab.Screen name="Vouchers" component={VouchersTab} />
      </Tab.Navigator>

      <AppMenu visible={menuOpen} onClose={closeMenu} />

      {FEATURES.BULK_SEND && (
        <>
          <View style={styles.fab}>
            <IconButton icon={Send} label="Bulk send" color="#fff" background={colors.primary} size={52} onPress={() => setShowBulkSend(true)} />
          </View>
          <BulkSendModal open={showBulkSend} onClose={() => setShowBulkSend(false)} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  column: { flex: 1, width: "100%", maxWidth: CONTENT_MAX_WIDTH, alignSelf: "center" },
  fab: { position: "absolute", right: 16, bottom: 180 },
});

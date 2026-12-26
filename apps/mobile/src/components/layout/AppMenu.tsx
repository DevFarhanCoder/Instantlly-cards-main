/**
 * Hamburger side menu: everything that is not one of the four main tabs.
 * Built with the core Animated API so it ships over the air (no new native modules).
 */
import { useEffect, useRef, useState } from "react";
import { Animated, BackHandler, Easing, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import {
  Activity,
  BarChart3,
  Bell,
  CalendarCheck,
  ChartLine,
  Coins,
  CreditCard,
  Gift,
  Heart,
  HelpCircle,
  Lock,
  Megaphone,
  MessageCircle,
  Package,
  PartyPopper,
  QrCode,
  Rocket,
  Settings,
  ShieldCheck,
  Star,
  Tag,
  Ticket,
  MapPin,
  Receipt,
  Users,
  X,
  LogIn,
  ChevronRight,
} from "lucide-react-native";
import { Avatar, IconButton, ListRow, Tap } from "../design";
import { useAuth } from "../../hooks/useAuth";
import { useUserRole } from "../../hooks/useUserRole";
import { useAdminPendingCounts } from "../../hooks/useAdminData";
import { useCredits } from "../../contexts/CreditsContext";
import { useNotifications } from "../../hooks/useNotifications";
import { useGetMyPromotionsQuery } from "../../store/api/promotionsApi";
import { useAppDispatch } from "../../store";
import { setActiveRole } from "../../store/authSlice";
import { useColors } from "../../theme/colors";
import { useResponsive } from "../../theme/responsive";
import { toast } from "../../lib/toast";

type Item = { label: string; route: string; icon: any; params?: any; value?: string };

export default function AppMenu({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { width } = useResponsive();
  const panelWidth = Math.min(Math.round(width * 0.84), 340);
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) setMounted(true);
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? 220 : 160,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });
  }, [visible, progress]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  if (!mounted) return null;

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: progress }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close menu" />
      </Animated.View>
      <Animated.View
        style={[
          styles.panel,
          {
            width: panelWidth,
            transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-panelWidth, 0] }) }],
          },
        ]}
      >
        <MenuContent onClose={onClose} />
      </Animated.View>
    </Modal>
  );
}

function MenuContent({ onClose }: { onClose: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const { isBusiness, isAdmin, hasBusinessRole } = useUserRole();
  const { credits } = useCredits();
  const { unreadCount } = useNotifications();
  const { data: promotions = [] } = useGetMyPromotionsQuery(undefined, { skip: !user });
  const { data: pending } = useAdminPendingCounts();

  const open = (route: string, params?: any) => {
    onClose();
    navigation.navigate(route, params);
  };

  const toggleBusiness = async (value: boolean) => {
    const role = value ? "business" : "customer";
    dispatch(setActiveRole(role));
    await SecureStore.setItemAsync("activeRole", role);
    if (value && !hasBusinessRole) open("ChooseListingType");
    else {
      onClose();
      toast.success(value ? "Switched to business mode" : "Switched to customer mode");
    }
  };

  const pendingApprovals =
    (pending?.pendingCards || 0) + (pending?.pendingEvents || 0) + (pending?.pendingAds || 0) + (pending?.pendingVouchers || 0);

  const sections: { title: string; items: Item[] }[] = [];
  if (isAdmin) {
    sections.push({
      title: "Admin",
      items: [
        { label: "Admin Panel", route: "AdminDashboard", icon: ShieldCheck },
        { label: "Approvals", route: "AdminDashboard", icon: CalendarCheck, params: { tab: "approvals" }, value: pendingApprovals ? String(pendingApprovals) : undefined },
        { label: "Activity & Audit", route: "AdminDashboard", icon: Activity, params: { tab: "activity" } },
        { label: "Growth & Marketing", route: "AdminDashboard", icon: ChartLine, params: { tab: "growth" } },
        { label: "Revenue & Accounts", route: "AdminDashboard", icon: Coins, params: { tab: "revenue" } },
        { label: "User Management", route: "AdminDashboard", icon: Users, params: { tab: "users" } },
        { label: "Support Tickets", route: "AdminDashboard", icon: HelpCircle, params: { tab: "tickets" } },
        { label: "Master Settings", route: "AdminDashboard", icon: Settings, params: { tab: "settings" } },
      ],
    });
  }
  if (isBusiness) {
    sections.push({
      title: "My Business",
      items: [
        { label: "Business Dashboard", route: "BusinessDashboard", icon: BarChart3 },
        { label: "Analytics", route: "BusinessAnalytics", icon: ChartLine },
        { label: "Ads Manager", route: "Ads", icon: Megaphone },
        { label: "Ad Reports", route: "AdDashboard", icon: Receipt },
        { label: "Subscription", route: "Subscription", icon: CreditCard },
      ],
    });
  }
  sections.push(
    {
      title: "My Activity",
      items: [
        { label: "My Promotions", route: "MyPromotions", icon: Rocket, value: (promotions as any[]).length ? String((promotions as any[]).length) : undefined },
        { label: "My Events", route: "MyEvents", icon: CalendarCheck },
        { label: "My Passes", route: "MyPasses", icon: Ticket },
        { label: "My Vouchers", route: "MyVouchers", icon: Gift },
        { label: "My Created Vouchers", route: "MyCreatedVouchers", icon: Tag },
        { label: "My Favourites", route: "MyFavourites", icon: Heart },
        { label: "Track Booking", route: "TrackBooking", icon: Package },
      ],
    },
    {
      title: "Discover",
      items: [
        { label: "Scan QR Code", route: "UnifiedScanner", icon: QrCode },
        { label: "Nearby Businesses", route: "NearbyBusinesses", icon: MapPin },
        { label: "Promote Business", route: "ChooseListingType", icon: Megaphone },
        { label: "Refer & Earn", route: "ReferAndEarn", icon: PartyPopper },
        { label: "Loyalty Points", route: "LoyaltyPoints", icon: Star },
        { label: "My Credits", route: "Credits", icon: Coins, value: user ? String(credits) : undefined },
      ],
    },
    {
      title: "Account",
      items: [
        { label: "Chats", route: "Messaging", icon: MessageCircle },
        { label: "Notifications", route: "Notifications", icon: Bell, value: unreadCount ? String(unreadCount) : undefined },
        { label: "Settings", route: "EditProfile", icon: Settings },
        { label: "Payments", route: "PaymentMethods", icon: CreditCard },
        { label: "Privacy & Security", route: "PrivacySecurity", icon: Lock },
        { label: "Help & Support", route: "Support", icon: HelpCircle },
      ],
    },
  );

  const name = user?.name || user?.phone || "Guest";

  return (
    <View style={[styles.content, { backgroundColor: colors.card }]}>
      <View style={[styles.profile, { paddingTop: insets.top + 14, borderBottomColor: colors.border }]}>
        <Tap style={styles.profileTap} onPress={() => open(user ? "Profile" : "Auth")} accessibilityLabel={user ? "View profile" : "Sign in"}>
          <Avatar uri={user?.profile_picture} fallback={name.charAt(0).toUpperCase()} size={48} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
              {user ? name : "Welcome"}
            </Text>
            <View style={styles.subRow}>
              <Text style={{ color: colors.primary, fontSize: 13, fontWeight: "600" }}>
                {user ? "View profile" : "Sign in or sign up"}
              </Text>
              {user ? <ChevronRight size={14} color={colors.primary} /> : <LogIn size={14} color={colors.primary} />}
            </View>
          </View>
        </Tap>
        <IconButton icon={X} label="Close menu" onPress={onClose} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} showsVerticalScrollIndicator={false}>
        {user && !isAdmin ? (
          <View style={[styles.mode, { backgroundColor: colors.muted }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.foreground, fontSize: 14, fontWeight: "700" }}>Business mode</Text>
              <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>Manage listings, ads and vouchers</Text>
            </View>
            <Switch
              value={isBusiness}
              onValueChange={toggleBusiness}
              trackColor={{ false: "#d1d5db", true: colors.primary }}
              thumbColor="#ffffff"
              accessibilityLabel="Business mode"
            />
          </View>
        ) : null}

        {sections.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>{section.title}</Text>
            {section.items.map((item) => (
              <ListRow
                key={item.label}
                icon={item.icon}
                label={item.label}
                value={item.value}
                onPress={() => open(item.route, item.params)}
              />
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: "rgba(0,0,0,0.45)" },
  panel: { position: "absolute", top: 0, bottom: 0, left: 0, elevation: 16 },
  content: { flex: 1, borderTopRightRadius: 20, borderBottomRightRadius: 20, overflow: "hidden" },
  profile: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  profileTap: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  name: { fontSize: 17, fontWeight: "800" },
  subRow: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 2 },
  mode: { flexDirection: "row", alignItems: "center", margin: 12, padding: 12, borderRadius: 14, gap: 10 },
  section: { paddingTop: 12 },
  sectionTitle: { fontSize: 11, fontWeight: "800", letterSpacing: 0.8, textTransform: "uppercase", paddingHorizontal: 20, marginBottom: 2 },
});

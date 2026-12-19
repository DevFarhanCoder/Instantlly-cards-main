import { ReactNode, useMemo, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StackActions, useNavigation, useRoute } from "@react-navigation/native";
import { Bell, MessageCircle, QrCode, Send, User } from "lucide-react-native";
import BottomNav from "./BottomNav";
import BannerAdSlot from "../ads/BannerAdSlot";
import BrandLockup from "../BrandLockup";
import { colors as defaultColors, useColors } from "../../theme/colors";
import { useAuth } from "../../hooks/useAuth";
import { useNotifications } from "../../hooks/useNotifications";
import { FEATURES } from "../../lib/featureFlags";
import BulkSendModal from "../BulkSendModal";
import { useGetConversationsQuery, useGetGroupsQuery } from "../../store/api/chatApi";

const iconImg = require("../../../assets/icon.png");

const AppLayout = ({
  children,
  headerOnly,
  hideAdBar,
}: {
  children: ReactNode;
  headerOnly?: boolean;
  hideAdBar?: boolean;
}) => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { width } = useWindowDimensions();
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  // Reuse cached data when it is fresh (instead of refetching on every screen mount) and poll gently.
  const { data: conversations = [] } = useGetConversationsQuery(undefined, {
    skip: !user,
    pollingInterval: 15000,
    refetchOnMountOrArgChange: 20,
  });
  const { data: groups = [] } = useGetGroupsQuery(undefined, {
    skip: !user,
    pollingInterval: 15000,
    refetchOnMountOrArgChange: 20,
  });
  const chatUnreadCount = conversations
    .filter((c) => !c.isGroup)
    .reduce((sum, c) => sum + (c.unreadCount || 0), 0);
  const groupUnreadCount = groups.reduce((sum, g) => sum + (g.unreadCount || 0), 0);
  const combinedUnreadCount = (unreadCount || 0) + chatUnreadCount + groupUnreadCount;
  const combinedUnreadLabel = combinedUnreadCount > 99 ? "99+" : String(combinedUnreadCount);
  const chatUnreadLabel = (chatUnreadCount + groupUnreadCount) > 99 ? "99+" : String(chatUnreadCount + groupUnreadCount);
  const [showBulkSend, setShowBulkSend] = useState(false);
  const compactHeader = width < 390;
  const denseHeader = compactHeader;
  const effectiveHideAdBar = Boolean(hideAdBar || route?.params?.hideAdBar);

  // Tab-style jump: reuse the Home screen if it is already in the stack instead of pushing another copy.
  const goHome = () => navigation.dispatch(StackActions.popTo("Home"));

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.header, compactHeader && styles.headerCompact, denseHeader && styles.headerDense]}>
        <View style={styles.brandCol}>
          <Pressable
            style={styles.brand}
            onPress={goHome}
          >
            <Image source={iconImg} style={[styles.logo, denseHeader && styles.logoDense]} />
            <BrandLockup size="sm" />
          </Pressable>
        </View>
        <View
          style={[
            styles.headerActions,
            compactHeader && styles.headerActionsCompact,
            denseHeader && styles.headerActionsDense,
          ]}
        >
          <Pressable
            onPress={() => navigation.navigate("Notifications")}
            style={[
              styles.iconButton,
              compactHeader && styles.iconButtonCompact,
              denseHeader && styles.iconButtonDense,
            ]}
          >
            <Bell size={20} color={colors.foreground} />
            {combinedUnreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {combinedUnreadLabel}
                </Text>
              </View>
            )}
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate("UnifiedScanner")}
            style={[
              styles.iconButton,
              compactHeader && styles.iconButtonCompact,
              denseHeader && styles.iconButtonDense,
            ]}
          >
            <QrCode size={20} color={colors.foreground} />
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate("Messaging")}
            style={[
              styles.iconButton,
              compactHeader && styles.iconButtonCompact,
              denseHeader && styles.iconButtonDense,
            ]}
          >
            <MessageCircle size={20} color={colors.foreground} />
            {chatUnreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {chatUnreadLabel}
                </Text>
              </View>
            )}
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate(user ? "Profile" : "Auth")}
            style={[
              styles.iconButton,
              compactHeader && styles.iconButtonCompact,
              denseHeader && styles.iconButtonDense,
            ]}
          >
            {user?.email ? (
              <Text style={styles.avatarText}>
                {user.email.substring(0, 2).toUpperCase()}
              </Text>
            ) : (
              <User size={20} color={colors.foreground} />
            )}
          </Pressable>
        </View>
      </View>

      <View style={styles.content}>
        {children}
      </View>

      {!headerOnly && (
        <>
          {!effectiveHideAdBar && (
            <View style={styles.adBar}>
              <BannerAdSlot variant="sticky" />
            </View>
          )}

          <BottomNav />

          {/* Floating Bulk Send FAB ΓÇö above banner ad + bottom nav */}
          {FEATURES.BULK_SEND && (
            <Pressable
              onPress={() => setShowBulkSend(true)}
              style={[styles.fab, { bottom: effectiveHideAdBar ? 115 : 175 }]}
            >
              <Send size={20} color="#fff" />
              <Text style={styles.fabLabel}>Bulk Send</Text>
            </Pressable>
          )}

          {FEATURES.BULK_SEND && (
            <BulkSendModal open={showBulkSend} onClose={() => setShowBulkSend(false)} />
          )}
        </>
      )}
    </SafeAreaView>
  );
};

const makeStyles = (colors: typeof defaultColors) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerCompact: {
    paddingHorizontal: 10,
  },
  headerDense: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  brandCol: {
    flex: 1,
    minWidth: 0,
    flexDirection: "column",
    gap: 4,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 1,
    minWidth: 0,
  },
  logo: {
    height: 28,
    width: 28,
    borderRadius: 6,
  },
  logoDense: {
    height: 24,
    width: 24,
  },
  brandDark: {
    color: colors.foreground,
  },
  brandBlue: {
    color: "#2bb8e4",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
    marginLeft: 8,
  },
  headerActionsCompact: {
    gap: 4,
    marginLeft: 6,
  },
  headerActionsDense: {
    gap: 4,
    marginLeft: 6,
  },
  iconButton: {
    height: 40,
    width: 40,
    borderRadius: 20,
    backgroundColor: colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  iconButtonCompact: {
    height: 36,
    width: 36,
    borderRadius: 18,
  },
  iconButtonDense: {
    height: 34,
    width: 34,
    borderRadius: 17,
  },
  fab: {
    position: "absolute",
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    zIndex: 100,
  },
  fabLabel: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "700",
  },
  avatarText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
  },
  badge: {
    position: "absolute",
    right: -2,
    top: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.destructive,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: "700",
    color: colors.destructiveForeground,
  },
  content: {
    flex: 1,
    paddingBottom: 0,
  },
  locationBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 7,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  locationBarText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: colors.foreground,
  },
  adBar: {
    // Full-bleed: no padding so ad images span edge-to-edge
  },
  });

export default AppLayout;

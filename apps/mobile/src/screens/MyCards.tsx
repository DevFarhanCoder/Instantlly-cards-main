import { useCallback, useMemo, useRef, useState } from "react";
import * as Clipboard from "expo-clipboard";
import { FlatList, Image, Linking, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useNavigation, useRoute, useScrollToTop } from "@react-navigation/native";
import { Calendar, Edit, Eye, Megaphone, MoreVertical, Phone, Plus, Share2, Tag, Trash2 } from "lucide-react-native";
import QRCode from "react-native-qrcode-svg";
import { generateAndShareCardImage } from "../utils/cardImageGenerator";
import ContactPickerModal from "../components/ContactPickerModal";
import { ContactVoucherAdminModal } from "../components/ContactVoucherAdminModal";
import { isVoucherAdmin } from "../lib/voucherAdmin";
import { buildReferralPlayStoreLink, buildWhatsAppMessage, type ShareCardData } from "../components/ShareCardModal";
import { ActionButton, Avatar, EmptyState, SectionTitle, surface, Tap } from "../components/design";
import { Button } from "../components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import { Skeleton } from "../components/ui/skeleton";
import { useAuth } from "../hooks/useAuth";
import { useUserRole } from "../hooks/useUserRole";
import { useBusinessCards, type BusinessCardRow } from "../hooks/useBusinessCards";
import { useDirectoryCards } from "../hooks/useDirectoryCards";
import { useGetMyPromotionsQuery } from "../store/api/promotionsApi";
import BusinessOnboarding from "../components/business/BusinessOnboarding";
import { toast } from "../lib/toast";
import { getTierColor, getTierLabel, type Tier } from "../utils/tierFeatures";
import GroupSharingFAB from "../components/group-sharing/GroupSharingFAB";
import GroupSharingModal, { type GSModalMode } from "../components/group-sharing/GroupSharingModal";
import GroupConnectionScreen from "../components/group-sharing/GroupConnectionScreen";
import GroupSharingSessionScreen from "../components/group-sharing/GroupSharingSessionScreen";
import type { GroupSession } from "../services/groupSharingService";
import { useGetReferralStatsQuery } from "../store/api/referralApi";
import { useColors } from "../theme/colors";
import { useResponsive } from "../theme/responsive";

function fallbackCode(userId: number | string | undefined): string {
  if (!userId) return "------";
  const base = String(userId);
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";

  for (let i = 0; i < 6; i++) {
    const seed = (parseInt(base, 10) * (i + 7) + i * 13) % chars.length;
    code += chars[Math.abs(seed)];
  }

  return code;
}

const toList = (value: any): string[] => (Array.isArray(value) ? value : value ? [value] : []);

const MyCards = () => {
  const colors = useColors();
  const { isTablet } = useResponsive();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const plan = route.params?.plan;
  const { user } = useAuth();
  const { isBusiness } = useUserRole();
  const canCreateVoucher = isVoucherAdmin(user);
  const listRef = useRef<FlatList>(null);
  useScrollToTop(listRef);

  const { cards, isLoading, deleteCard, refetch: refetchCards } = useBusinessCards() as any;
  // Guests see a preview of sample cards; signed-in users only see their own.
  const { data: sampleCards = [] } = useDirectoryCards(user ? { skip: true } : undefined);
  const { data: myPromotions = [], refetch: refetchPromotions } = useGetMyPromotionsQuery(undefined, { skip: !user });
  const { data: referralStats } = useGetReferralStatsQuery(undefined, { skip: !user });

  const promoByCardId = useMemo(
    () =>
      (myPromotions as any[]).reduce((acc: Record<number, any>, p: any) => {
        if (p.business_card_id) acc[p.business_card_id] = p;
        return acc;
      }, {}),
    [myPromotions],
  );

  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchCards?.(), user ? refetchPromotions() : null]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchCards, refetchPromotions, user]);

  const [shareCard, setShareCard] = useState<BusinessCardRow | null>(null);
  const [contactPickerCard, setContactPickerCard] = useState<BusinessCardRow | null>(null);
  const [cardToDelete, setCardToDelete] = useState<any | null>(null);
  const [voucherAdminGate, setVoucherAdminGate] = useState<{ open: boolean; businessName?: string }>({ open: false });
  const cardViewRef = useRef<View>(null);

  const [gsModalMode, setGsModalMode] = useState<GSModalMode>("create");
  const [showGSModal, setShowGSModal] = useState(false);
  const [gsSession, setGsSession] = useState<GroupSession | null>(null);
  const [showConnection, setShowConnection] = useState(false);
  const [showSession, setShowSession] = useState(false);

  const handleOpenConnection = useCallback((session: GroupSession) => {
    setGsSession(session);
    setShowGSModal(false);
    setShowConnection(true);
  }, []);

  const handleStartSharing = useCallback((session: GroupSession) => {
    setGsSession(session);
    setShowConnection(false);
    setShowSession(true);
  }, []);

  const createCard = () => navigation.navigate("CardCreate", plan ? { plan, skipPreview: true } : { skipPreview: true });

  const createVoucherFor = (promo: any) => {
    if (canCreateVoucher) navigation.navigate("VoucherCreate", { promotionId: promo?.id });
    else setVoucherAdminGate({ open: true, businessName: promo?.business_name });
  };

  const confirmDeleteCard = async () => {
    const card = cardToDelete;
    setCardToDelete(null);
    if (card) await deleteCard.mutateAsync(card.id);
  };

  const handleCopyLink = async () => {
    if (!shareCard) return;
    await Clipboard.setStringAsync(`instantllycards://card/card-${shareCard.id}`);
    toast.success("Link copied!");
    setShareCard(null);
  };

  const handleWhatsAppShare = async () => {
    if (!shareCard) return;

    const shareUrl = `instantllycards://card/card-${shareCard.id}`;
    const cardData: ShareCardData = {
      fullName: shareCard.full_name,
      companyName: shareCard.company_name,
      jobTitle: shareCard.job_title,
      phone: shareCard.phone,
      email: shareCard.email,
      location: shareCard.location,
      mapsLink: shareCard.maps_link,
      companyPhone: shareCard.company_phone,
      companyEmail: shareCard.company_email,
      companyAddress: shareCard.company_address,
      companyMapsLink: shareCard.company_maps_link,
      website: shareCard.website,
      category: shareCard.category,
      businessDescription: shareCard.description,
      keywords: shareCard.keywords,
      businessHours: shareCard.business_hours,
      offer: shareCard.offer,
      services: shareCard.services,
      logoUrl: shareCard.logo_url,
      facebook: shareCard.facebook,
      instagram: shareCard.instagram,
      youtube: shareCard.youtube,
      linkedin: shareCard.linkedin,
      twitter: shareCard.twitter,
      shareUrl,
    };
    const referralCode = referralStats?.referralCode || fallbackCode(user?.id);
    const referralPlayStoreLink = buildReferralPlayStoreLink(referralCode === "------" ? null : referralCode);

    try {
      const result = await generateAndShareCardImage(cardViewRef, { ...cardData, referralCode }, "whatsapp");
      if (!result.success) {
        // Fallback to text-only share (covers native_module_not_available and other errors)
        const message = buildWhatsAppMessage(cardData, referralPlayStoreLink);
        const whatsappUrl = `whatsapp://send?text=${encodeURIComponent(message)}`;
        const canOpen = await Linking.canOpenURL(whatsappUrl);
        if (canOpen) await Linking.openURL(whatsappUrl);
        else await Linking.openURL(`https://wa.me/?text=${encodeURIComponent(message)}`);
      }
    } catch {
      toast.error("Unable to share card");
    }

    setShareCard(null);
  };

  const renderCard = ({ item: card }: { item: any }) => {
    const promo = promoByCardId[card.id];
    const tier = (promo?.tier || "free") as Tier;
    const premium = tier !== "free" && promo?.status === "active";
    const services = toList(card.services);
    const categories = toList(card.category).join(" • ");
    const statusColor =
      promo?.status === "active" ? colors.success : promo?.status === "pending_payment" ? colors.warning : colors.mutedForeground;

    return (
      <View style={[surface(colors), styles.card, isTablet && styles.gridCard]}>
        <View style={styles.cardTop}>
          <Tap
            style={styles.identity}
            onPress={() => navigation.navigate("PublicCard", { id: `card-${card.id}` })}
            accessibilityLabel={`View ${card.full_name}`}
          >
            <Avatar uri={card.logo_url} fallback={(card.full_name || "?").charAt(0).toUpperCase()} size={56} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
                {card.full_name}
              </Text>
              {card.job_title ? (
                <Text style={{ color: colors.primary, fontSize: 13, fontWeight: "600" }} numberOfLines={1}>
                  {card.job_title}
                </Text>
              ) : null}
              {card.company_name || categories ? (
                <Text style={{ color: colors.mutedForeground, fontSize: 12 }} numberOfLines={1}>
                  {[card.company_name, categories].filter(Boolean).join(" · ")}
                </Text>
              ) : null}
            </View>
          </Tap>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Pressable style={styles.more} hitSlop={8} accessibilityLabel="More options">
                <MoreVertical size={20} color={colors.mutedForeground} />
              </Pressable>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {isBusiness && (
                <DropdownMenuItem onPress={() => navigation.navigate("AdCreate", { cardId: card.id })}>
                  <Megaphone size={16} color={colors.foreground} /> Run Ad
                </DropdownMenuItem>
              )}
              {isBusiness && (
                <DropdownMenuItem onPress={() => navigation.navigate("EventCreate", { cardId: card.id })}>
                  <Calendar size={16} color={colors.foreground} /> List Event
                </DropdownMenuItem>
              )}
              {isBusiness && (
                <DropdownMenuItem onPress={() => createVoucherFor(promo)}>
                  <Tag size={16} color={colors.foreground} /> Create Voucher
                </DropdownMenuItem>
              )}
              {isBusiness && <DropdownMenuSeparator />}
              <DropdownMenuItem className="text-destructive" onPress={() => setCardToDelete(card)}>
                <Trash2 size={16} color={colors.destructive} /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </View>

        {promo ? (
          <View style={styles.chips}>
            <Text style={[styles.pill, { color: statusColor, backgroundColor: `${statusColor}1f` }]}>
              {promo.status === "active" ? "Active" : promo.status === "pending_payment" ? "Pending payment" : promo.status}
            </Text>
            <Text style={[styles.pill, { color: colors.primary, backgroundColor: `${colors.primary}14` }]}>
              {premium ? `⭐ ${promo.plan_name || "Premium"}` : "Free plan"}
            </Text>
            {tier !== "free" ? (
              <Text style={[styles.pill, { color: getTierColor(tier), backgroundColor: `${getTierColor(tier)}20` }]}>
                {getTierLabel(tier)}
              </Text>
            ) : null}
            {promo.expiry_date ? (
              <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>
                Expires {new Date(promo.expiry_date).toLocaleDateString()}
              </Text>
            ) : null}
          </View>
        ) : null}

        {card.location ? (
          <Text style={[styles.line, { color: colors.mutedForeground }]} numberOfLines={1}>
            📍 {card.location}
          </Text>
        ) : null}
        {card.offer ? (
          <View style={[styles.offer, { backgroundColor: `${colors.accent}40` }]}>
            <Text style={{ color: colors.accentForeground, fontSize: 12, fontWeight: "600" }} numberOfLines={2}>
              🎁 {card.offer}
            </Text>
          </View>
        ) : null}
        {services.length > 0 ? (
          <View style={styles.chips}>
            {services.slice(0, 4).map((service) => (
              <Text key={service} style={[styles.tag, { color: colors.mutedForeground, backgroundColor: colors.muted }]} numberOfLines={1}>
                {service}
              </Text>
            ))}
            {services.length > 4 ? (
              <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>+{services.length - 4}</Text>
            ) : null}
          </View>
        ) : null}

        {promo?.status === "pending_payment" ? (
          <ActionButton
            label="Complete payment"
            style={{ marginTop: 12, backgroundColor: colors.warning }}
            onPress={() => navigation.navigate("PremiumPlanSelection", { promotionId: promo.id, businessCardId: card.id })}
          />
        ) : null}

        <View style={styles.actions}>
          <ActionButton
            label="Share"
            icon={<Share2 size={16} color={colors.primaryForeground} />}
            style={styles.action}
            onPress={() => setShareCard(card)}
          />
          <ActionButton
            label="View"
            variant="soft"
            icon={<Eye size={16} color={colors.primary} />}
            style={styles.action}
            onPress={() => navigation.navigate("PublicCard", { id: `card-${card.id}` })}
          />
          <ActionButton
            label="Edit"
            variant="soft"
            icon={<Edit size={16} color={colors.primary} />}
            style={styles.action}
            onPress={() => navigation.navigate("CardCreate", { cardId: card.id })}
          />
        </View>
      </View>
    );
  };

  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <FlatList
          ref={listRef}
          data={(sampleCards as any[]).slice(0, 4)}
          keyExtractor={(item: any) => String(item.id)}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={{ gap: 16 }}>
              <View style={surface(colors)}>
                <EmptyState
                  emoji="📇"
                  title="Sign in to manage your cards"
                  message="Create, edit and share your digital business card."
                  actionLabel="Sign In"
                  onAction={() => navigation.navigate("Auth")}
                />
              </View>
              {(sampleCards as any[]).length > 0 ? <SectionTitle title="Sample business cards" /> : null}
            </View>
          }
          renderItem={({ item: card }: { item: any }) => (
            <Tap
              style={[surface(colors), styles.card, styles.sample]}
              onPress={() => navigation.navigate("BusinessDetail", { id: `card-${card.id}` })}
            >
              <Avatar uri={card.logo_url} fallback={(card.full_name || "?").charAt(0).toUpperCase()} size={52} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>{card.full_name}</Text>
                <Text style={{ color: colors.mutedForeground, fontSize: 12 }} numberOfLines={1}>
                  {[card.job_title, card.company_name].filter(Boolean).join(" · ")}
                </Text>
                {card.location ? (
                  <Text style={{ color: colors.mutedForeground, fontSize: 12 }} numberOfLines={1}>📍 {card.location}</Text>
                ) : null}
              </View>
            </Tap>
          )}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        ref={listRef}
        key={isTablet ? "grid" : "list"}
        numColumns={isTablet ? 2 : 1}
        columnWrapperStyle={isTablet ? { gap: 12 } : undefined}
        data={isLoading ? [] : cards}
        keyExtractor={(item: any) => String(item.id)}
        renderItem={renderCard}
        contentContainerStyle={[styles.list, cards.length > 0 && { paddingBottom: 90 }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[colors.primary]} tintColor={colors.primary} />
        }
        ListHeaderComponent={
          <View style={{ gap: 4 }}>
            <View style={styles.titleRow}>
              <Text style={[styles.screenTitle, { color: colors.foreground }]}>My Cards</Text>
              <ActionButton label="New card" icon={<Plus size={16} color={colors.primaryForeground} />} onPress={createCard} />
            </View>
            <View style={{ marginHorizontal: -16, marginBottom: 8 }}>
              <BusinessOnboarding />
            </View>
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={{ gap: 12 }}>
              <Skeleton style={{ height: 170, borderRadius: 16 }} />
              <Skeleton style={{ height: 170, borderRadius: 16 }} />
            </View>
          ) : (
            <EmptyState
              emoji="📇"
              title="You haven't created any cards yet."
              message="Create your first digital business card and share it in seconds."
              actionLabel="Create Card"
              onAction={createCard}
            />
          )
        }
      />

      {cards.length > 0 && (
        <GroupSharingFAB
          onCreate={() => { setGsModalMode("create"); setShowGSModal(true); }}
          onJoin={() => { setGsModalMode("join"); setShowGSModal(true); }}
        />
      )}

      <GroupSharingModal
        visible={showGSModal}
        mode={gsModalMode}
        onClose={() => setShowGSModal(false)}
        onOpenConnection={handleOpenConnection}
      />

      {gsSession && (
        <GroupConnectionScreen
          visible={showConnection}
          session={gsSession}
          onClose={() => setShowConnection(false)}
          onStartSharing={handleStartSharing}
        />
      )}

      {gsSession && (
        <GroupSharingSessionScreen
          visible={showSession}
          session={gsSession}
          onClose={() => { setShowSession(false); setGsSession(null); }}
        />
      )}

      <Dialog open={!!shareCard} onOpenChange={() => setShareCard(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Share "{shareCard?.full_name}"</DialogTitle>
          </DialogHeader>

          {/* Hidden off-screen card view — captured as image when sharing */}
          <View
            ref={cardViewRef}
            collapsable={false}
            style={{ position: 'absolute', left: -9999, top: 0, width: 1050, height: 600, flexDirection: 'row', backgroundColor: '#fff', overflow: 'hidden' }}
          >
            {/* Left section */}
            <View style={{ width: '40%', backgroundColor: '#4A6B82', justifyContent: 'center', alignItems: 'center', padding: 40 }}>
              {shareCard?.logo_url ? (
                <View style={{ width: 240, height: 240, borderRadius: 120, borderWidth: 5, borderColor: '#FFFFFF', backgroundColor: '#FFFFFF', overflow: 'hidden' }}>
                  <Image source={{ uri: shareCard.logo_url }} style={{ width: 240, height: 240 }} resizeMode="cover" />
                </View>
              ) : (
                <View style={{ width: 240, height: 240, borderRadius: 120, borderWidth: 5, borderColor: '#FFFFFF', backgroundColor: '#5A7B92', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>
                  <Text style={{ fontSize: 90 }} maxFontSizeMultiplier={1}>🏢</Text>
                </View>
              )}
            </View>
            {/* Right section */}
            <View style={{ width: '60%', backgroundColor: '#E8EAED', padding: 50, paddingLeft: 60, justifyContent: 'center' }}>
              {/* Header */}
              <View style={{ marginBottom: 40 }}>
                <Text style={{ fontSize: 56, fontWeight: '800', color: '#4A6B82', marginBottom: 8, letterSpacing: 1 }} numberOfLines={1} maxFontSizeMultiplier={1}>
                  {shareCard?.full_name}
                </Text>
                <Text style={{ fontSize: 20, fontWeight: '600', color: '#7A8A99', letterSpacing: 2 }} numberOfLines={1} maxFontSizeMultiplier={1}>
                  {[shareCard?.company_name, shareCard?.job_title].filter(Boolean).join('  |  ')}
                </Text>
              </View>
              {/* Contact rows */}
              <View style={{ gap: 22 }}>
                {shareCard?.phone ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#6B7280', justifyContent: 'center', alignItems: 'center' }}>
                      <Phone size={16} color="#FFFFFF" />
                    </View>
                    <Text style={{ fontSize: 20, color: '#4A6B82', fontWeight: '500', flex: 1 }} maxFontSizeMultiplier={1}>{shareCard.phone}</Text>
                  </View>
                ) : null}
                {shareCard?.email ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#4A6B82', justifyContent: 'center', alignItems: 'center' }}>
                      <Text style={{ fontSize: 15, color: '#FFFFFF' }} maxFontSizeMultiplier={1}>✉</Text>
                    </View>
                    <Text style={{ fontSize: 20, color: '#4A6B82', fontWeight: '500', flex: 1 }} maxFontSizeMultiplier={1}>{shareCard.email}</Text>
                  </View>
                ) : null}
                {shareCard?.company_website ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#4A6B82', justifyContent: 'center', alignItems: 'center' }}>
                      <Text style={{ fontSize: 15, color: '#FFFFFF' }} maxFontSizeMultiplier={1}>⦿</Text>
                    </View>
                    <Text style={{ fontSize: 20, color: '#4A6B82', fontWeight: '500', flex: 1 }} maxFontSizeMultiplier={1}>{shareCard.company_website}</Text>
                  </View>
                ) : null}
                {shareCard?.location ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#4A6B82', justifyContent: 'center', alignItems: 'center' }}>
                      <Text style={{ fontSize: 15, color: '#FFFFFF' }} maxFontSizeMultiplier={1}>⌖</Text>
                    </View>
                    <Text style={{ fontSize: 20, color: '#4A6B82', fontWeight: '500', flex: 1 }} maxFontSizeMultiplier={1}>{shareCard.location}</Text>
                  </View>
                ) : null}
              </View>
              {/* Watermark */}
              <View style={{ position: 'absolute', bottom: 12, right: 15, backgroundColor: 'rgba(255,255,255,0.95)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, flexDirection: 'row', alignItems: 'center', gap: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2, elevation: 2 }}>
                <Image source={require('../../assets/logo.png')} style={{ width: 24, height: 24 }} resizeMode="contain" />
                <Text style={{ fontSize: 13, fontWeight: '700' }} maxFontSizeMultiplier={1}>
                  <Text style={{ color: '#FF8C00' }}>Instant</Text><Text style={{ color: '#4A6B82' }}>lly</Text>
                </Text>
              </View>
            </View>
          </View>

          <View className="items-center gap-4 py-4">
            {shareCard ? <QRCode value={`instantllycards://card/card-${shareCard.id}`} size={160} /> : null}
            <Text className="text-xs text-muted-foreground">Scan to view this card</Text>
          </View>
          <View className="gap-2">
            <Button
              variant="outline"
              className="w-full rounded-xl"
              onPress={() => {
                setContactPickerCard(shareCard);
                setShareCard(null);
              }}
            >
              📲 Share Within App
            </Button>
            <Button className="w-full rounded-xl" onPress={handleCopyLink}>
              📋 Copy Link
            </Button>
            <Button variant="outline" className="w-full rounded-xl" onPress={handleWhatsAppShare}>
              💬 Share via WhatsApp
            </Button>
          </View>
        </DialogContent>
      </Dialog>

      <Dialog open={!!cardToDelete} onOpenChange={() => setCardToDelete(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete card?</DialogTitle>
          </DialogHeader>
          <Text className="py-2 text-sm text-muted-foreground">
            "{cardToDelete?.full_name}" will be permanently deleted.
          </Text>
          <View className="mt-2 flex-row gap-2">
            <Button variant="outline" className="flex-1 rounded-xl" onPress={() => setCardToDelete(null)}>
              Keep
            </Button>
            <Button variant="destructive" className="flex-1 rounded-xl" onPress={confirmDeleteCard}>
              Delete
            </Button>
          </View>
        </DialogContent>
      </Dialog>

      <ContactPickerModal
        visible={!!contactPickerCard}
        onClose={() => setContactPickerCard(null)}
        cardId={contactPickerCard ? Number(contactPickerCard.id) : 0}
        cardName={contactPickerCard?.full_name ?? ""}
      />

      <ContactVoucherAdminModal
        open={voucherAdminGate.open}
        onOpenChange={(open) => setVoucherAdminGate((s) => ({ ...s, open }))}
        userName={user?.name}
        businessName={voucherAdminGate.businessName}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8, gap: 12 },
  screenTitle: { fontSize: 22, fontWeight: "800", flexShrink: 1 },
  card: { padding: 14 },
  gridCard: { flex: 1, maxWidth: "50%" },
  sample: { flexDirection: "row", alignItems: "center", gap: 12 },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 4 },
  identity: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  name: { fontSize: 17, fontWeight: "700" },
  more: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 10 },
  pill: { fontSize: 11, fontWeight: "700", paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10, overflow: "hidden" },
  tag: { fontSize: 11, fontWeight: "600", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, overflow: "hidden", maxWidth: 160 },
  line: { fontSize: 12, marginTop: 8 },
  offer: { marginTop: 8, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  actions: { flexDirection: "row", gap: 8, marginTop: 14 },
  action: { flex: 1, paddingHorizontal: 6 },
});

export default MyCards;

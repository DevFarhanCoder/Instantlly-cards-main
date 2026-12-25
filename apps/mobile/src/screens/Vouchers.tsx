import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useNavigation, useScrollToTop } from "@react-navigation/native";
import { ChevronDown, Clock, Filter, MapPin, Ticket, Users } from "lucide-react-native";
import {
  ActionButton,
  Chip,
  ChipRow,
  EmptyState,
  IconButton,
  SearchBar,
  SectionTitle,
  surface,
  Tap,
} from "../components/design";
import { Skeleton } from "../components/ui/skeleton";
import { PinchZoomImage } from "../components/PinchZoomImage";
import { voucherCategories } from "../data/categories";
import { useVouchers, type Voucher } from "../hooks/useVouchers";
import { useAppLocation } from "../contexts/LocationContext";
import { applyVoucherOrder, loadVoucherOrder } from "../lib/voucherOrder";
import { formatINR } from "../lib/utils";
import { useColors } from "../theme/colors";
import { useResponsive } from "../theme/responsive";
import { differenceInDays, isValid } from "date-fns";
import { LocationPickerModal } from "../components/ui/LocationPickerModal";

const emojiImages: Record<string, string> = {
  travel: "🏖️",
  beauty: "💆",
  food: "🍽️",
  health: "💪",
  shopping: "🛍️",
  entertainment: "🎬",
  activities: "🏄",
  education: "📚",
  general: "🎁",
};

const getExpiryLabel = (expiresAt: string | null) => {
  if (!expiresAt) return "No expiry";
  const d = new Date(expiresAt);
  if (!isValid(d)) return "No expiry";
  const days = differenceInDays(d, new Date());
  if (days < 0) return "Expired";
  if (days === 0) return "Expires today";
  return `${days} days left`;
};

function VoucherImage({ voucher, emojiSize }: { voucher: Voucher; emojiSize: number }) {
  const uri = voucher.image_url || voucher.banner_url;
  return uri ? (
    <Image source={{ uri }} style={styles.fillImage} resizeMode="contain" />
  ) : (
    <Text style={{ fontSize: emojiSize }}>{emojiImages[voucher.category] || "🎁"}</Text>
  );
}

const DiscountTag = ({ label }: { label: string | null }) => {
  const colors = useColors();
  return label ? (
    <Text style={[styles.discount, { color: colors.primary, backgroundColor: `${colors.primary}14` }]} numberOfLines={1}>
      {label} with code
    </Text>
  ) : null;
};

const VoucherRow = memo(function VoucherRow({ voucher, onPress }: { voucher: Voucher; onPress: (v: Voucher) => void }) {
  const colors = useColors();
  return (
    <Tap style={[surface(colors), styles.voucher]} onPress={() => onPress(voucher)} accessibilityLabel={voucher.title}>
      <View style={styles.voucherImage}>
        <VoucherImage voucher={voucher} emojiSize={38} />
      </View>
      <View style={styles.voucherBody}>
        <DiscountTag label={voucher.discount_label} />
        <Text style={[styles.voucherTitle, { color: colors.foreground }]} numberOfLines={2}>
          {voucher.title}
        </Text>
        <View style={styles.priceRow}>
          <Text style={[styles.price, { color: colors.primary }]}>₹{formatINR(voucher.original_price)}</Text>
          <View style={styles.meta}>
            <Clock size={12} color={colors.mutedForeground} />
            <Text style={{ fontSize: 11, color: colors.mutedForeground }}>{getExpiryLabel(voucher.expires_at)}</Text>
          </View>
        </View>
      </View>
    </Tap>
  );
});

type Row = { key: string; type: "label"; label: string } | { key: string; type: "voucher"; voucher: Voucher };

const Vouchers = () => {
  const colors = useColors();
  const { contentWidth } = useResponsive();
  const navigation = useNavigation<any>();
  const listRef = useRef<FlatList<Row>>(null);
  useScrollToTop(listRef);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const { city: userCity, isLoading: locationLoading, permissionDenied } = useAppLocation();
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  // Always fetch all vouchers; we partition into nearby + others below.
  const { data: vouchers = [], isLoading, refetch: refetchVouchers } = useVouchers({ nearMe: false, limit: 200 });
  const [voucherOrder, setVoucherOrder] = useState<string[]>([]);
  const [selectedVoucher, setSelectedVoucher] = useState<Voucher | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadVoucherOrder().then(setVoucherOrder);
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetchVouchers();
    } finally {
      setRefreshing(false);
    }
  }, [refetchVouchers]);

  const filteredVouchers = useMemo(() => {
    const q = searchQuery.toLowerCase();
    const filtered = vouchers.filter(
      (v) =>
        (!q || v.title.toLowerCase().includes(q) || (v.subtitle || "").toLowerCase().includes(q)) &&
        (!selectedCategory || v.category === selectedCategory),
    );
    return applyVoucherOrder(filtered, voucherOrder);
  }, [vouchers, searchQuery, selectedCategory, voucherOrder]);

  const featured = useMemo(() => filteredVouchers.filter((v) => v.is_popular), [filteredVouchers]);

  // Vouchers in the selected city first, then the rest of the country.
  const rows = useMemo<Row[]>(() => {
    const target = userCity?.trim().toLowerCase();
    const inCity = target ? filteredVouchers.filter((v) => (v.city || "").trim().toLowerCase() === target) : [];
    const toRow = (v: Voucher): Row => ({ key: v.id, type: "voucher", voucher: v });
    if (!inCity.length) return filteredVouchers.map(toRow);
    const others = filteredVouchers.filter((v) => !inCity.includes(v));
    return [
      { key: "in-city", type: "label", label: `Available In ${userCity}` },
      ...inCity.map(toRow),
      ...(others.length ? [{ key: "others", type: "label", label: "Other Vouchers" } as Row] : []),
      ...others.map(toRow),
    ];
  }, [filteredVouchers, userCity]);

  const openDetail = useCallback((id: string) => navigation.navigate("VoucherDetail", { id }), [navigation]);
  const featuredWidth = Math.min(272, contentWidth * 0.74);

  const header = (
    <View style={styles.headerBlock}>
      <View style={styles.topRow}>
        <Tap style={styles.location} onPress={() => setShowLocationPicker(true)} accessibilityLabel="Choose city">
          <MapPin size={18} color={colors.destructive} />
          <Text style={[styles.city, { color: colors.foreground }]} numberOfLines={1}>
            {locationLoading ? "Detecting..." : userCity ?? (permissionDenied ? "Set location" : "Select City")}
          </Text>
          <ChevronDown size={16} color={colors.foreground} />
        </Tap>
        <ActionButton
          label="My Vouchers"
          variant="soft"
          icon={<Ticket size={16} color={colors.primary} />}
          onPress={() => navigation.navigate("MyVouchers")}
        />
      </View>

      <View style={styles.searchRow}>
        <View style={{ flex: 1 }}>
          <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search vouchers, merchants..." />
        </View>
        <IconButton icon={Filter} label="Filter" color={colors.mutedForeground} onPress={() => {}} />
      </View>

      <ChipRow>
        <Chip label="All" active={!selectedCategory} onPress={() => setSelectedCategory(null)} />
        {voucherCategories.map((cat) => (
          <Chip
            key={cat.id}
            label={`${cat.icon} ${cat.name}`}
            active={selectedCategory === cat.id}
            onPress={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
          />
        ))}
      </ChipRow>

      {featured.length > 0 && (
        <View>
          <SectionTitle title="Featured Vouchers" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {featured.map((v) => (
              <Tap
                key={v.id}
                style={[surface(colors), { width: featuredWidth, overflow: "hidden" }]}
                onPress={() => openDetail(v.id)}
                accessibilityLabel={v.title}
              >
                <View style={styles.featuredImage}>
                  <VoucherImage voucher={v} emojiSize={56} />
                </View>
                <View style={{ padding: 12, gap: 4 }}>
                  <DiscountTag label={v.discount_label} />
                  <Text style={[styles.voucherTitle, { color: colors.foreground }]} numberOfLines={1}>{v.title}</Text>
                  <View style={styles.priceRow}>
                    <Text style={[styles.price, { color: colors.primary }]}>₹{formatINR(v.original_price)}</Text>
                    <View style={styles.meta}>
                      <Users size={12} color={colors.mutedForeground} />
                      <Text style={{ fontSize: 11, color: colors.mutedForeground }}>{v.claimed_count || 0} bought</Text>
                    </View>
                  </View>
                  <Text style={{ fontSize: 11, color: colors.mutedForeground }}>{getExpiryLabel(v.expires_at)}</Text>
                </View>
              </Tap>
            ))}
          </ScrollView>
        </View>
      )}

      {filteredVouchers.length > 0 && <SectionTitle title="Trending Deals 🔥" />}
    </View>
  );

  const renderRow = useCallback(
    ({ item }: { item: Row }) =>
      item.type === "label" ? (
        <Text style={[styles.groupLabel, { color: colors.mutedForeground }]}>{item.label}</Text>
      ) : (
        <VoucherRow voucher={item.voucher} onPress={setSelectedVoucher} />
      ),
    [colors],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        ref={listRef}
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={renderRow}
        ListHeaderComponent={header}
        ListEmptyComponent={
          isLoading ? (
            <View style={{ gap: 12 }}>
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} style={{ height: 104, borderRadius: 16 }} />
              ))}
            </View>
          ) : (
            <EmptyState emoji="📭" title="No vouchers found" message="Try another category or search." />
          )
        }
        keyboardShouldPersistTaps="handled"
        initialNumToRender={6}
        windowSize={7}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[colors.primary]} tintColor={colors.primary} />
        }
      />

      <LocationPickerModal visible={showLocationPicker} onClose={() => setShowLocationPicker(false)} />

      {/* Full-screen banner preview */}
      <Modal visible={!!selectedVoucher} animationType="fade" statusBarTranslucent onRequestClose={() => setSelectedVoucher(null)}>
        {selectedVoucher && (
          <SafeAreaView style={{ flex: 1, backgroundColor: "#000" }}>
            <StatusBar barStyle="light-content" backgroundColor="#000" />
            <View style={{ flex: 1, paddingTop: Platform.OS === "android" ? StatusBar.currentHeight ?? 0 : 0 }}>
              {selectedVoucher.banner_url || selectedVoucher.image_url ? (
                <PinchZoomImage source={{ uri: (selectedVoucher.banner_url || selectedVoucher.image_url)! }} />
              ) : (
                <View style={styles.previewFallback}>
                  <Text style={{ fontSize: 96 }}>{emojiImages[selectedVoucher.category] || "🎁"}</Text>
                </View>
              )}
              <Pressable onPress={() => setSelectedVoucher(null)} style={styles.close} accessibilityLabel="Close preview">
                <Text style={{ color: "#fff", fontSize: 18 }}>✕</Text>
              </Pressable>
            </View>
            <View style={styles.previewInfo}>
              {selectedVoucher.discount_label ? (
                <Text style={[styles.previewDiscount, { backgroundColor: colors.primary }]}>
                  {selectedVoucher.discount_label} with code
                </Text>
              ) : null}
              <Text style={styles.previewTitle} numberOfLines={2}>{selectedVoucher.title}</Text>
              {selectedVoucher.subtitle ? (
                <Text style={styles.previewSubtitle} numberOfLines={2}>{selectedVoucher.subtitle}</Text>
              ) : null}
              <Text style={styles.previewPrice}>₹{Number(selectedVoucher.original_price).toLocaleString("en-IN")}</Text>
              <Tap
                style={styles.previewButton}
                onPress={() => {
                  setSelectedVoucher(null);
                  openDetail(selectedVoucher.id);
                }}
              >
                <Text style={{ color: colors.primary, fontWeight: "700", fontSize: 16 }}>View Details</Text>
              </Tap>
            </View>
          </SafeAreaView>
        )}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  fillImage: { position: "absolute", width: "100%", height: "100%" },
  list: { padding: 16, gap: 12 },
  headerBlock: { gap: 14, marginBottom: 2 },
  topRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  location: { flex: 1, flexDirection: "row", alignItems: "center", gap: 5, minHeight: 40 },
  city: { fontSize: 17, fontWeight: "800", flexShrink: 1 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  discount: { alignSelf: "flex-start", fontSize: 11, fontWeight: "800", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: "hidden", maxWidth: "100%" },
  voucher: { flexDirection: "row", overflow: "hidden", padding: 10, gap: 12 },
  voucherImage: { width: 88, height: 88, borderRadius: 12, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  voucherBody: { flex: 1, justifyContent: "center", gap: 4 },
  voucherTitle: { fontSize: 15, fontWeight: "700" },
  priceRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  price: { fontSize: 16, fontWeight: "800" },
  meta: { flexDirection: "row", alignItems: "center", gap: 4 },
  featuredImage: { height: 140, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  groupLabel: { fontSize: 13, fontWeight: "700", marginTop: 2 },
  previewFallback: { flex: 1, alignItems: "center", justifyContent: "center" },
  close: { position: "absolute", top: 12, left: 16, backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 20, width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  previewInfo: { backgroundColor: "#0b1220", padding: 20, gap: 8, paddingBottom: 28 },
  previewDiscount: { alignSelf: "flex-start", color: "#fff", fontWeight: "700", fontSize: 13, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4, overflow: "hidden" },
  previewTitle: { color: "#fff", fontSize: 20, fontWeight: "800" },
  previewSubtitle: { color: "rgba(255,255,255,0.85)", fontSize: 14 },
  previewPrice: { color: "#fff", fontSize: 22, fontWeight: "700" },
  previewButton: { backgroundColor: "#fff", borderRadius: 14, paddingVertical: 14, alignItems: "center", marginTop: 4 },
});

export default Vouchers;

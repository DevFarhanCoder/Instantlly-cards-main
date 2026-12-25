import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DimensionValue, Image, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useNavigation, useScrollToTop } from "@react-navigation/native";
import { ChevronDown, Gift, MapPin, Plus, SlidersHorizontal } from "lucide-react-native";
import { ActionButton, Chip, ChipRow, IconButton, SearchBar, SectionTitle, surface, Tap } from "../components/design";
import { Skeleton } from "../components/ui/skeleton";
import { categories as fallbackCategories } from "../data/categories";
import { useListMobileCategoriesQuery, useGetCategoryTreeQuery } from "../store/api/categoriesApi";
import { useAuth } from "../hooks/useAuth";
import { useUserRole } from "../hooks/useUserRole";
import { useGetMyCardsQuery } from "../store/api/businessCardsApi";
import { useTrendingBusinesses } from "../hooks/useTrendingBusinesses";
import { useDealOfTheDay } from "../hooks/useDealOfTheDay";
import { useVouchers } from "../hooks/useVouchers";
import { useDirectoryCards } from "../hooks/useDirectoryCards";
import { formatINR } from "../lib/utils";
import { useCredits } from "../contexts/CreditsContext";
import { useColors } from "../theme/colors";
import { useResponsive } from "../theme/responsive";
import { useAppLocation } from "../contexts/LocationContext";
import { LocationPickerModal } from "../components/ui/LocationPickerModal";

type Category = { id: string; name: string; emoji: string };

type Suggestion = Category & {
  type: "category" | "subcategory";
  parentName?: string;
  categoryIcon?: string;
};

const CategoryTile = memo(function CategoryTile({
  category,
  width,
  onPress,
}: {
  category: Category;
  width: DimensionValue;
  onPress: (id: string) => void;
}) {
  const colors = useColors();
  return (
    <Tap style={{ width, alignItems: "center", gap: 6, paddingHorizontal: 4 }} onPress={() => onPress(category.id)} accessibilityLabel={category.name}>
      <View style={[surface(colors), styles.categoryIcon]}>
        <Text style={{ fontSize: 26 }}>{category.emoji}</Text>
      </View>
      <Text style={[styles.categoryName, { color: colors.foreground }]} numberOfLines={2}>
        {category.name}
      </Text>
    </Tap>
  );
});

const Index = () => {
  const colors = useColors();
  const { gutter, columns } = useResponsive();
  const navigation = useNavigation<any>();
  const scrollRef = useRef<ScrollView>(null);
  useScrollToTop(scrollRef);

  const [showAllCategories, setShowAllCategories] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [maxDistance, setMaxDistance] = useState(0);
  const { user, loading: authLoading } = useAuth();
  const { isBusiness, activeRole, isLoading: roleLoading } = useUserRole();
  const { credits } = useCredits();
  const { data: myCards = [], isLoading: isLoadingMyCards, refetch: refetchMyCards } = useGetMyCardsQuery(undefined, { skip: !user });
  const {
    data: categoryData = [],
    isLoading: isLoadingCategories,
    refetch: refetchCategories,
  } = useListMobileCategoriesQuery(undefined, { refetchOnMountOrArgChange: 120 });
  const { data: categoryTree = [] } = useGetCategoryTreeQuery();

  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const { city, isLoading: locationLoading, permissionDenied } = useAppLocation();
  const autoOpenedRef = useRef(false);
  const redirectedRef = useRef(false);

  // Auto-open the picker once when the app loads with no city (permission denied or geocoding failed)
  useEffect(() => {
    if (!locationLoading && !city && !autoOpenedRef.current) {
      autoOpenedRef.current = true;
      setShowLocationPicker(true);
    }
  }, [locationLoading, city]);

  // Open the admin panel once when the user has actively chosen the admin role.
  useEffect(() => {
    if (!authLoading && !roleLoading && activeRole === "admin" && !redirectedRef.current) {
      redirectedRef.current = true;
      navigation.navigate("AdminDashboard");
    }
  }, [authLoading, activeRole, roleLoading, navigation]);

  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchCategories(), user ? refetchMyCards() : null]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchCategories, refetchMyCards, user]);

  const categories = useMemo<Category[]>(() => {
    if (categoryData.length > 0) {
      return categoryData
        .filter((cat: any) => cat.icon !== "??" && !cat.name.match(/^(Root|LegacyRoot)\s+\d+$/))
        .map((cat: any) => ({ id: String(cat.id), name: cat.name, emoji: cat.icon || "📁" }));
    }
    return fallbackCategories as Category[];
  }, [categoryData]);

  const suggestions = useMemo<Suggestion[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const results: Suggestion[] = categories
      .filter((c) => c.name.toLowerCase().includes(q))
      .map((c) => ({ ...c, type: "category" }));
    for (const parent of categoryTree as any[]) {
      const parentEmoji = parent.icon || "📁";
      for (const sub of parent.children ?? []) {
        if (sub.name.toLowerCase().includes(q)) {
          results.push({
            id: String(sub.id),
            name: sub.name,
            emoji: sub.icon || parentEmoji,
            type: "subcategory",
            parentName: parent.name,
            categoryIcon: parentEmoji,
          });
        }
      }
    }
    return results.slice(0, 20);
  }, [searchQuery, categories, categoryTree]);

  const openCategory = useCallback((id: string) => navigation.navigate("CategoryDetail", { id }), [navigation]);

  const openSuggestion = (s: Suggestion) => {
    setSearchQuery("");
    if (s.type === "subcategory" && s.parentName) {
      navigation.navigate("SubcategoryDetail", {
        subcategory: s.name,
        categoryName: s.parentName,
        categoryIcon: s.categoryIcon || "📁",
      });
    } else {
      openCategory(s.id);
    }
  };

  const gridColumns = columns(80);
  // Percentage widths fill the row on any screen; the small margin avoids sub-pixel wrapping.
  const tileWidth = `${100 / gridColumns - 0.1}%` as const;
  // Two full rows before "Show all", whatever the screen width.
  const visibleCategories = showAllCategories ? categories : categories.slice(0, gridColumns * 2);
  const searching = searchQuery.trim().length >= 2;
  const hasNoCards = !!user && !isLoadingMyCards && (myCards as any[]).length === 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: gutter, paddingBottom: 24, gap: 18 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[colors.primary]} tintColor={colors.primary} />
        }
      >
        <View style={{ gap: 12 }}>
          <View style={styles.topRow}>
            <Tap style={styles.location} onPress={() => setShowLocationPicker(true)} accessibilityLabel="Choose city">
              <MapPin size={18} color={colors.destructive} />
              <Text style={[styles.city, { color: colors.foreground }]} numberOfLines={1}>
                {locationLoading ? "Detecting..." : city ?? (permissionDenied ? "Set location" : "Select City")}
              </Text>
              <ChevronDown size={16} color={colors.foreground} />
            </Tap>
            {user ? (
              <Tap style={[styles.credits, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => navigation.navigate("Credits")}>
                <Text style={{ fontSize: 14 }}>🪙</Text>
                <Text style={{ color: colors.foreground, fontWeight: "700", fontSize: 13 }}>Credits: {credits}</Text>
              </Tap>
            ) : null}
          </View>

          <View style={styles.searchRow}>
            <View style={{ flex: 1 }}>
              <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search categories..." />
            </View>
            <IconButton
              icon={SlidersHorizontal}
              label="Filters"
              color={showFilters ? colors.primaryForeground : colors.mutedForeground}
              background={showFilters ? colors.primary : undefined}
              onPress={() => setShowFilters((v) => !v)}
            />
          </View>

          {showFilters ? (
            <View style={{ gap: 8 }}>
              <ChipRow>
                {[0, 3, 4, 5].map((r) => (
                  <Chip key={r} label={r === 0 ? "Any rating" : `${r}+ ★`} active={minRating === r} onPress={() => setMinRating(r)} />
                ))}
              </ChipRow>
              <ChipRow>
                {[0, 5, 10, 25, 50].map((d) => (
                  <Chip key={d} label={d === 0 ? "Any distance" : `${d} km`} active={maxDistance === d} onPress={() => setMaxDistance(d)} />
                ))}
              </ChipRow>
            </View>
          ) : null}
        </View>

        {searching ? (
          <View style={surface(colors)}>
            {suggestions.length === 0 ? (
              <Text style={[styles.noResults, { color: colors.mutedForeground }]}>No results found</Text>
            ) : (
              suggestions.map((s) => (
                <Tap key={s.type + s.id} style={styles.suggestion} onPress={() => openSuggestion(s)}>
                  <Text style={{ fontSize: 22 }}>{s.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.foreground, fontSize: 15, fontWeight: "600" }} numberOfLines={1}>{s.name}</Text>
                    {s.parentName ? (
                      <Text style={{ color: colors.mutedForeground, fontSize: 12 }} numberOfLines={1}>{s.parentName}</Text>
                    ) : null}
                  </View>
                </Tap>
              ))
            )}
          </View>
        ) : (
          <>
            {hasNoCards ? (
              <View style={[styles.welcome, { backgroundColor: `${colors.primary}0f`, borderColor: `${colors.primary}33` }]}>
                <Text style={{ color: colors.foreground, fontSize: 15, fontWeight: "800" }}>Welcome to Instantly! 👋</Text>
                <Text style={{ color: colors.mutedForeground, fontSize: 13, marginTop: 4 }}>
                  Create your first digital business card to appear in the directory.
                </Text>
                <ActionButton
                  label="Create Your Card"
                  icon={<Plus size={16} color={colors.primaryForeground} />}
                  style={{ marginTop: 12, alignSelf: "flex-start" }}
                  onPress={() => navigation.navigate("CardCreate")}
                />
              </View>
            ) : null}

            <View>
              <View style={styles.categoryHeader}>
                <View style={{ flex: 1 }}>
                  <SectionTitle title="Categories" />
                </View>
                {isBusiness ? (
                  <ActionButton label="Promote Business" variant="soft" style={styles.promote} onPress={() => navigation.navigate("ChooseListingType")} />
                ) : null}
              </View>
              <View style={styles.grid}>
                {isLoadingCategories
                  ? Array.from({ length: gridColumns * 2 }).map((_, i) => (
                      <View key={i} style={{ width: tileWidth, alignItems: "center", gap: 6 }}>
                        <Skeleton style={styles.categoryIcon} />
                        <Skeleton style={{ height: 10, width: 48, borderRadius: 4 }} />
                      </View>
                    ))
                  : visibleCategories.map((cat) => (
                      <CategoryTile key={cat.id} category={cat} width={tileWidth} onPress={openCategory} />
                    ))}
              </View>
              {categories.length > gridColumns * 2 ? (
                <ActionButton
                  label={showAllCategories ? "Show less" : "Show all categories"}
                  variant="soft"
                  style={{ marginTop: 14 }}
                  onPress={() => setShowAllCategories((v) => !v)}
                />
              ) : null}
            </View>

            <PromotedVouchers />
            <DealOfTheDaySection />
            <TrendingSection />
            {user ? <Recommendations /> : null}
          </>
        )}
      </ScrollView>

      {hasNoCards ? (
        <Tap
          style={[styles.fab, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
          onPress={() => navigation.navigate("CardCreate")}
          accessibilityLabel="Create your card"
        >
          <Plus size={24} color={colors.primaryForeground} />
        </Tap>
      ) : null}

      <LocationPickerModal visible={showLocationPicker} onClose={() => setShowLocationPicker(false)} />
    </View>
  );
};

/** Horizontally scrolling list of cards that bleeds to the screen edges. */
function Rail({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
      {children}
    </ScrollView>
  );
}

const PromotedVouchers = memo(function PromotedVouchers() {
  const colors = useColors();
  const navigation = useNavigation<any>();
  const { data: vouchers = [], isLoading } = useVouchers();
  const featured = useMemo(() => vouchers.filter((v) => v.status === "active").slice(0, 6), [vouchers]);

  if (isLoading || featured.length === 0) return null;

  return (
    <View>
      <SectionTitle title="Hot Deals & Vouchers" action="View All" onAction={() => navigation.navigate("Vouchers")} />
      <Rail>
        {featured.map((v) => (
          <Tap key={v.id} style={[surface(colors), styles.railCard]} onPress={() => navigation.navigate("VoucherDetail", { id: v.id })}>
            <View style={styles.voucherImage}>
              <Image
                source={v.voucher_image ? { uri: v.voucher_image } : require("../../assets/Instantlly_Logo-removebg.png")}
                style={StyleSheet.absoluteFill}
                resizeMode="contain"
              />
            </View>
            <Text style={[styles.cardTitle, { color: colors.foreground }]} numberOfLines={2}>{v.title}</Text>
            <Text style={{ color: colors.primary, fontSize: 15, fontWeight: "800" }}>₹{formatINR(v.original_price)}</Text>
            {v.discount_label ? (
              <Text style={{ color: colors.destructive, fontSize: 11, fontWeight: "700" }} numberOfLines={1}>
                {v.discount_label} with code
              </Text>
            ) : null}
          </Tap>
        ))}
      </Rail>
    </View>
  );
});

const DealOfTheDaySection = memo(function DealOfTheDaySection() {
  const colors = useColors();
  const navigation = useNavigation<any>();
  const { data: deal } = useDealOfTheDay();
  if (!deal) return null;

  const discountPct = Math.round(((deal.original_price - deal.discounted_price) / deal.original_price) * 100);
  const open = () => navigation.navigate("VoucherDetail", { id: deal.id });

  return (
    <Tap style={[surface(colors), styles.deal, { borderColor: `${colors.primary}40`, borderWidth: 1 }]} onPress={open}>
      <View style={styles.dealHeader}>
        <Gift size={18} color={colors.primary} />
        <Text style={{ color: colors.primary, fontSize: 13, fontWeight: "800", flex: 1 }}>Deal of the Day</Text>
        {discountPct > 0 ? (
          <Text style={{ color: colors.destructive, fontSize: 11, fontWeight: "800" }}>{discountPct}% OFF with code</Text>
        ) : null}
      </View>
      <Text style={{ color: colors.foreground, fontSize: 17, fontWeight: "800" }}>{deal.title}</Text>
      {deal.subtitle ? (
        <Text style={{ color: colors.mutedForeground, fontSize: 13 }} numberOfLines={3}>{deal.subtitle}</Text>
      ) : null}
      <Text style={{ color: colors.primary, fontSize: 19, fontWeight: "800" }}>₹{formatINR(deal.original_price)}</Text>
      {discountPct > 0 ? (
        <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>Apply promo to unlock ₹{formatINR(deal.discounted_price)}</Text>
      ) : null}
      <ActionButton label="Grab This Deal" icon={<Gift size={16} color={colors.primaryForeground} />} onPress={open} style={{ marginTop: 4 }} />
    </Tap>
  );
});

const TrendingSection = memo(function TrendingSection() {
  const colors = useColors();
  const navigation = useNavigation<any>();
  const { data: trending = [], isLoading } = useTrendingBusinesses();
  if (isLoading || trending.length === 0) return null;

  return (
    <View>
      <SectionTitle title="Trending Now" />
      <Rail>
        {trending.slice(0, 8).map((card: any, i: number) => (
          <Tap key={card.id} style={[surface(colors), styles.railCard]} onPress={() => navigation.navigate("BusinessDetail", { id: card.id })}>
            <View style={styles.trendingTop}>
              <View style={[styles.smallLogo, { backgroundColor: `${colors.primary}14` }]}>
                {card.logo_url ? <Image source={{ uri: card.logo_url }} style={styles.fillImage} /> : <Text>🏢</Text>}
              </View>
              <Text style={{ color: colors.primary, fontSize: 11, fontWeight: "800" }}>#{i + 1}</Text>
            </View>
            <Text style={[styles.cardTitle, { color: colors.foreground }]} numberOfLines={1}>{card.full_name}</Text>
            <Text style={{ color: colors.mutedForeground, fontSize: 11 }} numberOfLines={1}>{card.category}</Text>
            <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>👁 {card.viewCount} views this week</Text>
          </Tap>
        ))}
      </Rail>
    </View>
  );
});

const Recommendations = memo(function Recommendations() {
  const colors = useColors();
  const navigation = useNavigation<any>();
  const { data: allCards = [], isLoading } = useDirectoryCards();

  const recommendations = useMemo(() => {
    const cards = (allCards as any[]) || [];
    const featured = cards.filter((c) => c.is_popular || c._source === "promotion").slice(0, 6);
    return featured.length > 0 ? featured : cards.slice(0, 6);
  }, [allCards]);

  if (!isLoading && recommendations.length === 0) return null;

  return (
    <View>
      <SectionTitle title="Recommended for You" />
      <Rail>
        {isLoading
          ? [1, 2, 3].map((i) => <Skeleton key={i} style={{ height: 130, width: 220, borderRadius: 16 }} />)
          : recommendations.map((card: any) => {
              const cardId = `${card._source === "promotion" ? "promo" : "card"}-${card._numericId || card.id}`;
              return (
                <Tap key={cardId} style={[surface(colors), styles.recommendation]} onPress={() => navigation.navigate("BusinessDetail", { id: cardId })}>
                  <View style={styles.trendingTop}>
                    <View style={[styles.smallLogo, { backgroundColor: `${colors.primary}14` }]}>
                      {card.logo_url ? <Image source={{ uri: card.logo_url }} style={styles.fillImage} /> : <Text>🏢</Text>}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cardTitle, { color: colors.foreground }]} numberOfLines={1}>{card.full_name}</Text>
                      <Text style={{ color: colors.mutedForeground, fontSize: 11 }} numberOfLines={1}>{card.category}</Text>
                    </View>
                  </View>
                  {card.description ? (
                    <Text style={{ color: colors.mutedForeground, fontSize: 12 }} numberOfLines={2}>{card.description}</Text>
                  ) : null}
                  {card.city ? (
                    <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>📍 {card.city}</Text>
                  ) : null}
                </Tap>
              );
            })}
      </Rail>
    </View>
  );
});

const styles = StyleSheet.create({
  fillImage: { position: "absolute", width: "100%", height: "100%" },
  fab: {
    position: "absolute",
    right: 16,
    bottom: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  topRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  location: { flex: 1, flexDirection: "row", alignItems: "center", gap: 5, minHeight: 40 },
  city: { fontSize: 17, fontWeight: "800", flexShrink: 1 },
  credits: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 36, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  noResults: { textAlign: "center", paddingVertical: 24, fontSize: 14 },
  suggestion: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 14, minHeight: 56 },
  welcome: { borderRadius: 16, borderWidth: 1, padding: 16 },
  categoryHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  promote: { minHeight: 34, marginBottom: 10, paddingHorizontal: 10 },
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 14 },
  categoryIcon: { width: 62, height: 62, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  categoryName: { fontSize: 11, fontWeight: "600", textAlign: "center", lineHeight: 14 },
  railCard: { width: 172, padding: 12, gap: 6 },
  voucherImage: { height: 80, borderRadius: 10, overflow: "hidden", backgroundColor: "#fff" },
  cardTitle: { fontSize: 13, fontWeight: "700" },
  deal: { padding: 16, gap: 6 },
  dealHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  trendingTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  smallLogo: { width: 36, height: 36, borderRadius: 10, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  recommendation: { width: 224, padding: 12, gap: 8 },
});

export default Index;

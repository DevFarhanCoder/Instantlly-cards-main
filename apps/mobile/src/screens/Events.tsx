import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Keyboard,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useNavigation, useScrollToTop } from "@react-navigation/native";
import { Calendar, ChevronLeft, ChevronRight, MapPin, Plus, ScanLine, Ticket, Users, X } from "lucide-react-native";
import { ActionButton, Chip, ChipRow, EmptyState, SearchBar, Segmented, surface, Tap } from "../components/design";
import { Skeleton } from "../components/ui/skeleton";
import { useUserRole } from "../hooks/useUserRole";
import { useMyRegistrations } from "../hooks/useEvents";
import { useUserLocation } from "../hooks/useUserLocation";
import { useListEventsQuery, AppEvent } from "../store/api/eventsApi";
import { useColors } from "../theme/colors";
import { useResponsive } from "../theme/responsive";

type TabType = "all" | "nearby";
type PriceType = "all" | "free" | "paid";

const PAGE_SIZE = 20;

const EVENT_CATEGORIES = [
  "Awards",
  "Conference",
  "Networking",
  "Workshop",
  "Seminar",
  "Exhibition",
  "Concert",
  "Sports",
  "Festival",
  "Other",
];

const EventRow = memo(function EventRow({ event, onPress }: { event: AppEvent; onPress: (id: AppEvent["id"]) => void }) {
  const colors = useColors();
  const free = !event.ticket_price || event.ticket_price === 0;
  const logo = typeof event.company_logo === "string" && event.company_logo.startsWith("http") ? event.company_logo : null;
  const venue = event.venue || event.location;

  return (
    <Tap style={[surface(colors), styles.event]} onPress={() => onPress(event.id)} accessibilityLabel={event.title}>
      <View style={[styles.thumb, { backgroundColor: `${colors.primary}12` }]}>
        {logo ? (
          <Image source={{ uri: logo }} style={styles.thumbImage} resizeMode="cover" />
        ) : (
          <Image source={require("../../assets/Instantlly_Logo-removebg.png")} style={styles.thumbFallback} resizeMode="contain" />
        )}
      </View>
      <View style={styles.eventBody}>
        <Text style={[styles.eventTitle, { color: colors.foreground }]} numberOfLines={2}>
          {event.title}
        </Text>
        <View style={styles.meta}>
          <Calendar size={13} color={colors.mutedForeground} />
          <Text style={[styles.metaText, { color: colors.mutedForeground }]} numberOfLines={1}>
            {new Date(event.date).toLocaleDateString()} • {event.time}
          </Text>
        </View>
        {venue ? (
          <View style={styles.meta}>
            <MapPin size={13} color={colors.mutedForeground} />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]} numberOfLines={1}>
              {venue}
            </Text>
          </View>
        ) : null}
        <View style={styles.badges}>
          <Text
            style={[
              styles.price,
              free
                ? { color: colors.success, backgroundColor: `${colors.success}1a` }
                : { color: colors.primary, backgroundColor: `${colors.primary}14` },
            ]}
          >
            {free ? "FREE" : `₹${event.ticket_price}`}
          </Text>
          <View style={styles.meta}>
            <Users size={13} color={colors.mutedForeground} />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              {event._count?.registrations || event.attendee_count || 0} registered
            </Text>
          </View>
        </View>
      </View>
    </Tap>
  );
});

function CalendarModal({
  visible,
  selected,
  onClose,
  onSelect,
}: {
  visible: boolean;
  selected: Date | null;
  onClose: () => void;
  onSelect: (date: Date | null) => void;
}) {
  const colors = useColors();
  const { width } = useResponsive();
  const [month, setMonth] = useState(() => new Date());

  useEffect(() => {
    if (visible) setMonth(selected ?? new Date());
  }, [visible, selected]);

  const year = month.getFullYear();
  const m = month.getMonth();
  const cells: (number | null)[] = [
    ...Array(new Date(year, m, 1).getDay()).fill(null),
    ...Array.from({ length: new Date(year, m + 1, 0).getDate() }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable
          style={[styles.calendar, { backgroundColor: colors.card, width: Math.min(340, width - 32) }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.calendarHeader}>
            <Tap style={styles.calendarArrow} onPress={() => setMonth(new Date(year, m - 1, 1))} accessibilityLabel="Previous month">
              <ChevronLeft size={20} color={colors.primary} />
            </Tap>
            <Text style={{ fontSize: 15, fontWeight: "700", color: colors.foreground }}>
              {month.toLocaleString("default", { month: "long", year: "numeric" })}
            </Text>
            <Tap style={styles.calendarArrow} onPress={() => setMonth(new Date(year, m + 1, 1))} accessibilityLabel="Next month">
              <ChevronRight size={20} color={colors.primary} />
            </Tap>
          </View>
          <View style={styles.week}>
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
              <Text key={d} style={[styles.weekday, { color: colors.mutedForeground }]}>{d}</Text>
            ))}
          </View>
          <View style={styles.grid}>
            {cells.map((day, index) => {
              const isSelected =
                day !== null && selected?.getFullYear() === year && selected.getMonth() === m && selected.getDate() === day;
              return (
                <Pressable
                  key={index}
                  disabled={!day}
                  onPress={() => onSelect(new Date(year, m, day!))}
                  style={[styles.day, isSelected && { backgroundColor: colors.primary }]}
                >
                  <Text style={{ fontSize: 14, color: isSelected ? colors.primaryForeground : colors.foreground, fontWeight: isSelected ? "700" : "400" }}>
                    {day ?? ""}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.calendarActions}>
            <ActionButton label="Clear" variant="outline" style={{ flex: 1 }} onPress={() => onSelect(null)} />
            <ActionButton label="Done" style={{ flex: 1 }} onPress={onClose} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const Events = () => {
  const colors = useColors();
  const { isTablet } = useResponsive();
  const navigation = useNavigation<any>();
  const listRef = useRef<FlatList<AppEvent>>(null);
  const searchRef = useRef<TextInput>(null);
  useScrollToTop(listRef);

  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>("all");
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [priceType, setPriceType] = useState<PriceType>("all");
  const { isBusiness } = useUserRole();
  const { registrations } = useMyRegistrations();
  const passCount = registrations.length;
  const userLocation = useUserLocation();

  const [limit, setLimit] = useState(PAGE_SIZE);
  const [refreshing, setRefreshing] = useState(false);

  // city from GPS — only used for "nearby" tab
  const nearbyCity = userLocation?.city ?? null;
  const cityFilter = activeTab === "nearby" && nearbyCity ? nearbyCity : undefined;

  const { data, isLoading, isFetching, refetch } = useListEventsQuery(
    {
      page: 1,
      limit,
      search: searchQuery || undefined,
      city: cityFilter,
      category: activeCategory || undefined,
      date: selectedDate ? selectedDate.toISOString().split("T")[0] : undefined,
      priceType: priceType === "all" ? undefined : priceType,
    },
    { refetchOnMountOrArgChange: 30 },
  );

  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [searchQuery, activeTab, activeCategory, selectedDate, priceType, nearbyCity]);

  const events: AppEvent[] = data?.data ?? [];
  const hasMore = events.length >= limit && events.length > 0;

  // Unique venue suggestions from currently loaded events.
  const venueSuggestions = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const e of events) {
      const v = (e.venue || e.location || "").trim();
      if (v && !seen.has(v.toLowerCase())) {
        seen.add(v.toLowerCase());
        out.push(v);
      }
    }
    const q = searchQuery.trim().toLowerCase();
    return (q ? out.filter((v) => v.toLowerCase().includes(q)) : out).slice(0, 12);
  }, [events, searchQuery]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setLimit(PAGE_SIZE);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const loadMore = useCallback(() => {
    if (!isFetching && !isLoading && hasMore) setLimit((prev) => prev + PAGE_SIZE);
  }, [isFetching, isLoading, hasMore]);

  const openEvent = useCallback((id: AppEvent["id"]) => navigation.navigate("EventDetail", { id }), [navigation]);

  const renderItem = useCallback(
    ({ item }: { item: AppEvent }) => (
      <View style={isTablet ? styles.gridItem : undefined}>
        <EventRow event={item} onPress={openEvent} />
      </View>
    ),
    [openEvent, isTablet],
  );

  const header = (
    <View style={styles.headerBlock}>
      <View style={styles.titleRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.screenTitle, { color: colors.foreground }]}>Events Market</Text>
          {typeof data?.total === "number" ? (
            <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>
              {data.total} {data.total === 1 ? "event" : "events"}
            </Text>
          ) : null}
        </View>
        <ActionButton
          label="My Passes"
          variant="soft"
          icon={<Ticket size={16} color={colors.primary} />}
          onPress={() => navigation.navigate("MyPasses")}
        />
        {passCount > 0 ? (
          <View style={[styles.passBadge, { backgroundColor: colors.destructive }]}>
            <Text style={{ color: "#fff", fontSize: 10, fontWeight: "800" }}>{passCount}</Text>
          </View>
        ) : null}
      </View>

      {isBusiness ? (
        <View style={styles.businessRow}>
          <ActionButton
            label="Create"
            icon={<Plus size={16} color={colors.primaryForeground} />}
            style={{ flex: 1 }}
            onPress={() => navigation.navigate("EventCreate")}
          />
          <ActionButton
            label="Scan QR"
            variant="outline"
            icon={<ScanLine size={16} color={colors.primary} />}
            style={{ flex: 1 }}
            onPress={() => navigation.navigate("UnifiedScanner")}
          />
        </View>
      ) : null}

      <SearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search events or venues..."
        onFocus={() => setSearchFocused(true)}
        onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
      />
      {searchFocused && venueSuggestions.length > 0 ? (
        <ChipRow>
          {venueSuggestions.map((venue) => (
            <Chip
              key={venue}
              label={venue}
              active={searchQuery.trim().toLowerCase() === venue.toLowerCase()}
              onPress={() => {
                setSearchQuery(venue);
                Keyboard.dismiss();
              }}
            />
          ))}
        </ChipRow>
      ) : null}

      <Segmented
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { value: "all", label: "All Events" },
          { value: "nearby", label: "Near Me" },
        ]}
      />

      <ChipRow>
        <Chip label="All" active={!activeCategory} onPress={() => setActiveCategory(null)} />
        {EVENT_CATEGORIES.map((category) => (
          <Chip
            key={category}
            label={category}
            active={activeCategory === category}
            onPress={() => setActiveCategory(activeCategory === category ? null : category)}
          />
        ))}
      </ChipRow>

      <ChipRow>
        <Chip
          label={selectedDate ? selectedDate.toLocaleDateString() : "Pick date"}
          active={!!selectedDate}
          icon={<Calendar size={15} color={selectedDate ? colors.primaryForeground : colors.mutedForeground} />}
          onPress={() => setShowDatePicker(true)}
        />
        {selectedDate ? (
          <Chip label="Clear date" icon={<X size={14} color={colors.mutedForeground} />} onPress={() => setSelectedDate(null)} />
        ) : null}
        <Chip label="Free" active={priceType === "free"} onPress={() => setPriceType(priceType === "free" ? "all" : "free")} />
        <Chip label="Paid" active={priceType === "paid"} onPress={() => setPriceType(priceType === "paid" ? "all" : "paid")} />
      </ChipRow>

      {activeTab === "nearby" ? (
        <View style={styles.meta}>
          {nearbyCity ? <MapPin size={14} color={colors.primary} /> : <ActivityIndicator size="small" color={colors.primary} />}
          <Text style={{ color: nearbyCity ? colors.primary : colors.mutedForeground, fontSize: 13, fontWeight: "600" }}>
            {nearbyCity ? `Events in ${nearbyCity}` : "Detecting your location..."}
          </Text>
        </View>
      ) : null}
    </View>
  );

  const empty = isLoading ? (
    <View style={{ gap: 12 }}>
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} style={{ height: 120, borderRadius: 16 }} />
      ))}
    </View>
  ) : (
    <EmptyState
      emoji={activeTab === "nearby" && !nearbyCity ? "📍" : "🔍"}
      title={
        activeTab === "nearby" && !nearbyCity
          ? "Waiting for location..."
          : activeTab === "nearby"
          ? `No events found in ${nearbyCity}`
          : searchQuery
          ? `No events match "${searchQuery}"`
          : "No events found"
      }
      actionLabel={activeTab === "nearby" && nearbyCity ? "Show all events" : searchQuery ? "Clear search" : undefined}
      onAction={activeTab === "nearby" ? () => setActiveTab("all") : () => setSearchQuery("")}
    />
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        ref={listRef}
        key={isTablet ? "grid" : "list"}
        numColumns={isTablet ? 2 : 1}
        columnWrapperStyle={isTablet ? { gap: 12 } : undefined}
        data={events}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={
          isFetching && !isLoading ? <ActivityIndicator style={{ paddingVertical: 16 }} color={colors.primary} /> : null
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={6}
        windowSize={7}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[colors.primary]} tintColor={colors.primary} />
        }
      />

      <CalendarModal
        visible={showDatePicker}
        selected={selectedDate}
        onClose={() => setShowDatePicker(false)}
        onSelect={(date) => {
          setSelectedDate(date);
          setShowDatePicker(false);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  headerBlock: { gap: 12, marginBottom: 4 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  screenTitle: { fontSize: 22, fontWeight: "800" },
  passBadge: { position: "absolute", top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  businessRow: { flexDirection: "row", gap: 8 },
  gridItem: { flex: 1, maxWidth: "50%" },
  event: { flexDirection: "row", padding: 10, gap: 12 },
  thumb: { width: 92, height: 104, borderRadius: 12, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  thumbImage: { width: 92, height: 104 },
  thumbFallback: { width: 56, height: 56 },
  eventBody: { flex: 1, gap: 4 },
  eventTitle: { fontSize: 15, fontWeight: "700", lineHeight: 20 },
  meta: { flexDirection: "row", alignItems: "center", gap: 5 },
  metaText: { fontSize: 12, flexShrink: 1 },
  badges: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 2, flexWrap: "wrap" },
  price: { fontSize: 11, fontWeight: "800", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: "hidden" },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center" },
  calendar: { borderRadius: 18, padding: 16 },
  calendarHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  calendarArrow: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  week: { flexDirection: "row", marginBottom: 4 },
  weekday: { width: `${100 / 7}%`, textAlign: "center", fontSize: 11, fontWeight: "700" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  day: { width: `${100 / 7}%`, height: 38, alignItems: "center", justifyContent: "center", borderRadius: 10 },
  calendarActions: { flexDirection: "row", gap: 8, marginTop: 12 },
});

export default Events;

import { useCallback, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Edit, Eye, Plus, RotateCcw, Trash2 } from "lucide-react-native";
import { ActionButton, EmptyState, IconButton, ScreenHeader, surface } from "../components/design";
import { Button } from "../components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Skeleton } from "../components/ui/skeleton";
import { useAuth } from "../hooks/useAuth";
import { useUserRole } from "../hooks/useUserRole";
import {
  useDeletePromotionMutation,
  useGetMyPromotionsQuery,
  useUpdatePromotionMutation,
} from "../store/api/promotionsApi";
import { toast } from "../lib/toast";
import { getTierColor, getTierLabel, type Tier } from "../utils/tierFeatures";
import { useColors } from "../theme/colors";

const statusOf = (status: string, colors: ReturnType<typeof useColors>) => {
  if (status === "active") return { label: "Active", color: colors.success };
  if (status === "pending_payment") return { label: "Pending payment", color: colors.warning };
  if (status === "expired") return { label: "Expired", color: colors.destructive };
  return { label: status, color: colors.mutedForeground };
};

const lastTouched = (p: any) => new Date(p?.updated_at || p?.created_at || 0).getTime();

const MyPromotions = () => {
  const colors = useColors();
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const { isBusiness } = useUserRole();
  const { data = [], isLoading, refetch } = useGetMyPromotionsQuery(undefined, { skip: !user });
  const [updatePromotion] = useUpdatePromotionMutation();
  const [deletePromotion] = useDeletePromotionMutation();
  const [confirm, setConfirm] = useState<{ promo: any; permanent: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Cancelled ones sink to the top of the list so they can be restored, then newest first.
  const promotions = useMemo(
    () =>
      [...(data as any[])].sort((a, b) => {
        const rank = (p: any) => (p?.status === "cancelled" ? 0 : 1);
        return rank(a) - rank(b) || lastTouched(b) - lastTouched(a);
      }),
    [data],
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const restore = async (promo: any) => {
    try {
      await updatePromotion({ id: promo.id, data: { status: "active" } }).unwrap();
      toast.success("Promotion restored");
      refetch();
    } catch (e: any) {
      toast.error(e?.data?.error || "Failed to undo cancel");
    }
  };

  const confirmRemoval = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      if (confirm.permanent) {
        await deletePromotion(confirm.promo.id).unwrap();
        toast.success("Promotion deleted permanently");
      } else {
        await updatePromotion({ id: confirm.promo.id, data: { status: "cancelled" } }).unwrap();
        toast.success("Promotion deleted successfully");
      }
      setConfirm(null);
      refetch();
    } catch (e: any) {
      toast.error(e?.data?.error || "Failed to delete promotion");
    } finally {
      setBusy(false);
    }
  };

  const renderItem = ({ item: promo }: { item: any }) => {
    const status = statusOf(promo.status, colors);
    const tier = (promo.tier || "free") as Tier;
    const premium = tier !== "free" && promo.status === "active";
    const category = promo.business_card?.category;
    const categories = category ? (Array.isArray(category) ? category : [category]).join(" • ") : null;
    const cancelled = promo.status === "cancelled";

    return (
      <View style={[surface(colors), styles.card]}>
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={2}>
              {promo.business_name || "Business"}
            </Text>
            {categories ? (
              <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 2 }} numberOfLines={1}>
                {categories}
              </Text>
            ) : null}
          </View>
          <Text style={[styles.pill, { color: status.color, backgroundColor: `${status.color}1f` }]}>{status.label}</Text>
        </View>

        {(premium || promo.expiry_date) && (
          <View style={styles.metaRow}>
            {premium ? (
              <Text style={[styles.pill, { color: getTierColor(tier), backgroundColor: `${getTierColor(tier)}20` }]}>
                {getTierLabel(tier)}
              </Text>
            ) : null}
            {promo.expiry_date ? (
              <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>
                Expires {new Date(promo.expiry_date).toLocaleDateString()}
              </Text>
            ) : null}
          </View>
        )}

        {promo.status === "pending_payment" ? (
          <ActionButton
            label="Complete payment"
            style={{ marginTop: 12, backgroundColor: colors.warning }}
            onPress={() =>
              navigation.navigate("PremiumPlanSelection", {
                promotionId: promo.id,
                businessCardId: promo.business_card_id,
              })
            }
          />
        ) : null}

        <View style={styles.actions}>
          <ActionButton
            label="View"
            variant="soft"
            icon={<Eye size={16} color={colors.primary} />}
            style={styles.action}
            onPress={() => navigation.navigate("BusinessDetail", { id: `promo-${promo.id}` })}
          />
          {isBusiness && (
            <ActionButton
              label="Edit"
              variant="soft"
              icon={<Edit size={16} color={colors.primary} />}
              style={styles.action}
              onPress={() => navigation.navigate("BusinessPromotionForm", { promotionId: promo.id, editMode: true })}
            />
          )}
          {isBusiness && cancelled && (
            <ActionButton
              label="Restore"
              variant="outline"
              icon={<RotateCcw size={16} color={colors.primary} />}
              style={styles.action}
              onPress={() => restore(promo)}
            />
          )}
          {isBusiness && (
            <IconButton
              icon={Trash2}
              label={cancelled ? "Delete permanently" : "Cancel promotion"}
              color={colors.destructive}
              background={`${colors.destructive}12`}
              size={42}
              onPress={() => setConfirm({ promo, permanent: cancelled })}
            />
          )}
        </View>
      </View>
    );
  };

  const header = (
    <ScreenHeader
      title="My Promotions"
      onBack={() => navigation.goBack()}
      right={user ? <IconButton icon={Plus} label="Promote a business" onPress={() => navigation.navigate("ChooseListingType")} /> : null}
    />
  );

  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {header}
        <EmptyState
          emoji="🔒"
          title="Sign in to see your promotions"
          actionLabel="Sign In"
          onAction={() => navigation.navigate("Auth")}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {header}
      <FlatList
        data={promotions}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} tintColor={colors.primary} />}
        ListHeaderComponent={
          !isBusiness && promotions.length > 0 ? (
            <Text style={{ color: colors.mutedForeground, fontSize: 12, marginBottom: 10 }}>
              Turn on Business mode in the menu to edit or cancel promotions.
            </Text>
          ) : null
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={{ gap: 12 }}>
              <Skeleton style={{ height: 120, borderRadius: 16 }} />
              <Skeleton style={{ height: 120, borderRadius: 16 }} />
            </View>
          ) : (
            <EmptyState
              emoji="📣"
              title="No promotions yet"
              message="Promote your business to appear in category listings."
              actionLabel="Promote Business"
              onAction={() => navigation.navigate("ChooseListingType")}
            />
          )
        }
      />

      <Dialog open={!!confirm} onOpenChange={() => setConfirm(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{confirm?.permanent ? "Delete Permanently?" : "Cancel Promotion?"}</DialogTitle>
          </DialogHeader>
          <View className="gap-3 py-2">
            <Text className="text-sm text-muted-foreground">
              {confirm?.permanent ? "You are about to permanently delete " : "You are about to cancel "}
              <Text className="font-semibold text-foreground">{confirm?.promo?.business_name || "this promotion"}</Text>.
            </Text>
            <Text className="text-xs text-destructive">
              {confirm?.permanent
                ? "This action is irreversible."
                : "This will hide this promotion from active lists. You can restore it later from this screen."}
            </Text>
          </View>
          <View className="mt-2 flex-row gap-2">
            <Button variant="outline" className="flex-1 rounded-xl" disabled={busy} onPress={() => setConfirm(null)}>
              Keep
            </Button>
            <Button variant="destructive" className="flex-1 rounded-xl" disabled={busy} onPress={confirmRemoval}>
              {busy ? "Please wait..." : confirm?.permanent ? "Delete Permanently" : "Cancel Promotion"}
            </Button>
          </View>
        </DialogContent>
      </Dialog>
    </View>
  );
};

const styles = StyleSheet.create({
  list: { padding: 14, gap: 12, paddingBottom: 24 },
  card: { padding: 14 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  title: { fontSize: 16, fontWeight: "700" },
  pill: { fontSize: 11, fontWeight: "700", paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10, overflow: "hidden" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
  actions: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 },
  action: { flex: 1, paddingHorizontal: 8 },
});

export default MyPromotions;

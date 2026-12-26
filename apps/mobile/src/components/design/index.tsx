/**
 * Shared building blocks so every screen looks and behaves the same way.
 * Colours come from the existing theme; nothing here introduces new ones.
 */
import { memo, ReactNode, useState } from "react";
import {
  Image,
  Pressable,
  PressableProps,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";
import { ArrowLeft, ChevronRight, Search, X } from "lucide-react-native";
import { useColors } from "../../theme/colors";
import { useResponsive } from "../../theme/responsive";

/**
 * Pressable with instant visual feedback, so every tap feels acknowledged.
 * `style` must stay a plain value: NativeWind drops function styles on devices.
 */
export function Tap({
  style,
  children,
  onPressIn,
  onPressOut,
  ...props
}: Omit<PressableProps, "style" | "children"> & { style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      {...props}
      onPressIn={(event) => {
        setPressed(true);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        onPressOut?.(event);
      }}
      style={[style, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

export function IconButton({
  icon: Icon,
  onPress,
  label,
  badge,
  size = 40,
  color,
  background,
}: {
  icon: any;
  onPress: () => void;
  label: string;
  badge?: number;
  size?: number;
  color?: string;
  background?: string;
}) {
  const colors = useColors();
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: background ?? "transparent",
      }}
    >
      <Icon size={22} color={color ?? colors.foreground} />
      {!!badge && (
        <View style={[styles.badge, { backgroundColor: colors.destructive, borderColor: colors.card }]}>
          <Text style={[styles.badgeText, { color: colors.destructiveForeground }]}>{badge > 99 ? "99+" : badge}</Text>
        </View>
      )}
    </Tap>
  );
}

/** Title bar for screens that have no header of their own. */
export function ScreenHeader({ title, onBack, right }: { title: string; onBack?: () => void; right?: ReactNode }) {
  const colors = useColors();
  return (
    <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
      {onBack ? <IconButton icon={ArrowLeft} onPress={onBack} label="Go back" /> : <View style={{ width: 8 }} />}
      <Text style={[styles.headerTitle, { color: colors.foreground }]} numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}

export function SearchBar({ value, onChangeText, placeholder, ...props }: TextInputProps) {
  const colors = useColors();
  return (
    <View style={[styles.search, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Search size={18} color={colors.mutedForeground} />
      <TextInput
        {...props}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        returnKeyType="search"
        style={[styles.searchInput, { color: colors.foreground }]}
      />
      {value ? (
        <Tap onPress={() => onChangeText?.("")} hitSlop={10} accessibilityLabel="Clear search">
          <X size={18} color={colors.mutedForeground} />
        </Tap>
      ) : null}
    </View>
  );
}

export const Chip = memo(function Chip({
  label,
  active,
  onPress,
  icon,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
  icon?: ReactNode;
}) {
  const colors = useColors();
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!active }}
      style={[
        styles.chip,
        {
          backgroundColor: active ? colors.primary : colors.card,
          borderColor: active ? colors.primary : colors.border,
        },
      ]}
    >
      {icon}
      <Text style={[styles.chipText, { color: active ? colors.primaryForeground : colors.foreground }]}>{label}</Text>
    </Tap>
  );
});

/** Horizontally scrolling row of chips. */
export function ChipRow({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={[{ flexGrow: 0 }, style]}
      contentContainerStyle={styles.chipRow}
    >
      {children}
    </ScrollView>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const colors = useColors();
  return (
    <View style={[styles.segmented, { backgroundColor: colors.muted }]}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Tap
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[styles.segment, active && { backgroundColor: colors.card, elevation: 1 }]}
          >
            <Text style={[styles.segmentText, { color: active ? colors.primary : colors.mutedForeground }]}>
              {option.label}
            </Text>
          </Tap>
        );
      })}
    </View>
  );
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const colors = useColors();
  return (
    <View style={styles.sectionTitle}>
      <Text style={[styles.sectionTitleText, { color: colors.foreground }]} numberOfLines={1}>
        {title}
      </Text>
      {action ? (
        <Tap onPress={onAction} hitSlop={10} style={styles.sectionAction}>
          <Text style={{ color: colors.primary, fontSize: 13, fontWeight: "600" }}>{action}</Text>
          <ChevronRight size={14} color={colors.primary} />
        </Tap>
      ) : null}
    </View>
  );
}

export function ActionButton({
  label,
  onPress,
  icon,
  variant = "primary",
  style,
  disabled,
}: {
  label: string;
  onPress: () => void;
  icon?: ReactNode;
  variant?: "primary" | "outline" | "soft";
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  const colors = useColors();
  const background =
    variant === "primary" ? colors.primary : variant === "soft" ? `${colors.primary}14` : "transparent";
  const textColor = variant === "primary" ? colors.primaryForeground : colors.primary;
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.button,
        { backgroundColor: background, borderColor: variant === "outline" ? colors.border : "transparent" },
        disabled && { opacity: 0.5 },
        style,
      ]}
    >
      {icon}
      <Text style={[styles.buttonText, { color: textColor }]} numberOfLines={1}>
        {label}
      </Text>
    </Tap>
  );
}

export function EmptyState({
  emoji,
  title,
  message,
  actionLabel,
  onAction,
}: {
  emoji: string;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const colors = useColors();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.muted }]}>
        <Text style={{ fontSize: 34 }}>{emoji}</Text>
      </View>
      <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{title}</Text>
      {message ? <Text style={[styles.emptyMessage, { color: colors.mutedForeground }]}>{message}</Text> : null}
      {actionLabel && onAction ? <ActionButton label={actionLabel} onPress={onAction} style={{ marginTop: 16 }} /> : null}
    </View>
  );
}

export function Avatar({ uri, fallback, size = 48 }: { uri?: string | null; fallback: string; size?: number }) {
  const colors = useColors();
  const frame = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={[frame, styles.avatar, { backgroundColor: `${colors.primary}14` }]}>
      {uri ? (
        <Image source={{ uri }} style={frame} resizeMode="cover" />
      ) : (
        <Text style={{ fontSize: size * 0.42, color: colors.primary, fontWeight: "700" }}>{fallback}</Text>
      )}
    </View>
  );
}

/**
 * Chat avatars arrive as an emoji, an image URL or a whole base64 image.
 * Images must never be printed as text: a base64 string that long freezes the screen.
 */
export function ChatAvatar({ value, size = 48 }: { value?: string | null; size?: number }) {
  const isImage = !!value && /^(https?:|data:image|file:)/.test(value);
  return <Avatar uri={isImage ? value : null} fallback={!isImage && value && value.length <= 8 ? value : "📇"} size={size} />;
}

/** A card's business photos: one fills the width, several scroll sideways. */
export function BusinessImages({ urls, onPress }: { urls: string[]; onPress?: (url: string) => void }) {
  const { contentWidth } = useResponsive();
  if (!urls?.length) return null;
  const width = urls.length === 1 ? "100%" : Math.round((contentWidth - 32) * 0.82);
  const tiles = urls.map((uri, index) => {
    const image = <Image source={{ uri }} style={styles.businessImage} resizeMode="cover" />;
    return onPress ? (
      <Tap key={`${uri}-${index}`} style={{ width }} onPress={() => onPress(uri)} accessibilityLabel={`View business image ${index + 1}`}>
        {image}
      </Tap>
    ) : (
      <View key={`${uri}-${index}`} style={{ width }}>
        {image}
      </View>
    );
  });
  return urls.length === 1 ? (
    <View>{tiles}</View>
  ) : (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 10 }}>
      {tiles}
    </ScrollView>
  );
}

/** A full-width row used in menus and settings-style lists. */
export function ListRow({
  icon: Icon,
  label,
  value,
  onPress,
}: {
  icon: any;
  label: string;
  value?: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Tap onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.row}>
      <Icon size={21} color={colors.mutedForeground} />
      <Text style={[styles.rowLabel, { color: colors.foreground }]} numberOfLines={1}>
        {label}
      </Text>
      {value ? (
        <View style={[styles.rowValue, { backgroundColor: `${colors.primary}14` }]}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: colors.primary }}>{value}</Text>
        </View>
      ) : null}
    </Tap>
  );
}

/** Rounded card surface used across lists. */
export const surface = (colors: ReturnType<typeof useColors>): ViewStyle => ({
  backgroundColor: colors.card,
  borderRadius: 16,
  borderWidth: StyleSheet.hairlineWidth,
  borderColor: colors.border,
});

const styles = StyleSheet.create({
  businessImage: { width: "100%", aspectRatio: 16 / 9, borderRadius: 12 },
  pressed: { opacity: 0.65 },
  badge: {
    position: "absolute",
    top: 2,
    right: 1,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    paddingHorizontal: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { fontSize: 9, fontWeight: "800" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 56,
    paddingHorizontal: 6,
    gap: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: "700" },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: 23,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 15, paddingVertical: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontWeight: "600" },
  chipRow: { gap: 8, paddingVertical: 2 },
  segmented: { flexDirection: "row", borderRadius: 14, padding: 4 },
  segment: { flex: 1, minHeight: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  segmentText: { fontSize: 14, fontWeight: "700" },
  sectionTitle: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10, gap: 8 },
  sectionTitleText: { fontSize: 17, fontWeight: "700", flexShrink: 1 },
  sectionAction: { flexDirection: "row", alignItems: "center", gap: 2 },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  buttonText: { fontSize: 14, fontWeight: "700", flexShrink: 1 },
  empty: { alignItems: "center", paddingHorizontal: 32, paddingVertical: 48 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  emptyTitle: { fontSize: 17, fontWeight: "700", textAlign: "center" },
  emptyMessage: { fontSize: 14, textAlign: "center", marginTop: 6, lineHeight: 20 },
  avatar: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 48, paddingHorizontal: 20 },
  rowLabel: { flex: 1, fontSize: 15, fontWeight: "500" },
  rowValue: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
});

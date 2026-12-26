/**
 * WhatsApp-style tabs: pages slide with the finger, tapping a tab slides to it,
 * and the underline follows. Built on the core ScrollView so it ships over the air.
 */
import { ReactNode, useEffect, useRef, useState } from "react";
import { Animated, NativeScrollEvent, NativeSyntheticEvent, ScrollView, StyleSheet, Text, View } from "react-native";
import { Tap } from "../design";
import { useColors } from "../../theme/colors";
import { useResponsive } from "../../theme/responsive";

export default function SwipeTabs({
  tabs,
  active,
  onChange,
  header,
  between,
  renderPage,
}: {
  tabs: string[];
  active: number;
  onChange: (index: number) => void;
  /** Shown above the tab labels. */
  header?: ReactNode;
  /** Shown between the tab labels and the pages, e.g. a search box. */
  between?: ReactNode;
  renderPage: (index: number) => ReactNode;
}) {
  const colors = useColors();
  const { contentWidth } = useResponsive();
  const [width, setWidth] = useState(contentWidth);
  const [barWidth, setBarWidth] = useState(contentWidth - 32);
  const pagerRef = useRef<ScrollView>(null);
  const initialOffset = useRef({ x: active * contentWidth, y: 0 }).current;
  const scrollX = useRef(new Animated.Value(initialOffset.x)).current;
  const dragged = useRef(false);
  // Pages are built when first visible or next to the visible one, then kept.
  const visited = useRef(new Set<number>()).current;

  useEffect(() => {
    pagerRef.current?.scrollTo({ x: active * width, animated: true });
  }, [active, width]);

  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!dragged.current) return;
    dragged.current = false;
    const index = Math.round(event.nativeEvent.contentOffset.x / width);
    if (index !== active) onChange(index);
  };

  const tabWidth = barWidth / tabs.length;
  const last = tabs.length - 1;

  return (
    <View style={styles.fill}>
      <View style={[styles.top, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        {header}
        <View style={styles.bar} onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}>
          {tabs.map((tab, index) => (
            <Tap
              key={tab}
              style={styles.tab}
              onPress={() => onChange(index)}
              accessibilityRole="tab"
              accessibilityState={{ selected: index === active }}
              accessibilityLabel={tab}
            >
              <Text style={[styles.label, { color: index === active ? colors.primary : colors.mutedForeground }]}>{tab}</Text>
            </Tap>
          ))}
          <Animated.View
            style={[
              styles.indicator,
              {
                width: tabWidth,
                backgroundColor: colors.primary,
                transform: [
                  {
                    translateX: scrollX.interpolate({
                      inputRange: [0, width * last],
                      outputRange: [0, tabWidth * last],
                      extrapolate: "clamp",
                    }),
                  },
                ],
              },
            ]}
          />
        </View>
      </View>
      {between}
      <Animated.ScrollView
        ref={pagerRef as any}
        testID="swipe-pager"
        style={styles.fill}
        horizontal
        pagingEnabled
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentOffset={initialOffset}
        onLayout={(e: any) => setWidth(e.nativeEvent.layout.width)}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => {
          dragged.current = true;
        }}
        onMomentumScrollEnd={settle}
      >
        {tabs.map((tab, index) => {
          if (Math.abs(index - active) <= 1) visited.add(index);
          return (
            <View key={tab} style={{ width }}>
              {visited.has(index) ? renderPage(index) : null}
            </View>
          );
        })}
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  top: { borderBottomWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16 },
  bar: { flexDirection: "row" },
  tab: { flex: 1, alignItems: "center", paddingVertical: 12 },
  label: { fontSize: 14, fontWeight: "600" },
  indicator: { position: "absolute", left: 0, bottom: 0, height: 3, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
});

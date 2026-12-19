import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors as defaultColors, useColors } from "../theme/colors";

type Size = "sm" | "md" | "lg";

const FONT: Record<Size, number> = { sm: 11, md: 14, lg: 22 };
const BNP_COLOR = "#b45309";

/**
 * "INSTANTLLY / CARDS" next to "BNP / CAFE" (co-branding), each stacked on two lines.
 * Pass `showInstantlly={false}` to render only the BNP CAFE tag next to an existing logo.
 */
const BrandLockup = ({ size = "sm", showInstantlly = true }: { size?: Size; showInstantlly?: boolean }) => {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors, FONT[size]), [colors, size]);

  return (
    <View style={styles.row} accessibilityLabel="Instantlly Cards and BNP Cafe">
      {showInstantlly && (
        <>
          <View style={styles.col}>
            <Text style={styles.line} numberOfLines={1}>
              <Text style={styles.dark}>INSTANT</Text>
              <Text style={styles.blue}>LLY</Text>
            </Text>
            <Text style={[styles.line, styles.dark]} numberOfLines={1}>CARDS</Text>
          </View>
          <View style={styles.divider} />
        </>
      )}
      <View style={styles.col}>
        <Text style={[styles.line, styles.bnp]} numberOfLines={1}>BNP</Text>
        <Text style={[styles.line, styles.bnp]} numberOfLines={1}>CAFE</Text>
      </View>
    </View>
  );
};

const makeStyles = (colors: typeof defaultColors, fontSize: number) =>
  StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", flexShrink: 1, minWidth: 0 },
    col: { flexShrink: 1 },
    line: { fontSize, lineHeight: Math.round(fontSize * 1.15), fontWeight: "800", letterSpacing: 0.4 },
    dark: { color: colors.foreground },
    blue: { color: "#2bb8e4" },
    bnp: { color: BNP_COLOR },
    divider: {
      width: 1.5,
      alignSelf: "stretch",
      marginHorizontal: Math.max(6, Math.round(fontSize * 0.5)),
      borderRadius: 1,
      backgroundColor: colors.border,
    },
  });

export default BrandLockup;

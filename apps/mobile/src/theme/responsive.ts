import { useWindowDimensions } from "react-native";

/** Widest a phone-style column gets on tablets, foldables and landscape. */
export const CONTENT_MAX_WIDTH = 720;

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const contentWidth = Math.min(width, CONTENT_MAX_WIDTH);
  const isSmall = width < 360;
  const gutter = isSmall ? 12 : 16;
  return {
    width,
    height,
    contentWidth,
    gutter,
    isSmall,
    isTablet: width >= CONTENT_MAX_WIDTH,
    /** Number of equal columns that fit with at least `min` px each. */
    columns: (min: number, max = 8) =>
      Math.max(2, Math.min(max, Math.floor((contentWidth - gutter * 2) / min))),
  };
}

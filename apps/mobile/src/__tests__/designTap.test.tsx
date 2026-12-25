import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { fireEvent, render } from "@testing-library/react-native";
import { Tap } from "../components/design";

// NativeWind discards function styles on devices (not in tests or on web), which unstyles the whole UI.
it("Tap keeps a plain style while showing press feedback", () => {
  const view = render(
    <Tap style={{ flexDirection: "row" }}>
      <Text>Go</Text>
    </Tap>,
  );
  // Pressable is memo-wrapped, so the renderer registers its inner type.
  const style = () => view.UNSAFE_getByType((Pressable as any).type ?? Pressable).props.style;

  fireEvent(view.getByText("Go"), "pressIn");

  expect(typeof style()).not.toBe("function");
  expect(StyleSheet.flatten(style())).toMatchObject({ flexDirection: "row", opacity: 0.65 });
});

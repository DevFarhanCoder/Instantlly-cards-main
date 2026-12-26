import React from "react";
import { Image } from "react-native";
import { render } from "@testing-library/react-native";
import { ChatAvatar } from "../components/design";

it("shows an image avatar as an image and never prints its data as text", () => {
  const value = "data:image/png;base64," + "A".repeat(5000);

  const view = render(<ChatAvatar value={value} />);

  expect(view.queryByText(/base64/)).toBeNull();
  expect(view.UNSAFE_getByType(Image).props.source).toEqual({ uri: value });
});

it("keeps emoji avatars and replaces other long text with the default", () => {
  expect(render(<ChatAvatar value="🏢" />).getByText("🏢")).toBeTruthy();
  expect(render(<ChatAvatar value="/9j/4AAQSkZJRgABAQ" />).getByText("📇")).toBeTruthy();
});

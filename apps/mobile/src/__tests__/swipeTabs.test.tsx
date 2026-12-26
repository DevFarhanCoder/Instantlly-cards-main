import React, { useState } from "react";
import { ScrollView, Text } from "react-native";
import { fireEvent, render } from "@testing-library/react-native";
import SwipeTabs from "../components/layout/SwipeTabs";

const tabs = ["Chats", "Groups", "Sent", "Received"];
const onChange = jest.fn();

function Harness() {
  const [active, setActive] = useState(0);
  return (
    <SwipeTabs
      tabs={tabs}
      active={active}
      onChange={(i) => {
        onChange(i);
        setActive(i);
      }}
      renderPage={(i) => <Text>{`page ${tabs[i]}`}</Text>}
    />
  );
}

const momentumEnd = (x: number) => ({ nativeEvent: { contentOffset: { x } } });

beforeEach(() => jest.restoreAllMocks());

it("slides to a tapped tab and keeps neighbouring pages ready for swiping", () => {
  const scrollTo = jest.spyOn(ScrollView.prototype as any, "scrollTo").mockImplementation(() => {});
  const view = render(<Harness />);
  const pager = view.getByTestId("swipe-pager");
  fireEvent(pager, "layout", { nativeEvent: { layout: { width: 400 } } });
  expect(view.getByText("page Groups")).toBeTruthy();
  expect(view.queryByText("page Received")).toBeNull();

  fireEvent.press(view.getByLabelText("Sent"));

  expect(scrollTo).toHaveBeenLastCalledWith({ x: 800, animated: true });
  expect(view.getByText("page Sent")).toBeTruthy();
  expect(view.getByText("page Received")).toBeTruthy();
});

it("selects the tab a finger swipe lands on, ignoring programmatic scrolling", () => {
  onChange.mockClear();
  const view = render(<Harness />);
  const pager = view.getByTestId("swipe-pager");
  fireEvent(pager, "layout", { nativeEvent: { layout: { width: 400 } } });

  fireEvent(pager, "momentumScrollEnd", momentumEnd(400));
  expect(onChange).not.toHaveBeenCalled();

  fireEvent(pager, "scrollBeginDrag");
  fireEvent(pager, "momentumScrollEnd", momentumEnd(400));

  expect(onChange).toHaveBeenCalledWith(1);
  expect(view.getByLabelText("Groups").props.accessibilityState).toEqual({ selected: true });
});

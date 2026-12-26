import React from "react";
import { BackHandler } from "react-native";
import { act, fireEvent, render } from "@testing-library/react-native";
import Messaging from "../screens/Messaging";

const mockConversation = {
  id: "8",
  business_id: "615",
  business_name: "Asha Traders",
  business_avatar: null,
  business_phone: null,
  unread_count: 0,
  last_message_preview: "Hi",
  updated_at: "2026-04-22T13:05:10.288Z",
};
const mockQuery = { data: [], isLoading: false, refetch: jest.fn() };

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ isFocused: () => true, setParams: jest.fn(), canGoBack: () => true, goBack: jest.fn() }),
  useRoute: () => ({ params: {} }),
  useFocusEffect: (effect: () => void) => require("react").useEffect(effect, [effect]),
}));
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 40 }) }));
jest.mock("expo-contacts", () => ({}));
jest.mock("../components/BulkSendModal", () => ({ getBulkSentCards: jest.fn() }));
jest.mock("../hooks/useAuth", () => ({ useAuth: () => ({ user: { id: 1 } }) }));
jest.mock("../hooks/useMessages", () => ({
  useConversations: () => ({ data: [mockConversation], refetch: jest.fn() }),
  useConversationMessages: () => ({ data: [], refetch: jest.fn() }),
  useSendMessage: () => ({ isPending: false }),
  useCreateConversation: () => ({}),
}));
jest.mock("../contexts/PushNotificationContext", () => ({
  usePushNotifications: () => ({ permission: "granted" }),
}));
jest.mock("../store/api/businessCardsApi", () => ({ useGetSharedCardsQuery: () => mockQuery }));
jest.mock("../store/api/chatApi", () => ({ useGetGroupsQuery: () => mockQuery }));
jest.mock("../store/api/usersApi", () => ({ useMatchContactsMutation: () => [jest.fn()] }));
jest.mock("../services/socketService", () => ({
  socketService: { connect: () => Promise.resolve(), on: jest.fn(), off: jest.fn(), markRead: jest.fn() },
}));

it("Android back closes an open chat and returns to the chat list", () => {
  const listeners = new Set<() => boolean | null | undefined>();
  jest.spyOn(BackHandler, "addEventListener").mockImplementation((_event, handler) => {
    listeners.add(handler);
    return { remove: () => listeners.delete(handler) };
  });
  const view = render(<Messaging />);
  expect(listeners.size).toBe(0);

  fireEvent.press(view.getByText("Asha Traders"));
  expect(view.getByPlaceholderText("Type a message...")).toBeTruthy();

  let handled: boolean | null | undefined;
  act(() => {
    handled = [...listeners][0]?.();
  });

  expect(handled).toBe(true);
  expect(view.queryByPlaceholderText("Type a message...")).toBeNull();
  expect(view.getByText("Asha Traders")).toBeTruthy();
});

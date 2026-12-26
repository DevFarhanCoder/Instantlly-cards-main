import { useAuth } from "./useAuth";
import { useGetConversationsQuery, useGetGroupsQuery } from "../store/api/chatApi";

/** Unread chat and group messages, for the header badge. */
export function useUnreadCounts() {
  const { user } = useAuth();
  const options = { skip: !user, pollingInterval: 15000, refetchOnMountOrArgChange: 20 };
  const { data: conversations = [] } = useGetConversationsQuery(undefined, options);
  const { data: groups = [] } = useGetGroupsQuery(undefined, options);
  const chats =
    conversations.filter((c) => !c.isGroup).reduce((sum, c) => sum + (c.unreadCount || 0), 0) +
    groups.reduce((sum, g) => sum + (g.unreadCount || 0), 0);
  return { chats };
}

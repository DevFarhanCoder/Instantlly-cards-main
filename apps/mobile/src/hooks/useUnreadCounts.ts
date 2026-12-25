import { useAuth } from "./useAuth";
import { useNotifications } from "./useNotifications";
import { useGetConversationsQuery, useGetGroupsQuery } from "../store/api/chatApi";

/** Badge numbers for the header. */
export function useUnreadCounts() {
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  const options = { skip: !user, pollingInterval: 15000, refetchOnMountOrArgChange: 20 };
  const { data: conversations = [] } = useGetConversationsQuery(undefined, options);
  const { data: groups = [] } = useGetGroupsQuery(undefined, options);
  const chats =
    conversations.filter((c) => !c.isGroup).reduce((sum, c) => sum + (c.unreadCount || 0), 0) +
    groups.reduce((sum, g) => sum + (g.unreadCount || 0), 0);
  return { chats, notifications: (unreadCount || 0) + chats };
}

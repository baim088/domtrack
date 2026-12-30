import { syncAndGetNotifications } from "@/features/notifications/queries";
import { NotificationsManager } from "@/features/notifications/components/notifications-manager";

export default async function NotificationsPage() {
  const summary = await syncAndGetNotifications();
  return <NotificationsManager summary={summary} />;
}

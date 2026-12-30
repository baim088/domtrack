import type { Metadata } from "next";
import { syncAndGetNotifications } from "@/features/notifications/queries";
import { NotificationsManager } from "@/features/notifications/components/notifications-manager";

export const metadata: Metadata = {
  title: "Notifikasi",
};

export default async function NotificationsPage() {
  const summary = await syncAndGetNotifications();
  return <NotificationsManager summary={summary} />;
}

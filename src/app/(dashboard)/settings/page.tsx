import { getUserSettingsData } from "@/features/settings/queries";
import { SettingsManager } from "@/features/settings/components/settings-manager";

export default async function SettingsPage() {
  const data = await getUserSettingsData();
  return <SettingsManager data={data} />;
}

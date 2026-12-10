import { requireUser } from "@/lib/session";
import Live from "./Live";
export default async function Dashboard() {
  await requireUser();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-navy">Dashboard</h1>
      <Live />
    </div>
  );
}

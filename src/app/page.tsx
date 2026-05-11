import { db } from "@/db";
import { sql } from "drizzle-orm";
import CareerOperatingSystem from "./components/CareerOperatingSystem";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await db.execute(sql`select 1 as career_os_ready`);

  return <CareerOperatingSystem />;
}

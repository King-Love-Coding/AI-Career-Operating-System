import { db } from "@/db";
import { habitLogs, portfolioArtifacts, quests, roadmapProgress } from "@/db/schema";
import { gamifyProgressEvent } from "@/lib/recommendation-engine";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    eventType?: string;
    intensity?: number;
    careerId?: string;
    roadmapNodeId?: string;
    xp?: number;
    badge?: string;
  };

  const eventType = body.eventType ?? "habit";
  const reward = gamifyProgressEvent(eventType, body.intensity ?? 1);
  let persisted = false;

  try {
    if (eventType === "project") {
      await db.insert(portfolioArtifacts).values({
        title: "New proof-of-work project",
        artifactType: "project",
        careerId: body.careerId ?? "ai-data-science",
        skillsDemonstrated: ["portfolio", "career-readiness"],
        score: Math.min(100, reward.xp / 5),
        status: "active",
      });
    } else if (eventType === "roadmap_node") {
      await db.insert(roadmapProgress).values({
        careerId: body.careerId ?? "technology-engineering",
        roadmapNodeId: body.roadmapNodeId ?? "demo-node",
        status: "active",
        progressPercent: 25,
        xpEarned: reward.xp,
      });
    } else if (eventType === "scholarship") {
      await db.insert(quests).values({
        title: "Apply to one scholarship",
        description: "Find eligibility, collect documents, and submit or shortlist one scholarship application.",
        category: "Opportunity",
        xpReward: reward.xp,
        status: "active",
      });
    } else {
      await db.insert(habitLogs).values({
        habitName: eventType === "exam_mock" ? "Mock test analysis" : "Daily career progress",
        completed: true,
        minutesFocused: Math.max(15, Math.round(reward.xp / 3)),
        energyScore: 82,
      });
    }
    persisted = true;
  } catch (error) {
    console.warn("Progress persistence skipped", error);
  }

  return Response.json({ ok: true, persisted, reward });
}

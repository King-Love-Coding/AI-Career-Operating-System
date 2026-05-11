import { db } from "@/db";
import { aiCareerRecommendations, careerAssessments } from "@/db/schema";
import { defaultAssessment, getCareerRecommendations, type AssessmentInput } from "@/lib/recommendation-engine";

export const dynamic = "force-dynamic";

const toStringArray = (value: unknown, fallback: string[]) => (Array.isArray(value) ? value.map(String).filter(Boolean) : fallback);
const toNumber = (value: unknown, fallback: number) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
};

function sanitizeAssessment(value: unknown): AssessmentInput {
  const raw = typeof value === "object" && value !== null ? (value as Partial<AssessmentInput>) : {};
  return {
    learnerStage: typeof raw.learnerStage === "string" ? raw.learnerStage : defaultAssessment.learnerStage,
    interests: toStringArray(raw.interests, defaultAssessment.interests),
    personality: typeof raw.personality === "string" ? raw.personality : defaultAssessment.personality,
    skills: toStringArray(raw.skills, defaultAssessment.skills),
    favoriteSubjects: toStringArray(raw.favoriteSubjects, defaultAssessment.favoriteSubjects),
    goals: toStringArray(raw.goals, defaultAssessment.goals),
    workStyle: typeof raw.workStyle === "string" ? raw.workStyle : defaultAssessment.workStyle,
    salaryExpectation: toNumber(raw.salaryExpectation, defaultAssessment.salaryExpectation),
    riskTolerance: toNumber(raw.riskTolerance, defaultAssessment.riskTolerance),
    creativity: toNumber(raw.creativity, defaultAssessment.creativity),
    leadership: toNumber(raw.leadership, defaultAssessment.leadership),
    codingInterest: toNumber(raw.codingInterest, defaultAssessment.codingInterest),
    studyTolerance: toNumber(raw.studyTolerance, defaultAssessment.studyTolerance),
    wantsRemote: typeof raw.wantsRemote === "boolean" ? raw.wantsRemote : defaultAssessment.wantsRemote,
    noMath: typeof raw.noMath === "boolean" ? raw.noMath : defaultAssessment.noMath,
    noCoding: typeof raw.noCoding === "boolean" ? raw.noCoding : defaultAssessment.noCoding,
  };
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { assessment?: unknown };
  const assessment = sanitizeAssessment(body.assessment);
  const result = getCareerRecommendations(assessment, 6);
  let persisted = false;

  try {
    const inserted = await db
      .insert(careerAssessments)
      .values({
        input: assessment as unknown as Record<string, unknown>,
        strengths: result.strengths,
        recommendedStream: result.recommendedStream,
        confidenceScore: result.confidence,
      })
      .returning({ id: careerAssessments.id });

    const assessmentId = inserted[0]?.id;
    if (assessmentId) {
      await db.insert(aiCareerRecommendations).values(
        result.bestMatches.map((match) => ({
          assessmentId,
          careerId: match.careerId,
          careerTitle: match.title,
          matchPercent: match.match,
          aiRiskScore: match.aiRiskScore,
          remoteScore: match.remoteScore,
          futureDemand: match.futureDemand,
          reasoning: match.reasons,
          nextActions: match.nextActions,
        })),
      );
      persisted = true;
    }
  } catch (error) {
    console.warn("Recommendation persistence skipped", error);
  }

  return Response.json({ ok: true, persisted, result });
}

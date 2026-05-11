import { careerStreams, getCareerById, type CareerStream } from "./career-data";

export type AssessmentInput = {
  learnerStage: string;
  interests: string[];
  personality: string;
  skills: string[];
  favoriteSubjects: string[];
  goals: string[];
  workStyle: string;
  salaryExpectation: number;
  riskTolerance: number;
  creativity: number;
  leadership: number;
  codingInterest: number;
  studyTolerance: number;
  wantsRemote: boolean;
  noMath: boolean;
  noCoding: boolean;
};

export type CareerRecommendation = {
  careerId: string;
  title: string;
  shortTitle: string;
  match: number;
  stream: string;
  reasons: string[];
  nextActions: string[];
  aiProof: boolean;
  remoteFriendly: boolean;
  highIncome: boolean;
  futureDemand: number;
  aiRiskScore: number;
  remoteScore: number;
  color: string;
  emoji: string;
};

export type RecommendationResult = {
  bestMatches: CareerRecommendation[];
  recommendedStream: string;
  strengths: string[];
  alternativeOptions: string[];
  aiProofCareers: string[];
  remoteFriendlyCareers: string[];
  highIncomePaths: string[];
  learnerVector: {
    creativity: number;
    analytical: number;
    leadership: number;
    technical: number;
    studyEndurance: number;
    riskAppetite: number;
  };
  sevenDayPlan: string[];
  confidence: number;
};

const normalize = (value: string) => value.trim().toLowerCase();
const clamp = (value: number, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(value)));
const overlapCount = (needles: string[], haystack: string[]) => {
  const cleanHaystack = haystack.map(normalize);
  return needles.map(normalize).filter((needle) => cleanHaystack.some((item) => item.includes(needle) || needle.includes(item))).length;
};

export const defaultAssessment: AssessmentInput = {
  learnerStage: "Class 10-12",
  interests: ["AI", "Design", "Business", "Psychology"],
  personality: "Creative analytical communicator",
  skills: ["Communication", "Basic coding", "Writing", "Research"],
  favoriteSubjects: ["Computer Science", "Mathematics", "English"],
  goals: ["High income", "Global opportunities", "Remote work", "Future-proof career"],
  workStyle: "Hybrid builder: independent deep work + team collaboration",
  salaryExpectation: 32,
  riskTolerance: 70,
  creativity: 86,
  leadership: 78,
  codingInterest: 82,
  studyTolerance: 74,
  wantsRemote: true,
  noMath: false,
  noCoding: false,
};

const getReasonSignals = (career: CareerStream, input: AssessmentInput) => {
  const signals: string[] = [];
  const combined = [career.title, career.category, career.overview, ...career.tags, ...career.subjects, ...career.personalityFit];

  if (overlapCount(input.interests, combined) > 0) signals.push("Strong interest overlap with this career cluster");
  if (overlapCount(input.favoriteSubjects, [...career.subjects, ...career.tags]) > 0) signals.push("Your favorite subjects map well to the required foundations");
  if (career.remoteScore >= 75 && input.wantsRemote) signals.push("Remote/global work compatibility is high");
  if (career.futureDemand >= 88) signals.push("Future demand is projected to be strong through 2030+");
  if (career.aiRiskScore <= 24) signals.push("Low AI replacement risk because it rewards judgment, creativity, or human trust");
  if (career.tags.includes("high-income") || (career.salary.at(-1)?.india ?? 0) >= 60) signals.push("High-income upside is available with portfolio and specialization");
  if (career.tags.includes("no-coding") && input.noCoding) signals.push("Can be pursued without making coding the core skill");
  if (career.tags.includes("no-math") && input.noMath) signals.push("Does not require heavy mathematics compared with technical routes");

  return signals.slice(0, 4);
};

const getNextActions = (career: CareerStream, input: AssessmentInput) => {
  const actions = [
    `Create a one-page ${career.shortTitle} roadmap in your notes system`,
    career.projects[0] ? `Build project: ${career.projects[0]}` : "Build one visible portfolio project",
    career.freeResources[0] ? `Start resource: ${career.freeResources[0]}` : "Start one free beginner resource",
  ];

  if (input.learnerStage.toLowerCase().includes("class")) {
    actions.push(`Validate subjects: ${career.subjects.slice(0, 3).join(" + ")}`);
  } else {
    actions.push("Book one mentor or alumni conversation this week");
  }

  return actions.slice(0, 4);
};

const scoreCareer = (career: CareerStream, input: AssessmentInput) => {
  const searchable = [
    career.title,
    career.shortTitle,
    career.category,
    career.overview,
    career.dailyWorkLife,
    career.growth,
    ...career.tags,
    ...career.subjects,
    ...career.personalityFit,
    ...career.skills.map((skill) => skill.name),
  ];

  let score = 42;
  score += overlapCount(input.interests, searchable) * 8;
  score += overlapCount(input.favoriteSubjects, searchable) * 6;
  score += overlapCount(input.skills, searchable) * 5;
  score += overlapCount(input.goals, searchable) * 4;

  const tags = career.tags.map(normalize);
  const title = normalize(career.title);

  if (input.codingInterest >= 70 && (tags.includes("coding") || tags.includes("technology") || tags.includes("ai"))) score += 12;
  if (input.codingInterest <= 35 && (tags.includes("coding") || title.includes("technology"))) score -= 12;
  if (input.noCoding && tags.includes("coding")) score -= 18;
  if (input.noCoding && tags.includes("no-coding")) score += 10;
  if (input.noMath && tags.includes("math")) score -= 16;
  if (input.noMath && tags.includes("no-math")) score += 10;
  if (input.creativity >= 72 && (tags.includes("creative") || tags.includes("design") || tags.includes("creator"))) score += 12;
  if (input.leadership >= 72 && (tags.includes("leadership") || tags.includes("business") || tags.includes("government") || tags.includes("defence"))) score += 10;
  if (input.studyTolerance >= 78 && (tags.includes("medical") || tags.includes("research") || tags.includes("upsc") || tags.includes("law"))) score += 10;
  if (input.studyTolerance <= 45 && (tags.includes("medical") || tags.includes("upsc") || tags.includes("high-study"))) score -= 14;
  if (input.riskTolerance >= 70 && (tags.includes("startup") || tags.includes("future") || tags.includes("entrepreneurship"))) score += 10;
  if (input.riskTolerance <= 35 && (tags.includes("stability") || tags.includes("government") || tags.includes("teaching"))) score += 8;
  if (input.wantsRemote) score += career.remoteScore / 10;

  const maxIndiaSalary = career.salary.at(-1)?.india ?? 0;
  if (input.salaryExpectation >= 30 && maxIndiaSalary >= 45) score += 8;
  if (input.salaryExpectation >= 60 && maxIndiaSalary >= 85) score += 8;

  score += career.futureDemand / 12;
  score += (100 - career.aiRiskScore) / 18;

  return clamp(score, 38, 99);
};

export function getCareerRecommendations(input: AssessmentInput = defaultAssessment, limit = 6): RecommendationResult {
  const scored = careerStreams
    .map((career) => {
      const match = scoreCareer(career, input);
      const recommendation: CareerRecommendation = {
        careerId: career.id,
        title: career.title,
        shortTitle: career.shortTitle,
        match,
        stream: career.subjects.slice(0, 3).join(" + "),
        reasons: getReasonSignals(career, input),
        nextActions: getNextActions(career, input),
        aiProof: career.aiRiskScore <= 24,
        remoteFriendly: career.remoteScore >= 74,
        highIncome: (career.salary.at(-1)?.india ?? 0) >= 55,
        futureDemand: career.futureDemand,
        aiRiskScore: career.aiRiskScore,
        remoteScore: career.remoteScore,
        color: career.color,
        emoji: career.emoji,
      };
      return recommendation;
    })
    .sort((a, b) => b.match - a.match);

  const bestMatches = scored.slice(0, limit);
  const topCareer = getCareerById(bestMatches[0]?.careerId ?? careerStreams[0].id);
  const strengths = inferStrengths(input);

  return {
    bestMatches,
    recommendedStream: topCareer.subjects.slice(0, 4).join(" + "),
    strengths,
    alternativeOptions: scored.slice(limit, limit + 4).map((career) => career.title),
    aiProofCareers: scored.filter((career) => career.aiProof).slice(0, 5).map((career) => career.title),
    remoteFriendlyCareers: scored.filter((career) => career.remoteFriendly).slice(0, 5).map((career) => career.title),
    highIncomePaths: scored.filter((career) => career.highIncome).slice(0, 5).map((career) => career.title),
    learnerVector: {
      creativity: input.creativity,
      analytical: clamp((input.codingInterest + input.studyTolerance + (input.favoriteSubjects.some((s) => normalize(s).includes("math")) ? 88 : 62)) / 3),
      leadership: input.leadership,
      technical: input.codingInterest,
      studyEndurance: input.studyTolerance,
      riskAppetite: input.riskTolerance,
    },
    sevenDayPlan: buildSevenDayPlan(topCareer, input),
    confidence: clamp(bestMatches[0]?.match ?? 70),
  };
}

function inferStrengths(input: AssessmentInput) {
  const strengths: string[] = [];
  if (input.creativity >= 70) strengths.push("Creativity and original thinking");
  if (input.codingInterest >= 65) strengths.push("Technical curiosity");
  if (input.leadership >= 70) strengths.push("Leadership and initiative");
  if (input.studyTolerance >= 70) strengths.push("Long-term study endurance");
  if (input.riskTolerance >= 65) strengths.push("Entrepreneurial risk appetite");
  if (input.favoriteSubjects.some((s) => normalize(s).includes("english") || normalize(s).includes("psychology"))) strengths.push("Communication and human insight");
  if (strengths.length === 0) strengths.push("Exploration mindset", "Consistency", "Self-awareness");
  return strengths.slice(0, 6);
}

function buildSevenDayPlan(career: CareerStream, input: AssessmentInput) {
  const plan = [
    `Day 1: Watch/read one beginner resource for ${career.shortTitle}: ${career.freeResources[0] ?? "a top free course"}.`,
    `Day 2: Map required subjects and exams: ${career.subjects.slice(0, 3).join(", ")}.`,
    `Day 3: Build a tiny proof-of-work project: ${career.projects[0] ?? "one portfolio artifact"}.`,
    "Day 4: Compare this path with one alternative using salary, AI-risk, study cost, and lifestyle.",
    "Day 5: Talk to one senior, teacher, mentor, alumni, or working professional.",
    `Day 6: Add one milestone to your roadmap and claim 150 XP.`,
    `Day 7: Decide whether to continue, pivot, or explore ${input.goals[0] ?? "a new goal"} more deeply.`,
  ];
  return plan;
}

export function buildCoachPrompt(message: string, result: RecommendationResult) {
  return [
    "You are NexGen OS, an expert Indian + global AI career coach for Class 8-12 students, college students, career switchers, parents, teachers, and counselors.",
    "Be motivating, practical, honest, concise, and action-oriented. Never shame a student for marks, college brand, money, stream, or background.",
    `Current best matches: ${result.bestMatches.map((item) => `${item.title} ${item.match}%`).join(", ")}.`,
    `Strengths: ${result.strengths.join(", ")}. Recommended stream: ${result.recommendedStream}.`,
    `User question: ${message}`,
  ].join("\n");
}

export function generateFallbackCoachReply(message: string, input: AssessmentInput = defaultAssessment) {
  const result = getCareerRecommendations(input, 3);
  const lower = normalize(message);
  const top = result.bestMatches[0];

  if (lower.includes("iit")) {
    return `No — IIT is not mandatory to become successful or rich. It gives network and signal, but skills, portfolio, internships, communication, and consistency can beat college brand. For you, I would prioritize ${top.title} (${top.match}% match), build 2 proof-of-work projects, and apply to internships or freelance work early.`;
  }

  if (lower.includes("rich") || lower.includes("high income") || lower.includes("salary")) {
    return `High income usually comes from rare skills + visible proof + market demand. Your strongest high-upside options are ${result.highIncomePaths.slice(0, 3).join(", ")}. Start with one portfolio project, one mentor conversation, and one weekly skill sprint.`;
  }

  if (lower.includes("introvert")) {
    return "Introverts can do extremely well in careers with deep work plus structured communication: AI/Data Science, UX research, writing, finance analytics, cybersecurity, research, psychology, and design. The goal is not to become extroverted; it is to build clear writing, portfolio proof, and calm presentation skills.";
  }

  if (lower.includes("stream") || lower.includes("choose")) {
    return `Based on your current profile, the recommended stream is ${result.recommendedStream}. If you want flexibility, choose subjects that keep doors open and pair them with a portfolio: coding/design/research/business depending on your energy.`;
  }

  if (lower.includes("ai replace") || lower.includes("future proof") || lower.includes("2035")) {
    return `AI will replace repetitive tasks, not adaptable humans. Your most AI-resilient matches are ${result.aiProofCareers.slice(0, 4).join(", ")}. Build human judgment, domain expertise, creativity, ethics, and AI tool fluency.`;
  }

  if (lower.includes("doctor") || lower.includes("neet")) {
    return "Doctors will not be fully replaced by AI because trust, diagnosis responsibility, procedures, empathy, and complex decisions matter. But AI will change medicine. If NEET is not your route, consider health-tech, psychology, public health, physiotherapy, pharmacy, nursing, or medical data careers.";
  }

  if (lower.includes("ai engineer") || lower.includes("machine learning")) {
    return "To become an AI engineer: learn Python → math foundations → statistics → ML projects → deep learning → MLOps → internships. Do not only watch courses. Build projects like a marks predictor, AI tutor, document summarizer, or recommendation system and explain them clearly on GitHub.";
  }

  return `Here is my honest coach view: your current best match is ${top.title} at ${top.match}%. Why: ${top.reasons.join("; ")}. This week, do these: ${top.nextActions.join(" → ")}. If you want, ask me to compare two careers or build a 30-day plan.`;
}

export function gamifyProgressEvent(eventType: string, intensity = 1) {
  const baseXp: Record<string, number> = {
    assessment: 250,
    roadmap_node: 160,
    project: 420,
    habit: 40,
    scholarship: 180,
    mentor: 220,
    exam_mock: 140,
  };
  const xp = Math.max(25, Math.round((baseXp[eventType] ?? 80) * intensity));
  const level = Math.floor(Math.sqrt(xp * 4));
  const badge = xp >= 400 ? "Portfolio Power-Up" : xp >= 200 ? "Career Clarity Boost" : "Momentum Spark";
  return { xp, levelBoost: level, badge, message: `+${xp} XP · ${badge} unlocked` };
}

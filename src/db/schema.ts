import { sql } from "drizzle-orm";
import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export const learnerRoleEnum = pgEnum("learner_role", [
  "student",
  "college_student",
  "career_switcher",
  "parent",
  "teacher",
  "counselor",
]);

export const artifactStatusEnum = pgEnum("artifact_status", ["planned", "active", "completed", "archived"]);
export const messageRoleEnum = pgEnum("coach_message_role", ["user", "assistant", "system"]);

export const studentProfiles = pgTable("student_profiles", {
  id: serial("id").primaryKey(),
  publicId: varchar("public_id", { length: 64 }).notNull().unique(),
  displayName: varchar("display_name", { length: 120 }).notNull().default("Demo Learner"),
  role: learnerRoleEnum("role").notNull().default("student"),
  gradeBand: varchar("grade_band", { length: 40 }).notNull().default("Class 10-12"),
  city: varchar("city", { length: 120 }),
  country: varchar("country", { length: 120 }).default("India"),
  interests: jsonb("interests").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  favoriteSubjects: jsonb("favorite_subjects").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  skills: jsonb("skills").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  targetCareers: jsonb("target_careers").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  xp: integer("xp").notNull().default(1280),
  level: integer("level").notNull().default(7),
  streakDays: integer("streak_days").notNull().default(14),
  resumeScore: integer("resume_score").notNull().default(72),
  portfolioScore: integer("portfolio_score").notNull().default(58),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const careerAssessments = pgTable("career_assessments", {
  id: serial("id").primaryKey(),
  profileId: integer("profile_id").references(() => studentProfiles.id, { onDelete: "cascade" }),
  input: jsonb("input").$type<Record<string, unknown>>().notNull(),
  strengths: jsonb("strengths").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  recommendedStream: varchar("recommended_stream", { length: 160 }),
  confidenceScore: integer("confidence_score").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const aiCareerRecommendations = pgTable("ai_career_recommendations", {
  id: serial("id").primaryKey(),
  assessmentId: integer("assessment_id").references(() => careerAssessments.id, { onDelete: "cascade" }),
  profileId: integer("profile_id").references(() => studentProfiles.id, { onDelete: "cascade" }),
  careerId: varchar("career_id", { length: 80 }).notNull(),
  careerTitle: varchar("career_title", { length: 180 }).notNull(),
  matchPercent: integer("match_percent").notNull(),
  aiRiskScore: integer("ai_risk_score").notNull(),
  remoteScore: integer("remote_score").notNull(),
  futureDemand: integer("future_demand").notNull(),
  reasoning: jsonb("reasoning").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  nextActions: jsonb("next_actions").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const roadmapProgress = pgTable("roadmap_progress", {
  id: serial("id").primaryKey(),
  profileId: integer("profile_id").references(() => studentProfiles.id, { onDelete: "cascade" }),
  careerId: varchar("career_id", { length: 80 }).notNull(),
  roadmapNodeId: varchar("roadmap_node_id", { length: 100 }).notNull(),
  status: artifactStatusEnum("status").notNull().default("active"),
  progressPercent: integer("progress_percent").notNull().default(0),
  xpEarned: integer("xp_earned").notNull().default(0),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const quests = pgTable("career_quests", {
  id: serial("id").primaryKey(),
  profileId: integer("profile_id").references(() => studentProfiles.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 180 }).notNull(),
  description: text("description").notNull(),
  category: varchar("category", { length: 80 }).notNull(),
  xpReward: integer("xp_reward").notNull().default(100),
  dueDate: timestamp("due_date", { withTimezone: true }),
  status: artifactStatusEnum("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const habitLogs = pgTable("habit_logs", {
  id: serial("id").primaryKey(),
  profileId: integer("profile_id").references(() => studentProfiles.id, { onDelete: "cascade" }),
  habitName: varchar("habit_name", { length: 160 }).notNull(),
  logDate: timestamp("log_date", { withTimezone: true }).notNull().defaultNow(),
  completed: boolean("completed").notNull().default(false),
  minutesFocused: integer("minutes_focused").notNull().default(0),
  energyScore: integer("energy_score").notNull().default(70),
});

export const portfolioArtifacts = pgTable("portfolio_artifacts", {
  id: serial("id").primaryKey(),
  profileId: integer("profile_id").references(() => studentProfiles.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 180 }).notNull(),
  artifactType: varchar("artifact_type", { length: 80 }).notNull(),
  careerId: varchar("career_id", { length: 80 }),
  url: text("url"),
  skillsDemonstrated: jsonb("skills_demonstrated").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  score: integer("score").notNull().default(0),
  status: artifactStatusEnum("status").notNull().default("planned"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const coachConversations = pgTable("coach_conversations", {
  id: serial("id").primaryKey(),
  profileId: integer("profile_id").references(() => studentProfiles.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 180 }).notNull().default("AI Career Coach Session"),
  summary: text("summary"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const coachMessages = pgTable("coach_messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").references(() => coachConversations.id, { onDelete: "cascade" }),
  role: messageRoleEnum("role").notNull(),
  content: text("content").notNull(),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const scholarships = pgTable("scholarships", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 220 }).notNull(),
  provider: varchar("provider", { length: 180 }).notNull(),
  eligibility: text("eligibility").notNull(),
  amount: varchar("amount", { length: 100 }).notNull(),
  region: varchar("region", { length: 120 }).notNull().default("India"),
  targetStreams: jsonb("target_streams").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  deadline: timestamp("deadline", { withTimezone: true }),
  url: text("url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const studyNotes = pgTable("study_notes", {
  id: serial("id").primaryKey(),
  profileId: integer("profile_id").references(() => studentProfiles.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 180 }).notNull(),
  body: text("body").notNull(),
  tags: jsonb("tags").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  linkedCareerId: varchar("linked_career_id", { length: 80 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const mentorSessions = pgTable("mentor_sessions", {
  id: serial("id").primaryKey(),
  profileId: integer("profile_id").references(() => studentProfiles.id, { onDelete: "cascade" }),
  mentorName: varchar("mentor_name", { length: 160 }).notNull(),
  mentorRole: varchar("mentor_role", { length: 160 }).notNull(),
  careerId: varchar("career_id", { length: 80 }),
  scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
  price: numeric("price", { precision: 10, scale: 2 }).notNull().default("0"),
  status: artifactStatusEnum("status").notNull().default("planned"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type StudentProfile = typeof studentProfiles.$inferSelect;
export type CareerAssessment = typeof careerAssessments.$inferSelect;
export type AiCareerRecommendation = typeof aiCareerRecommendations.$inferSelect;

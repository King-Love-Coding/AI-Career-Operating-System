"use client";

import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import * as d3 from "d3";
import * as THREE from "three";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  achievementBadges,
  aiWorkflow,
  apiArchitecture,
  careerStreams,
  comparisonCareers,
  dashboardMetrics,
  examPlanner,
  folderStructure,
  futureSignals,
  getCareerById,
  globalOpportunityMap,
  highIncomePlaybooks,
  learningEcosystem,
  productArchitecture,
  scalingRoadmap,
  scholarshipPrograms,
  xpMissions,
  type CareerStream,
} from "@/lib/career-data";
import {
  defaultAssessment,
  gamifyProgressEvent,
  generateFallbackCoachReply,
  getCareerRecommendations,
  type AssessmentInput,
  type RecommendationResult,
} from "@/lib/recommendation-engine";

const tabs = [
  { id: "command", label: "Command", icon: "⌘" },
  { id: "discover", label: "AI Match", icon: "🧠" },
  { id: "roadmaps", label: "Roadmaps", icon: "🗺️" },
  { id: "compare", label: "Compare", icon: "⚖️" },
  { id: "learn", label: "Learn", icon: "📚" },
  { id: "global", label: "Global", icon: "🌍" },
  { id: "future", label: "Future", icon: "🔮" },
  { id: "productivity", label: "Growth", icon: "🎮" },
  { id: "architecture", label: "Architecture", icon: "🏗️" },
] as const;

type TabId = (typeof tabs)[number]["id"];
type ChatMessage = { role: "user" | "assistant"; content: string; provider?: string };
type ListKey = "interests" | "skills" | "favoriteSubjects" | "goals";

const interestOptions = ["AI", "Design", "Business", "Medicine", "Finance", "Law", "Psychology", "Space", "Sports", "Writing", "Climate", "Government"];
const subjectOptions = ["Mathematics", "Computer Science", "Biology", "Physics", "Chemistry", "English", "Economics", "Accountancy", "History", "Psychology", "Political Science"];
const skillOptions = ["Communication", "Basic coding", "Writing", "Research", "Leadership", "Drawing", "Data analysis", "Public speaking", "Problem solving", "Empathy"];
const goalOptions = ["High income", "Global opportunities", "Remote work", "Future-proof career", "Stable job", "Startup", "Help people", "Creative freedom"];

const neonPanel = "border border-white/10 bg-white/[0.06] shadow-[0_24px_90px_rgba(0,0,0,0.45)] backdrop-blur-2xl";
const softPanel = "border border-white/10 bg-slate-950/55 backdrop-blur-xl";

export default function CareerOperatingSystem() {
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("command");
  
  // Start with clean initial assessment parameters (empty lists)
  const [assessment, setAssessment] = useState<AssessmentInput>({
    learnerStage: "Class 10-12",
    interests: [],
    personality: "Inquisitive builder",
    skills: [],
    favoriteSubjects: [],
    goals: [],
    workStyle: "Balanced independent + team focus",
    salaryExpectation: 25,
    riskTolerance: 50,
    creativity: 50,
    leadership: 50,
    codingInterest: 50,
    studyTolerance: 50,
    wantsRemote: false,
    noMath: false,
    noCoding: false,
  });

  const [recommendations, setRecommendations] = useState<RecommendationResult>(() => getCareerRecommendations(assessment));
  const [selectedCareerId, setSelectedCareerId] = useState("technology-engineering");
  const [isScoring, setIsScoring] = useState(false);
  const [xp, setXp] = useState(120);
  const [toast, setToast] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState("Which stream should I choose if I like AI, design, and business?");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Hi, I’m NexGen Coach. Select your preferences and click Generate to activate my core systems. Once active, ask me about streams, rich careers without IIT, AI-proof jobs, exams, or a 30-day study plan.",
      provider: "system",
    },
  ]);

  const selectedCareer = useMemo(() => getCareerById(selectedCareerId), [selectedCareerId]);

  const fillDemoPreferences = () => {
    setAssessment({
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
    });
    setToast("Autofilled with classic learner profile!");
    window.setTimeout(() => setToast(null), 2500);
  };

  useEffect(() => {
    const topId = recommendations.bestMatches[0]?.careerId;
    if (topId) setSelectedCareerId(topId);
  }, [recommendations]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".gsap-card",
        { y: 24, opacity: 0, scale: 0.98 },
        { y: 0, opacity: 1, scale: 1, duration: 0.7, stagger: 0.055, ease: "power3.out" },
      );
    });
    return () => ctx.revert();
  }, [activeTab, recommendations]);

  const updateAssessment = <K extends keyof AssessmentInput>(key: K, value: AssessmentInput[K]) => {
    setAssessment((current) => ({ ...current, [key]: value }));
  };

  const toggleList = (key: ListKey, value: string) => {
    setAssessment((current) => {
      const existing = current[key];
      return {
        ...current,
        [key]: existing.includes(value) ? existing.filter((item) => item !== value) : [...existing, value],
      };
    });
  };

  const runRecommendation = async () => {
    setIsScoring(true);
    const localResult = getCareerRecommendations(assessment, 6);
    setRecommendations(localResult);

    try {
      const response = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assessment }),
      });
      if (response.ok) {
        const data = (await response.json()) as { result?: RecommendationResult };
        if (data.result) setRecommendations(data.result);
      }
    } catch {
      // Offline fallback
    } finally {
      setIsScoring(false);
      setHasSubmitted(true);
      setActiveTab("command");
      setToast("⚡ AI Neural Core active: Matching careers loaded!");
      window.setTimeout(() => setToast(null), 3000);
    }
  };

  const submitChat = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = chatInput.trim();
    if (!message) return;

    setChatMessages((current) => [...current, { role: "user", content: message }]);
    setChatInput("");

    try {
      const response = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, assessment, recommendations }),
      });
      const data = (await response.json()) as { reply?: string; provider?: string };
      setChatMessages((current) => [
        ...current,
        { role: "assistant", content: data.reply ?? generateFallbackCoachReply(message, assessment), provider: data.provider ?? "fallback" },
      ]);
    } catch {
      setChatMessages((current) => [...current, { role: "assistant", content: generateFallbackCoachReply(message, assessment), provider: "fallback" }]);
    }
  };

  const claimMission = async (eventType: string, intensity: number) => {
    const reward = gamifyProgressEvent(eventType, intensity);
    setXp((current) => current + reward.xp);
    setToast(reward.message);
    window.setTimeout(() => setToast(null), 2800);

    try {
      await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventType, intensity, xp: reward.xp, badge: reward.badge, careerId: selectedCareer.id }),
      });
    } catch {
      // Progress still updates optimistically in the demo UI.
    }
  };

  const renderActiveTab = () => {
    // If the student hasn't selected their preferences and generated results yet,
    // show a locked preview with an interactive onboarding call to action on other tabs.
    if (!hasSubmitted) {
      if (activeTab === "discover") {
        return (
          <DiscoverPanel
            assessment={assessment}
            recommendations={recommendations}
            isScoring={isScoring}
            onToggle={toggleList}
            onUpdate={updateAssessment}
            onRun={runRecommendation}
            chatInput={chatInput}
            setChatInput={setChatInput}
            chatMessages={chatMessages}
            onSubmitChat={submitChat}
            hasSubmitted={hasSubmitted}
            onFillDemo={fillDemoPreferences}
          />
        );
      }

      if (activeTab === "architecture") {
        return <ArchitectureDeck />;
      }

      // Show onboarding prompt for all other tabs
      return (
        <div className={`gsap-card rounded-[2.5rem] p-10 text-center ${neonPanel}`}>
          <div className="mx-auto grid h-24 w-24 place-items-center rounded-3xl bg-cyan-300/10 text-5xl text-cyan-300 shadow-[0_0_50px_rgba(34,211,238,0.25)]">
            🔒
          </div>
          <h2 className="mt-6 text-3xl font-black text-white">Unlock Your Career Intelligence Dashboard</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-300">
            Select your favorite subjects, interests, and goals to build your custom career vector. Our AI recommendation system will instantly activate all roadmaps, salary trees, and custom learning paths.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <button onClick={() => setActiveTab("discover")} className="rounded-2xl bg-gradient-to-r from-cyan-300 to-blue-500 px-6 py-4 text-xs font-black uppercase tracking-[0.2em] text-white shadow-[0_15px_45px_rgba(59,130,246,0.35)] transition hover:scale-[1.02]">
              Set my Preferences (Step 1)
            </button>
            <button onClick={fillDemoPreferences} className="rounded-2xl border border-white/10 bg-white/5 px-6 py-4 text-xs font-black uppercase tracking-[0.2em] text-slate-100 transition hover:bg-white/10">
              ⚡ Autofill Demo Profile
            </button>
          </div>
        </div>
      );
    }

    // Default fully-unlocked state
    switch (activeTab) {
      case "command":
        return <CommandCenter recommendations={recommendations} assessment={assessment} selectedCareer={selectedCareer} xp={xp} onStart={runRecommendation} onOpenTab={setActiveTab} />;
      case "discover":
        return (
          <DiscoverPanel
            assessment={assessment}
            recommendations={recommendations}
            isScoring={isScoring}
            onToggle={toggleList}
            onUpdate={updateAssessment}
            onRun={runRecommendation}
            chatInput={chatInput}
            setChatInput={setChatInput}
            chatMessages={chatMessages}
            onSubmitChat={submitChat}
            hasSubmitted={hasSubmitted}
            onFillDemo={fillDemoPreferences}
          />
        );
      case "roadmaps":
        return <RoadmapLab selectedCareer={selectedCareer} selectedCareerId={selectedCareerId} onSelectCareer={setSelectedCareerId} />;
      case "compare":
        return <CompareDashboard recommendations={recommendations} selectedCareer={selectedCareer} />;
      case "learn":
        return <LearningHub selectedCareer={selectedCareer} />;
      case "global":
        return <GlobalModule />;
      case "future":
        return <FutureWorkEngine />;
      case "productivity":
        return <ProductivitySystem xp={xp} onClaim={claimMission} />;
      case "architecture":
        return <ArchitectureDeck />;
      default:
        return null;
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#020617] text-slate-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(124,58,237,0.32),transparent_32%),radial-gradient(circle_at_80%_0%,rgba(34,211,238,0.22),transparent_30%),linear-gradient(180deg,#020617_0%,#050816_44%,#020617_100%)]" />
      <div className="pointer-events-none fixed inset-0 opacity-[0.16] [background-image:linear-gradient(rgba(255,255,255,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.08)_1px,transparent_1px)] [background-size:72px_72px]" />
      <FloatingNav activeTab={activeTab} onChange={setActiveTab} />

      <section className="relative mx-auto grid min-h-[82vh] w-full max-w-7xl items-center gap-10 px-4 pb-12 pt-28 sm:px-6 grid-cols-1 lg:grid-cols-2 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.75 }}>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-cyan-100 shadow-[0_0_35px_rgba(34,211,238,0.2)]">
            <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_18px_#5eead4]" /> AI-powered career operating system
          </div>
          <h1 className="max-w-5xl text-balance text-5xl font-black leading-[0.94] tracking-[-0.055em] text-white sm:text-7xl lg:text-8xl">
            Discover. Plan. Learn. Win your future career.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300 sm:text-xl">
            A futuristic student ecosystem combining AI recommendations, interactive roadmaps, skill quests, global opportunities, portfolio systems, exam planning, and a career coach that feels like Duolingo + LinkedIn + Notion + Coursera.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {!hasSubmitted ? (
              <button
                onClick={() => setActiveTab("discover")}
                className="rounded-2xl bg-gradient-to-r from-cyan-300 via-blue-500 to-fuchsia-500 px-6 py-4 text-sm font-black uppercase tracking-[0.18em] text-white shadow-[0_20px_70px_rgba(59,130,246,0.42)] transition hover:scale-[1.02]"
              >
                Choose Preferences First
              </button>
            ) : (
              <button
                onClick={runRecommendation}
                className="rounded-2xl bg-gradient-to-r from-cyan-300 via-blue-500 to-fuchsia-500 px-6 py-4 text-sm font-black uppercase tracking-[0.18em] text-white shadow-[0_20px_70px_rgba(59,130,246,0.42)] transition hover:scale-[1.02]"
              >
                Recalculate AI Roadmap
              </button>
            )}
            <button
              onClick={() => setActiveTab("architecture")}
              className="rounded-2xl border border-white/15 bg-white/10 px-6 py-4 text-sm font-bold uppercase tracking-[0.18em] text-slate-100 backdrop-blur-xl transition hover:border-cyan-300/50 hover:bg-white/15"
            >
              View product architecture
            </button>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-4">
            {dashboardMetrics.map((metric) => (
              <MetricCard key={metric.label} {...metric} />
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className={`relative overflow-hidden rounded-[2.5rem] p-5 ${neonPanel}`}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_10%,rgba(34,211,238,0.22),transparent_35%),radial-gradient(circle_at_70%_80%,rgba(168,85,247,0.25),transparent_40%)]" />
          <div className="relative grid gap-4">
            <HolographicOrb />
            
            {!hasSubmitted ? (
              <div className="rounded-3xl border border-dashed border-cyan-300/20 bg-slate-950/70 p-6 text-center">
                <div className="text-xl font-bold text-cyan-200">Awaiting Profile Selection</div>
                <p className="mt-2 text-xs leading-5 text-slate-400">
                  Select your subjects & interests in the tab below, then click generate to unlock matches.
                </p>
                <div className="mt-4">
                  <button
                    onClick={fillDemoPreferences}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-[11px] font-black uppercase tracking-wider text-slate-200 transition hover:bg-white/10"
                  >
                    ⚡ Demo Profile Autofill
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3">
                {recommendations.bestMatches.slice(0, 3).map((career, index) => (
                  <div key={career.careerId} className="rounded-3xl border border-white/10 bg-black/25 p-4">
                    <div className="text-2xl">{career.emoji}</div>
                    <div className="mt-2 text-xs uppercase tracking-[0.2em] text-slate-400">Match #{index + 1}</div>
                    <div className="mt-1 text-sm font-bold text-white">{career.shortTitle}</div>
                    <div className="mt-3 h-2 rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-fuchsia-400" style={{ width: `${career.match}%` }} />
                    </div>
                    <div className="mt-2 text-2xl font-black text-cyan-100">{career.match}%</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </section>

      <section className="relative mx-auto w-full max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -18 }} transition={{ duration: 0.32 }}>
            {renderActiveTab()}
          </motion.div>
        </AnimatePresence>
      </section>

      <AnimatePresence>
        {toast ? (
          <motion.div initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.96 }} className="fixed bottom-5 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl border border-emerald-300/30 bg-emerald-950/90 px-5 py-4 text-center text-sm font-bold text-emerald-100 shadow-[0_20px_80px_rgba(16,185,129,0.35)] backdrop-blur-xl">
            🏆 {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}

function FloatingNav({ activeTab, onChange }: { activeTab: TabId; onChange: (tab: TabId) => void }) {
  return (
    <nav className="fixed left-1/2 top-3 z-40 w-[calc(100%-1rem)] max-w-6xl -translate-x-1/2 rounded-3xl border border-white/10 bg-slate-950/75 p-2 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
      <div className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
        {tabs.map((tab) => (
          <button key={tab.id} onClick={() => onChange(tab.id)} className={`flex shrink-0 items-center gap-2 rounded-2xl px-3 py-2.5 text-xs font-bold transition sm:px-4 ${activeTab === tab.id ? "bg-white text-slate-950 shadow-[0_0_35px_rgba(255,255,255,0.22)]" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}>
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}

function MetricCard({ label, value, suffix, trend }: { label: string; value: number; suffix: string; trend: string }) {
  return (
    <div className="gsap-card rounded-3xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-xl">
      <div className="text-xs uppercase tracking-[0.2em] text-slate-400">{label}</div>
      <div className="mt-2 flex items-end justify-between">
        <div className="text-3xl font-black text-white">
          {value}<span className="text-base text-cyan-200">{suffix}</span>
        </div>
        <span className="rounded-full bg-emerald-400/10 px-2 py-1 text-xs font-bold text-emerald-200">{trend}</span>
      </div>
    </div>
  );
}

function HolographicOrb() {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    let frame = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(55, 1.35, 0.1, 1000);
      camera.position.z = 3.6;

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      mount.appendChild(renderer.domElement);

      const geometry = new THREE.SphereGeometry(1.25, 48, 48);
      const material = new THREE.MeshBasicMaterial({ color: 0x67e8f9, wireframe: true, transparent: true, opacity: 0.34 });
      const sphere = new THREE.Mesh(geometry, material);
      scene.add(sphere);

      const particles = new THREE.BufferGeometry();
      const positions = new Float32Array(420 * 3);
      for (let index = 0; index < positions.length; index += 3) {
        const radius = 1.6 + Math.random() * 1.8;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions[index] = radius * Math.sin(phi) * Math.cos(theta);
        positions[index + 1] = radius * Math.sin(phi) * Math.sin(theta);
        positions[index + 2] = radius * Math.cos(phi);
      }
      particles.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const pointMaterial = new THREE.PointsMaterial({ color: 0xc084fc, size: 0.014, transparent: true, opacity: 0.72 });
      const points = new THREE.Points(particles, pointMaterial);
      scene.add(points);

      const animate = () => {
        frame = requestAnimationFrame(animate);
        sphere.rotation.x += 0.003;
        sphere.rotation.y += 0.006;
        points.rotation.y -= 0.0018;
        renderer?.render(scene, camera);
      };
      animate();
    } catch {
      mount.innerHTML = "<div class='grid h-full place-items-center text-cyan-100'>Career intelligence neural core</div>";
    }

    return () => {
      cancelAnimationFrame(frame);
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
    };
  }, []);

  return (
    <div className="relative h-72 overflow-hidden rounded-[2rem] border border-cyan-300/20 bg-black/35">
      <div ref={mountRef} className="absolute inset-0" />
      <div className="absolute left-5 top-5 rounded-full border border-cyan-200/20 bg-cyan-200/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-cyan-100">AI neural core</div>
      <div className="absolute bottom-5 left-5 right-5 grid gap-2 rounded-3xl border border-white/10 bg-slate-950/70 p-4 backdrop-blur-xl sm:grid-cols-3">
        <div><div className="text-xs text-slate-400">Career graph</div><div className="text-xl font-black">21 streams</div></div>
        <div><div className="text-xs text-slate-400">Signals</div><div className="text-xl font-black">12 inputs</div></div>
        <div><div className="text-xs text-slate-400">Output</div><div className="text-xl font-black">Roadmap OS</div></div>
      </div>
    </div>
  );
}

function CommandCenter({ recommendations, assessment, selectedCareer, xp, onStart, onOpenTab }: { recommendations: RecommendationResult; assessment: AssessmentInput; selectedCareer: CareerStream; xp: number; onStart: () => void; onOpenTab: (tab: TabId) => void }) {
  const radarData = vectorToRadarData(recommendations);
  const salaryData = selectedCareer.salary.map((point) => ({ stage: point.stage, India: point.india, Global: point.global }));

  return (
    <div className="grid gap-5 grid-cols-1 lg:grid-cols-12">
      <section className={`gsap-card overflow-hidden rounded-[2rem] p-5 ${neonPanel} lg:col-span-7`}>
        <SectionHeader eyebrow="Career intelligence dashboard" title="Your personalized student command center" description="Live AI match, progress, skill profile, salary trajectory, XP, and next actions in one operating system." />
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {recommendations.bestMatches.slice(0, 3).map((match) => (
            <CareerMatchCard key={match.careerId} match={match} onClick={() => onOpenTab("discover")} />
          ))}
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <ChartPanel title="Learner radar">
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(148,163,184,0.24)" />
                <PolarAngleAxis dataKey="axis" tick={{ fill: "#cbd5e1", fontSize: 11 }} />
                <Radar dataKey="value" stroke="#22d3ee" fill="#8b5cf6" fillOpacity={0.42} />
                <Tooltip contentStyle={{ background: "#020617", border: "1px solid rgba(255,255,255,.12)", borderRadius: 16 }} />
              </RadarChart>
            </ResponsiveContainer>
          </ChartPanel>
          <ChartPanel title={`${selectedCareer.shortTitle} salary trajectory`}>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={salaryData}>
                <defs>
                  <linearGradient id="salaryGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.65} />
                    <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(148,163,184,0.16)" vertical={false} />
                <XAxis dataKey="stage" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "#020617", border: "1px solid rgba(255,255,255,.12)", borderRadius: 16 }} />
                <Area type="monotone" dataKey="India" stroke="#22d3ee" fill="url(#salaryGradient)" strokeWidth={3} />
                <Line type="monotone" dataKey="Global" stroke="#c084fc" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartPanel>
        </div>
      </section>

      <aside className="grid gap-5 lg:col-span-5">
        <div className={`gsap-card rounded-[2rem] p-5 ${neonPanel}`}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs uppercase tracking-[0.22em] text-cyan-200">Student level</div>
              <div className="mt-2 text-4xl font-black">Level {Math.floor(xp / 260)}</div>
            </div>
            <div className="grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-cyan-300 to-fuchsia-500 text-3xl shadow-[0_0_45px_rgba(34,211,238,0.35)]">⚡</div>
          </div>
          <div className="mt-5 h-3 rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-300 via-cyan-300 to-fuchsia-400" style={{ width: `${Math.min(96, (xp % 260) / 2.6)}%` }} />
          </div>
          <div className="mt-3 flex justify-between text-sm text-slate-300"><span>{xp} XP</span><span>14-day streak 🔥</span></div>
        </div>

        <div className={`gsap-card rounded-[2rem] p-5 ${softPanel}`}>
          <SectionHeader eyebrow="Next 7 days" title="AI-generated action sprint" compact />
          <div className="mt-4 grid gap-3">
            {recommendations.sevenDayPlan.slice(0, 5).map((item, index) => (
              <div key={item} className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-sm text-slate-200">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-cyan-300/15 text-xs font-black text-cyan-100">{index + 1}</span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={`gsap-card rounded-[2rem] p-5 ${softPanel}`}>
          <SectionHeader eyebrow="Profile snapshot" title="Signals used by AI" compact />
          <div className="mt-4 flex flex-wrap gap-2">
            {[...assessment.interests, ...assessment.favoriteSubjects, ...assessment.goals].slice(0, 13).map((item) => (
              <span key={item} className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-slate-200">{item}</span>
            ))}
          </div>
          <button onClick={onStart} className="mt-5 w-full rounded-2xl bg-white px-4 py-3 text-sm font-black uppercase tracking-[0.16em] text-slate-950 transition hover:bg-cyan-100">Re-score profile</button>
        </div>
      </aside>
    </div>
  );
}

function DiscoverPanel({
  assessment,
  recommendations,
  isScoring,
  onToggle,
  onUpdate,
  onRun,
  chatInput,
  setChatInput,
  chatMessages,
  onSubmitChat,
  hasSubmitted,
  onFillDemo,
}: {
  assessment: AssessmentInput;
  recommendations: RecommendationResult;
  isScoring: boolean;
  onToggle: (key: ListKey, value: string) => void;
  onUpdate: <K extends keyof AssessmentInput>(key: K, value: AssessmentInput[K]) => void;
  onRun: () => void;
  chatInput: string;
  setChatInput: (value: string) => void;
  chatMessages: ChatMessage[];
  onSubmitChat: (event: FormEvent<HTMLFormElement>) => void;
  hasSubmitted: boolean;
  onFillDemo: () => void;
}) {
  const isSelectionEmpty =
    assessment.interests.length === 0 &&
    assessment.favoriteSubjects.length === 0 &&
    assessment.skills.length === 0 &&
    assessment.goals.length === 0;

  return (
    <div className="grid gap-5 grid-cols-1 lg:grid-cols-2">
      <section className={`gsap-card rounded-[2rem] p-5 ${neonPanel}`}>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <SectionHeader
            eyebrow="AI career recommendation engine"
            title="Step 1: Build Your Student Profile Vector"
            description="Select your favorite subjects, interests, and current skills to feed the AI Recommendation Engine."
          />
          <button
            onClick={onFillDemo}
            className="shrink-0 rounded-2xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-2.5 text-xs font-black uppercase tracking-[0.15em] text-cyan-200 transition hover:bg-cyan-300/20"
          >
            ⚡ Autofill Demo
          </button>
        </div>

        <div className="mt-6 grid gap-5">
          <ChipGroup
            title="Interests (Select 1 or more)"
            options={interestOptions}
            selected={assessment.interests}
            onToggle={(value) => onToggle("interests", value)}
          />
          <ChipGroup
            title="Favorite subjects (Select 1 or more)"
            options={subjectOptions}
            selected={assessment.favoriteSubjects}
            onToggle={(value) => onToggle("favoriteSubjects", value)}
          />
          <ChipGroup
            title="Current skills"
            options={skillOptions}
            selected={assessment.skills}
            onToggle={(value) => onToggle("skills", value)}
          />
          <ChipGroup
            title="Career goals"
            options={goalOptions}
            selected={assessment.goals}
            onToggle={(value) => onToggle("goals", value)}
          />
          
          <div className="grid gap-4 md:grid-cols-2">
            <Slider
              label="Salary expectation (LPA)"
              value={assessment.salaryExpectation}
              min={4}
              max={120}
              suffix="LPA"
              onChange={(value) => onUpdate("salaryExpectation", value)}
            />
            <Slider label="Risk tolerance" value={assessment.riskTolerance} onChange={(value) => onUpdate("riskTolerance", value)} />
            <Slider label="Creativity level" value={assessment.creativity} onChange={(value) => onUpdate("creativity", value)} />
            <Slider label="Leadership traits" value={assessment.leadership} onChange={(value) => onUpdate("leadership", value)} />
            <Slider label="Coding interest" value={assessment.codingInterest} onChange={(value) => onUpdate("codingInterest", value)} />
            <Slider label="Study tolerance" value={assessment.studyTolerance} onChange={(value) => onUpdate("studyTolerance", value)} />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Toggle label="Remote-friendly" active={assessment.wantsRemote} onChange={() => onUpdate("wantsRemote", !assessment.wantsRemote)} />
            <Toggle label="Prefer no heavy maths" active={assessment.noMath} onChange={() => onUpdate("noMath", !assessment.noMath)} />
            <Toggle label="Prefer no coding" active={assessment.noCoding} onChange={() => onUpdate("noCoding", !assessment.noCoding)} />
          </div>

          <button
            onClick={onRun}
            disabled={isScoring || isSelectionEmpty}
            className="rounded-2xl bg-gradient-to-r from-cyan-300 via-blue-500 to-fuchsia-500 px-5 py-4 text-sm font-black uppercase tracking-[0.18em] text-white shadow-[0_18px_60px_rgba(59,130,246,0.35)] transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:shadow-none"
          >
            {isScoring
              ? "Running AI Neural Core..."
              : isSelectionEmpty
              ? "Please select at least 1 Interest or Subject first"
              : "Generate AI Career Matches"}
          </button>
        </div>
      </section>

      <div className="grid gap-5">
        <section className={`gsap-card rounded-[2rem] p-5 ${neonPanel}`}>
          <SectionHeader eyebrow="AI Match Output" title="Your Career Matches" compact />
          
          {!hasSubmitted ? (
            <div className="mt-8 py-10 text-center">
              <div className="text-4xl">🔮</div>
              <div className="mt-4 font-black text-white">Matches Calculated on Submission</div>
              <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-slate-400">
                Select your preferences in Step 1 on the left and click <strong>Generate AI Career Matches</strong> to unlock matching scores, strengths, and customized timelines.
              </p>
              <div className="mt-6">
                <button
                  onClick={onFillDemo}
                  className="rounded-xl bg-white/5 px-4 py-2 text-xs font-bold text-cyan-200 transition hover:bg-white/10"
                >
                  ⚡ Click to autofill sample student profile
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 grid gap-3">
              {recommendations.bestMatches.map((match, index) => (
                <div key={match.careerId} className="rounded-3xl border border-white/10 bg-white/[0.045] p-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-2xl">{match.emoji}</div>
                      <div>
                        <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Match #{index + 1}</div>
                        <div className="font-black text-white">{match.title}</div>
                      </div>
                    </div>
                    <div className="text-4xl font-black text-cyan-100">{match.match}%</div>
                  </div>
                  <div className="mt-4 h-2 rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-fuchsia-400" style={{ width: `${match.match}%` }} />
                  </div>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {match.reasons.map((reason) => (
                      <div key={reason} className="rounded-2xl bg-black/20 px-3 py-2 text-xs text-slate-300">
                        ✓ {reason}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        
        <CoachPanel chatInput={chatInput} setChatInput={setChatInput} chatMessages={chatMessages} onSubmitChat={onSubmitChat} />
      </div>
    </div>
  );
}

function RoadmapLab({ selectedCareer, selectedCareerId, onSelectCareer }: { selectedCareer: CareerStream; selectedCareerId: string; onSelectCareer: (id: string) => void }) {
  return (
    <div className="grid gap-5">
      <section className={`gsap-card rounded-[2rem] p-5 ${neonPanel}`}>
        <SectionHeader eyebrow="Interactive roadmap engine" title="Every stream becomes a visual operating plan" description="Explore flowcharts, skill trees, salary graphs, exam pathways, alternative routes, and project milestones." />
        <div className="mt-5 flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none]">
          {careerStreams.map((career) => (
            <button key={career.id} onClick={() => onSelectCareer(career.id)} className={`shrink-0 rounded-2xl border px-4 py-3 text-left transition ${selectedCareerId === career.id ? "border-cyan-300/60 bg-cyan-300/15 text-white" : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25"}`}>
              <div className="text-xl">{career.emoji}</div>
              <div className="mt-1 text-sm font-bold">{career.shortTitle}</div>
            </button>
          ))}
        </div>
      </section>

      <section className={`gsap-card overflow-hidden rounded-[2rem] p-5 ${neonPanel}`}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="text-5xl">{selectedCareer.emoji}</div>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-5xl">{selectedCareer.title}</h2>
            <p className="mt-3 max-w-3xl text-slate-300">{selectedCareer.overview}</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-3 lg:min-w-[420px]">
            <ScorePill label="Remote" value={selectedCareer.remoteScore} />
            <ScorePill label="AI risk" value={selectedCareer.aiRiskScore} inverse />
            <ScorePill label="Demand" value={selectedCareer.futureDemand} />
          </div>
        </div>
        <RoadmapFlow career={selectedCareer} />
        <div className="mt-5 grid gap-5 grid-cols-1 lg:grid-cols-2">
          <SkillTree career={selectedCareer} />
          <CareerDeepDive career={selectedCareer} />
        </div>
      </section>
    </div>
  );
}

function CompareDashboard({ recommendations, selectedCareer }: { recommendations: RecommendationResult; selectedCareer: CareerStream }) {
  const barData = comparisonCareers.map((career) => ({ name: career.career, Global: career.global, Difficulty: career.difficulty, "AI Risk": career.aiRisk }));
  return (
    <div className="grid gap-5">
      <section className={`gsap-card rounded-[2rem] p-5 ${neonPanel}`}>
        <SectionHeader eyebrow="Comparison dashboard" title="Compare salary, difficulty, global demand, AI risk, and lifestyle" description="Designed for students, parents, and counselors to make smarter decisions together." />
        <div className="mt-6 overflow-x-auto rounded-3xl border border-white/10">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead className="bg-white/[0.06] text-xs uppercase tracking-[0.2em] text-slate-400">
              <tr>{["Career", "Stream", "Duration", "Avg salary", "Global", "Difficulty", "AI risk"].map((head) => <th key={head} className="px-4 py-4">{head}</th>)}</tr>
            </thead>
            <tbody>
              {comparisonCareers.map((career) => (
                <tr key={career.career} className="border-t border-white/10 text-slate-200">
                  <td className="px-4 py-4 font-bold text-white">{career.career}</td>
                  <td className="px-4 py-4">{career.stream}</td>
                  <td className="px-4 py-4">{career.duration}</td>
                  <td className="px-4 py-4 text-emerald-200">{career.salary}</td>
                  <td className="px-4 py-4"><MiniMeter value={career.global} /></td>
                  <td className="px-4 py-4"><MiniMeter value={career.difficulty} tone="violet" /></td>
                  <td className="px-4 py-4"><MiniMeter value={career.aiRisk} tone="rose" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-5 grid-cols-1 lg:grid-cols-2">
        <ChartPanel title="Career comparison bars">
          <ResponsiveContainer width="100%" height={330}>
            <BarChart data={barData} layout="vertical" margin={{ left: 16, right: 18 }}>
              <CartesianGrid stroke="rgba(148,163,184,0.14)" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <YAxis type="category" dataKey="name" width={128} tick={{ fill: "#cbd5e1", fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "#020617", border: "1px solid rgba(255,255,255,.12)", borderRadius: 16 }} />
              <Bar dataKey="Global" fill="#22d3ee" radius={[0, 10, 10, 0]} />
              <Bar dataKey="Difficulty" fill="#a78bfa" radius={[0, 10, 10, 0]} />
              <Bar dataKey="AI Risk" fill="#fb7185" radius={[0, 10, 10, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartPanel>
        <section className={`gsap-card rounded-[2rem] p-5 ${softPanel}`}>
          <SectionHeader eyebrow="AI decision memo" title="Recommended strategy" compact />
          <div className="mt-4 rounded-3xl border border-cyan-300/20 bg-cyan-300/10 p-4 text-sm leading-7 text-cyan-50">
            Best current path: <strong>{recommendations.bestMatches[0]?.title}</strong>. Keep <strong>{selectedCareer.shortTitle}</strong> as the active roadmap, but compare against {recommendations.alternativeOptions.slice(0, 2).join(" and ")} before locking subjects or college choices.
          </div>
          <div className="mt-4 grid gap-3">
            {highIncomePlaybooks.slice(0, 4).map((playbook) => (
              <div key={playbook.title} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <div className="font-bold text-white">{playbook.title}</div>
                <div className="mt-1 text-sm text-emerald-200">{playbook.income}</div>
                <div className="mt-2 text-sm text-slate-400">{playbook.path}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function LearningHub({ selectedCareer }: { selectedCareer: CareerStream }) {
  return (
    <div className="grid gap-5">
      <section className={`gsap-card rounded-[2rem] p-5 ${neonPanel}`}>
        <SectionHeader eyebrow="Learning & skill ecosystem" title="Courses, certifications, projects, books, internships, and portfolio ideas" description="The platform turns career plans into visible proof-of-work missions." />
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {learningEcosystem.map((lane) => (
            <div key={lane.lane} className="rounded-3xl border border-white/10 bg-white/[0.045] p-4">
              <div className="text-lg font-black text-white">{lane.lane}</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {lane.resources.map((resource) => <span key={resource} className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-200">{resource}</span>)}
              </div>
              <div className="mt-4 rounded-2xl bg-black/20 p-3 text-sm text-cyan-100">Project: {lane.project}</div>
            </div>
          ))}
        </div>
      </section>
      <div className="grid gap-5 lg:grid-cols-3">
        <section className={`gsap-card rounded-[2rem] p-5 ${softPanel} lg:col-span-2`}>
          <SectionHeader eyebrow="Selected path" title={`${selectedCareer.shortTitle} learning path`} compact />
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <InfoList title="Free resources" items={selectedCareer.freeResources} icon="🎓" />
            <InfoList title="Portfolio projects" items={selectedCareer.projects} icon="🧩" />
            <InfoList title="Certifications" items={selectedCareer.certifications} icon="📜" />
            <InfoList title="Side hustles" items={selectedCareer.sideHustles} icon="💸" />
          </div>
        </section>
        <section className={`gsap-card rounded-[2rem] p-5 ${softPanel}`}>
          <SectionHeader eyebrow="Exam planner" title="Entrance focus" compact />
          <div className="mt-4 grid gap-3">
            {examPlanner.map((exam) => (
              <div key={exam.exam} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <div className="flex items-center justify-between"><strong>{exam.exam}</strong><span className="text-xs text-cyan-200">{exam.months} months</span></div>
                <div className="mt-1 text-xs text-slate-400">{exam.stream} · {exam.weeklyHours}h/week</div>
                <div className="mt-2 text-sm text-slate-200">{exam.nextStep}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className={`gsap-card rounded-[2rem] p-5 ${softPanel}`}>
        <SectionHeader eyebrow="Scholarship finder" title="Opportunity radar" compact />
        <div className="mt-5 grid gap-4 md:grid-cols-4">
          {scholarshipPrograms.map((scholarship) => (
            <div key={scholarship.title} className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.08] to-white/[0.02] p-4">
              <div className="text-lg font-black text-white">{scholarship.title}</div>
              <div className="mt-2 text-sm text-cyan-100">{scholarship.fit}</div>
              <div className="mt-4 text-2xl font-black text-emerald-200">{scholarship.amount}</div>
              <div className="mt-2 text-xs text-slate-400">Deadline: {scholarship.deadline}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function GlobalModule() {
  return (
    <div className="grid gap-5">
      <section className={`gsap-card rounded-[2rem] p-5 ${neonPanel}`}>
        <SectionHeader eyebrow="Global careers module" title="Study abroad, PR-friendly careers, visa-friendly jobs, and salary comparisons" description="Country-wise opportunity heatmap for students and parents planning global mobility." />
        <GlobalDemandConstellation />
      </section>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {globalOpportunityMap.map((country) => (
          <div key={country.country} className={`gsap-card rounded-[2rem] p-5 ${softPanel}`}>
            <div className="flex items-start justify-between">
              <div><div className="text-2xl font-black text-white">{country.country}</div><div className="mt-1 text-sm text-slate-400">Salary: {country.salary}</div></div>
              <div className="rounded-2xl bg-cyan-300/10 px-3 py-2 text-xl font-black text-cyan-100">{country.demand}</div>
            </div>
            <div className="mt-4 grid gap-2">
              <MiniMeter value={country.visaFriendly} label="Visa friendliness" />
              <MiniMeter value={country.demand} label="Demand index" />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">{country.careers.map((career) => <span key={career} className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs text-slate-200">{career}</span>)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FutureWorkEngine() {
  return (
    <div className="grid gap-5">
      <section className={`gsap-card rounded-[2rem] p-5 ${neonPanel}`}>
        <SectionHeader eyebrow="Future of work engine" title="AI-proof careers, jobs disappearing, and new roles for 2030-2040" description="A futures dashboard for robotics economy, climate-tech, space-tech, metaverse, quantum, and human-AI collaboration." />
        <div className="mt-6 grid gap-4 lg:grid-cols-5">
          {futureSignals.map((signal) => (
            <motion.div key={signal.title} whileHover={{ y: -6 }} className="rounded-3xl border border-white/10 bg-white/[0.045] p-4">
              <div className="text-xs uppercase tracking-[0.22em] text-cyan-200">{signal.year}</div>
              <div className="mt-3 text-lg font-black text-white">{signal.title}</div>
              <p className="mt-2 text-sm text-slate-400">{signal.description}</p>
              <div className="mt-4"><MiniMeter value={signal.impact} label="Demand" /></div>
              <div className="mt-3"><MiniMeter value={signal.risk} label="AI risk" tone="rose" /></div>
            </motion.div>
          ))}
        </div>
      </section>
      <section className={`gsap-card rounded-[2rem] p-5 ${softPanel}`}>
        <SectionHeader eyebrow="Automation radar" title="What disappears vs what grows" compact />
        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          <FutureColumn title="Tasks shrinking" icon="⚠️" items={["Routine data entry", "Generic content farms", "Basic code snippets", "Template-only design", "Low-context customer support"]} />
          <FutureColumn title="Human edge careers" icon="🛡️" items={["Healthcare trust roles", "AI safety", "Complex teaching", "Leadership", "Creative direction", "Policy and ethics"]} />
          <FutureColumn title="2040 frontiers" icon="🚀" items={["Quantum app developer", "Climate resilience architect", "Robotics behavior designer", "Space logistics planner", "Synthetic biology operator"]} />
        </div>
      </section>
    </div>
  );
}

function ProductivitySystem({ xp, onClaim }: { xp: number; onClaim: (eventType: string, intensity: number) => void }) {
  return (
    <div className="grid gap-5 grid-cols-1 lg:grid-cols-2">
      <section className={`gsap-card rounded-[2rem] p-5 ${neonPanel}`}>
        <SectionHeader eyebrow="Gamification system" title="XP, levels, badges, streaks, missions, and career quests" description="Motivation loops designed for students: small actions become visible progress." />
        <div className="mt-6 rounded-[2rem] border border-white/10 bg-black/25 p-5">
          <div className="flex items-center justify-between"><div><div className="text-sm text-slate-400">Total XP</div><div className="text-6xl font-black text-white">{xp}</div></div><div className="text-6xl">🔥</div></div>
          <div className="mt-5 h-4 rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-emerald-300 via-cyan-300 to-fuchsia-400" style={{ width: `${Math.min(100, (xp % 1000) / 10)}%` }} /></div>
          <div className="mt-3 text-sm text-slate-400">Level {Math.floor(xp / 260)} · 14-day streak · next reward at {Math.ceil(xp / 500) * 500} XP</div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {achievementBadges.map((badge) => (
            <div key={badge.title} className={`rounded-3xl border p-4 ${badge.unlocked ? "border-emerald-300/25 bg-emerald-300/10" : "border-white/10 bg-white/[0.035] opacity-80"}`}>
              <div className="text-3xl">{badge.icon}</div>
              <div className="mt-2 font-black text-white">{badge.title}</div>
              <div className="text-xs uppercase tracking-[0.2em] text-slate-400">{badge.rarity}</div>
            </div>
          ))}
        </div>
      </section>

      <section className={`gsap-card rounded-[2rem] p-5 ${softPanel}`}>
        <SectionHeader eyebrow="Productivity & self-growth" title="Daily planner, habits, focus timer, and analytics" compact />
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {xpMissions.map((mission, index) => (
            <div key={mission.title} className="rounded-3xl border border-white/10 bg-white/[0.045] p-4">
              <div className="flex items-start justify-between gap-3"><div><div className="text-xs uppercase tracking-[0.2em] text-cyan-200">{mission.type}</div><div className="mt-2 font-black text-white">{mission.title}</div></div><div className="rounded-2xl bg-white/10 px-3 py-2 text-sm font-black">+{mission.xp}</div></div>
              <div className="mt-4 h-2 rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-fuchsia-400" style={{ width: `${mission.progress}%` }} /></div>
              <button onClick={() => onClaim(index === 1 ? "project" : index === 4 ? "scholarship" : "habit", 1 + index / 8)} className="mt-4 w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-xs font-black uppercase tracking-[0.18em] text-white transition hover:bg-white/15">Claim progress</button>
            </div>
          ))}
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <HabitCard title="Deep work" value="72 min" icon="⏱️" />
          <HabitCard title="Study goals" value="4/6" icon="✅" />
          <HabitCard title="Applications" value="3" icon="📨" />
        </div>
      </section>
    </div>
  );
}

function ArchitectureDeck() {
  return (
    <div className="grid gap-5">
      <section className={`gsap-card rounded-[2rem] p-5 ${neonPanel}`}>
        <SectionHeader eyebrow="Billion-dollar EdTech architecture" title="Full product, UI/UX, AI, API, database, and scaling blueprint" description="A production-ready architecture map embedded directly into the demo for investors, builders, counselors, and product teams." />
        <div className="mt-6 grid gap-4 lg:grid-cols-5">
          {productArchitecture.map((layer) => (
            <div key={layer.layer} className="rounded-3xl border border-white/10 bg-white/[0.045] p-4">
              <div className="text-lg font-black text-white">{layer.layer}</div>
              <ul className="mt-3 space-y-2 text-sm text-slate-300">{layer.items.map((item) => <li key={item}>• {item}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>
      <div className="grid gap-5 lg:grid-cols-2">
        <ArchitecturePanel title="Complete UI/UX structure" items={["Mobile-first command dashboard", "Glassmorphism navigation", "AI assessment cockpit", "ChatGPT-like coach", "Interactive SVG roadmap diagrams", "Comparison dashboard", "Global heatmap", "Future radar", "Gamified productivity system", "Parent/teacher-ready decision views"]} />
        <ArchitecturePanel title="API architecture" items={apiArchitecture.map((api) => `${api.endpoint}: ${api.purpose}`)} />
        <ArchitecturePanel title="AI system workflow" items={aiWorkflow} />
        <ArchitecturePanel title="Recommended folder structure" items={folderStructure} />
      </div>
      <section className={`gsap-card rounded-[2rem] p-5 ${softPanel}`}>
        <SectionHeader eyebrow="Future scaling roadmap" title="From MVP to global AI career ecosystem" compact />
        <div className="mt-5 grid gap-4 md:grid-cols-4">
          {scalingRoadmap.map((item) => (
            <div key={item.horizon} className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.08] to-white/[0.02] p-4">
              <div className="text-xl font-black text-cyan-100">{item.horizon}</div>
              <p className="mt-3 text-sm leading-6 text-slate-300">{item.focus}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function CoachPanel({ chatInput, setChatInput, chatMessages, onSubmitChat }: { chatInput: string; setChatInput: (value: string) => void; chatMessages: ChatMessage[]; onSubmitChat: (event: FormEvent<HTMLFormElement>) => void }) {
  return (
    <section className={`gsap-card rounded-[2rem] p-5 ${softPanel}`}>
      <SectionHeader eyebrow="AI chat career coach" title="Ask anything" compact />
      <div className="mt-4 max-h-[430px] space-y-3 overflow-y-auto pr-1">
        {chatMessages.map((message, index) => (
          <div key={`${message.role}-${index}-${message.content.slice(0, 12)}`} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[88%] rounded-3xl px-4 py-3 text-sm leading-6 ${message.role === "user" ? "bg-cyan-300 text-slate-950" : "border border-white/10 bg-white/[0.06] text-slate-100"}`}>
              {message.content}
              {message.provider ? <div className="mt-2 text-[10px] uppercase tracking-[0.2em] opacity-60">{message.provider}</div> : null}
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={onSubmitChat} className="mt-4 flex gap-2">
        <input value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder="Ask: Can I become rich without IIT?" className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-300/60" />
        <button className="rounded-2xl bg-white px-5 py-3 text-sm font-black text-slate-950 transition hover:bg-cyan-100">Send</button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        {["Best careers for introverts?", "Future-proof jobs?", "How to become an AI engineer?"].map((prompt) => (
          <button key={prompt} onClick={() => setChatInput(prompt)} className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10">{prompt}</button>
        ))}
      </div>
    </section>
  );
}

function RoadmapFlow({ career }: { career: CareerStream }) {
  const width = Math.max(980, career.roadmap.length * 210);
  const height = 330;
  const points = career.roadmap.map((stage, index) => ({ stage, x: 90 + index * 205, y: index % 2 === 0 ? 112 : 202 }));

  return (
    <div className="mt-6 overflow-x-auto rounded-[2rem] border border-cyan-300/20 bg-black/25 p-4">
      <svg width={width} height={height} role="img" aria-label={`${career.title} roadmap flowchart`}>
        <defs>
          <linearGradient id="flowLine" x1="0" x2="1" y1="0" y2="0"><stop stopColor="#22d3ee" /><stop offset="1" stopColor="#c084fc" /></linearGradient>
          <filter id="glow"><feGaussianBlur stdDeviation="4" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <marker id="arrow" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto"><path d="M2,2 L10,6 L2,10 Z" fill="#67e8f9" /></marker>
        </defs>
        {points.slice(0, -1).map((point, index) => {
          const next = points[index + 1];
          if (!next) return null;
          return <path key={point.stage.id} d={`M ${point.x + 70} ${point.y} C ${point.x + 126} ${point.y}, ${next.x - 70} ${next.y}, ${next.x - 28} ${next.y}`} stroke="url(#flowLine)" strokeWidth="3" fill="none" markerEnd="url(#arrow)" opacity="0.82" />;
        })}
        {points.map((point, index) => (
          <g key={point.stage.id} filter="url(#glow)">
            <circle cx={point.x} cy={point.y} r="42" fill="rgba(15,23,42,0.92)" stroke={career.color} strokeWidth="2" />
            <text x={point.x} y={point.y - 8} textAnchor="middle" fill="#e0f2fe" fontSize="11" fontWeight="800">{point.stage.phase}</text>
            <text x={point.x} y={point.y + 11} textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="900">Step {index + 1}</text>
            <foreignObject x={point.x - 74} y={point.y + 55} width="148" height="86">
              <div className="rounded-2xl border border-white/10 bg-slate-950/85 p-3 text-center text-[11px] leading-4 text-slate-200">
                <strong className="block text-cyan-100">{point.stage.title}</strong>
                <span>{point.stage.detail.slice(0, 72)}</span>
              </div>
            </foreignObject>
          </g>
        ))}
      </svg>
    </div>
  );
}

function SkillTree({ career }: { career: CareerStream }) {
  const width = 620;
  const height = 380;
  const center = { x: width / 2, y: height / 2 };
  const radiusScale = d3.scaleLinear().domain([60, 100]).range([84, 155]);
  const colorScale: Record<string, string> = { core: "#22d3ee", creative: "#ec4899", business: "#f59e0b", technical: "#8b5cf6", human: "#34d399", exam: "#f97316" };
  const nodes = career.skills.map((skill, index) => {
    const angle = (index / career.skills.length) * Math.PI * 2 - Math.PI / 2;
    const radius = radiusScale(skill.level);
    return { ...skill, x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
  });

  return (
    <div className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-4">
      <div className="text-sm font-black uppercase tracking-[0.2em] text-cyan-200">Skill graph</div>
      <div className="mt-2 overflow-x-auto">
        <svg width={width} height={height} role="img" aria-label={`${career.title} skill graph`}>
          <defs><filter id="skillGlow"><feGaussianBlur stdDeviation="3" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
          <circle cx={center.x} cy={center.y} r="62" fill="rgba(34,211,238,0.10)" stroke="rgba(34,211,238,0.35)" />
          <text x={center.x} y={center.y - 4} textAnchor="middle" fill="#fff" fontSize="18" fontWeight="900">{career.shortTitle}</text>
          <text x={center.x} y={center.y + 18} textAnchor="middle" fill="#94a3b8" fontSize="12">core identity</text>
          {nodes.map((node) => <line key={`${node.name}-line`} x1={center.x} y1={center.y} x2={node.x} y2={node.y} stroke={colorScale[node.cluster]} strokeOpacity="0.42" strokeWidth="2" />)}
          {nodes.map((node) => (
            <g key={node.name} filter="url(#skillGlow)">
              <circle cx={node.x} cy={node.y} r={24 + node.level / 12} fill="rgba(15,23,42,0.95)" stroke={colorScale[node.cluster]} strokeWidth="2" />
              <text x={node.x} y={node.y - 2} textAnchor="middle" fill="#fff" fontSize="11" fontWeight="800">{node.name}</text>
              <text x={node.x} y={node.y + 13} textAnchor="middle" fill="#cbd5e1" fontSize="10">{node.level}%</text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

function CareerDeepDive({ career }: { career: CareerStream }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <InfoList title="Personality fit" items={career.personalityFit} icon="🧠" />
      <InfoList title="Subjects & exams" items={[...career.subjects.slice(0, 4), ...career.entranceExams.slice(0, 3)]} icon="📝" />
      <InfoList title="Alternative routes" items={career.alternativeRoutes} icon="🔀" />
      <InfoList title="Top recruiters" items={career.topRecruiters.slice(0, 6)} icon="🏢" />
      <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-4 md:col-span-2">
        <div className="text-sm font-black uppercase tracking-[0.2em] text-cyan-200">Daily work life</div>
        <p className="mt-3 text-sm leading-7 text-slate-300">{career.dailyWorkLife}</p>
        <div className="mt-4 rounded-2xl bg-emerald-300/10 p-3 text-sm text-emerald-100"><strong>Growth:</strong> {career.growth}</div>
      </div>
    </div>
  );
}

function GlobalDemandConstellation() {
  const width = 980;
  const height = 360;
  const xScale = d3.scaleLinear().domain([0, globalOpportunityMap.length - 1]).range([70, width - 70]);
  const yScale = d3.scaleLinear().domain([50, 100]).range([height - 70, 70]);
  const points = globalOpportunityMap.map((country, index) => ({ ...country, x: xScale(index), y: yScale(country.demand), radius: 18 + country.visaFriendly / 6 }));
  const line = d3.line<(typeof points)[number]>().x((point) => point.x).y((point) => point.y).curve(d3.curveCatmullRom.alpha(0.5));
  const path = line(points) ?? "";

  return (
    <div className="mt-6 overflow-x-auto rounded-[2rem] border border-white/10 bg-black/25 p-4">
      <svg width={width} height={height} role="img" aria-label="Global demand heatmap constellation">
        <defs>
          <linearGradient id="globalLine" x1="0" x2="1" y1="0" y2="0"><stop stopColor="#22d3ee" /><stop offset="1" stopColor="#a855f7" /></linearGradient>
          <filter id="countryGlow"><feGaussianBlur stdDeviation="5" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        <path d={path} fill="none" stroke="url(#globalLine)" strokeWidth="3" opacity="0.65" />
        {points.map((point) => (
          <g key={point.country} filter="url(#countryGlow)">
            <circle cx={point.x} cy={point.y} r={point.radius} fill="rgba(34,211,238,0.16)" stroke="#67e8f9" strokeWidth="2" />
            <text x={point.x} y={point.y + 4} textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="900">{point.demand}</text>
            <text x={point.x} y={point.y + point.radius + 24} textAnchor="middle" fill="#cbd5e1" fontSize="13" fontWeight="800">{point.country}</text>
            <text x={point.x} y={point.y + point.radius + 42} textAnchor="middle" fill="#94a3b8" fontSize="11">{point.salary}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function SectionHeader({ eyebrow, title, description, compact = false }: { eyebrow: string; title: string; description?: string; compact?: boolean }) {
  return (
    <div>
      <div className="text-xs font-black uppercase tracking-[0.26em] text-cyan-200">{eyebrow}</div>
      <h2 className={`mt-2 font-black tracking-[-0.035em] text-white ${compact ? "text-2xl" : "text-3xl sm:text-4xl"}`}>{title}</h2>
      {description ? <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-300 sm:text-base">{description}</p> : null}
    </div>
  );
}

function CareerMatchCard({ match, onClick }: { match: RecommendationResult["bestMatches"][number]; onClick: () => void }) {
  return (
    <button onClick={onClick} className="rounded-3xl border border-white/10 bg-white/[0.045] p-4 text-left transition hover:-translate-y-1 hover:border-cyan-300/40 hover:bg-white/[0.07]">
      <div className="flex items-center justify-between"><span className="text-3xl">{match.emoji}</span><span className="rounded-full bg-cyan-300/10 px-3 py-1 text-xs font-black text-cyan-100">{match.match}%</span></div>
      <div className="mt-4 text-lg font-black text-white">{match.shortTitle}</div>
      <div className="mt-2 text-xs text-slate-400">{match.stream}</div>
      <div className="mt-4 h-2 rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-fuchsia-400" style={{ width: `${match.match}%` }} /></div>
    </button>
  );
}

function ChartPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className={`gsap-card rounded-[2rem] p-4 ${softPanel}`}>
      <div className="mb-3 text-sm font-black uppercase tracking-[0.2em] text-cyan-200">{title}</div>
      {children}
    </div>
  );
}

function ChipGroup({ title, options, selected, onToggle }: { title: string; options: string[]; selected: string[]; onToggle: (value: string) => void }) {
  return (
    <div>
      <div className="mb-3 text-sm font-black uppercase tracking-[0.18em] text-slate-300">{title}</div>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = selected.includes(option);
          return <button key={option} onClick={() => onToggle(option)} className={`rounded-full border px-3 py-2 text-xs font-bold transition ${active ? "border-cyan-300/60 bg-cyan-300/15 text-cyan-50" : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25"}`}>{option}</button>;
        })}
      </div>
    </div>
  );
}

function Slider({ label, value, onChange, min = 0, max = 100, suffix = "%" }: { label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; suffix?: string }) {
  return (
    <label className="rounded-3xl border border-white/10 bg-white/[0.04] p-4">
      <div className="flex items-center justify-between text-sm"><span className="font-bold text-white">{label}</span><span className="text-cyan-100">{value}{suffix}</span></div>
      <input type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} className="mt-4 w-full accent-cyan-300" />
    </label>
  );
}

function Toggle({ label, active, onChange }: { label: string; active: boolean; onChange: () => void }) {
  return <button onClick={onChange} className={`rounded-3xl border p-4 text-left text-sm font-bold transition ${active ? "border-emerald-300/50 bg-emerald-300/15 text-emerald-50" : "border-white/10 bg-white/[0.04] text-slate-300"}`}>{active ? "✓" : "+"} {label}</button>;
}

function ScorePill({ label, value, inverse = false }: { label: string; value: number; inverse?: boolean }) {
  const display = inverse ? 100 - value : value;
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.045] p-4">
      <div className="text-xs uppercase tracking-[0.2em] text-slate-400">{label}</div>
      <div className="mt-2 text-3xl font-black text-white">{value}</div>
      <div className="mt-3 h-2 rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-fuchsia-400" style={{ width: `${display}%` }} /></div>
    </div>
  );
}

function MiniMeter({ value, label, tone = "cyan" }: { value: number; label?: string; tone?: "cyan" | "violet" | "rose" }) {
  const color = tone === "rose" ? "from-rose-400 to-orange-300" : tone === "violet" ? "from-violet-400 to-fuchsia-300" : "from-cyan-300 to-emerald-300";
  return (
    <div className="min-w-[120px]">
      <div className="mb-1 flex justify-between text-xs text-slate-400">{label ? <span>{label}</span> : <span /> }<span>{value}</span></div>
      <div className="h-2 rounded-full bg-white/10"><div className={`h-full rounded-full bg-gradient-to-r ${color}`} style={{ width: `${Math.min(100, value)}%` }} /></div>
    </div>
  );
}

function InfoList({ title, items, icon }: { title: string; items: string[]; icon: string }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-4">
      <div className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.18em] text-cyan-200"><span>{icon}</span>{title}</div>
      <ul className="mt-3 space-y-2 text-sm text-slate-300">{items.map((item) => <li key={item} className="flex gap-2"><span className="text-cyan-300">•</span><span>{item}</span></li>)}</ul>
    </div>
  );
}

function FutureColumn({ title, icon, items }: { title: string; icon: string; items: string[] }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-4">
      <div className="text-2xl">{icon}</div>
      <div className="mt-2 text-xl font-black text-white">{title}</div>
      <ul className="mt-4 space-y-2 text-sm text-slate-300">{items.map((item) => <li key={item}>• {item}</li>)}</ul>
    </div>
  );
}

function HabitCard({ title, value, icon }: { title: string; value: string; icon: string }) {
  return <div className="rounded-3xl border border-white/10 bg-black/20 p-4"><div className="text-3xl">{icon}</div><div className="mt-2 text-sm text-slate-400">{title}</div><div className="text-2xl font-black text-white">{value}</div></div>;
}

function ArchitecturePanel({ title, items }: { title: string; items: string[] }) {
  return (
    <section className={`gsap-card rounded-[2rem] p-5 ${softPanel}`}>
      <h3 className="text-2xl font-black tracking-tight text-white">{title}</h3>
      <div className="mt-4 grid gap-3">
        {items.map((item) => <div key={item} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-sm leading-6 text-slate-300">{item}</div>)}
      </div>
    </section>
  );
}

function vectorToRadarData(recommendations: RecommendationResult) {
  return Object.entries(recommendations.learnerVector).map(([axis, value]) => ({
    axis: axis.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase()),
    value,
  }));
}

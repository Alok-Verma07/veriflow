import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  X,
  Play,
  Globe,
  FolderKanban,
  CheckCircle2,
} from "lucide-react";

import StatCard from "../components/StatCard";
import RecentRuns from "../components/RecentRuns";
import { api } from "../lib/api";

const ADAPTERS = [
  { type: "PLAYWRIGHT", name: "Playwright", description: "Browser checks: broken links, JS and HTTP errors" },
  { type: "TRIVY", name: "Trivy", description: "Container image vulnerability scan" },
  { type: "SEMGREP", name: "Semgrep", description: "Static code analysis of a git repository" },
  { type: "ZAP", name: "OWASP ZAP", description: "Passive web security scan of the target" },
  { type: "K6", name: "k6", description: "Load test: latency and error rate" },
];

function toInt(value) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : undefined;
}

function DashboardPage({ onNavigate }) {
  const [projects, setProjects] = useState([]);
  const [projectTargets, setProjectTargets] = useState([]);
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedTargetId, setSelectedTargetId] = useState("");
  const [adapter, setAdapter] = useState("PLAYWRIGHT");
  const [scanTarget, setScanTarget] = useState("alpine:3.15");
  const [repoUrl, setRepoUrl] = useState("");
  const [ruleset, setRuleset] = useState("p/default");
  const [spiderMinutes, setSpiderMinutes] = useState("2");
  const [vus, setVus] = useState("5");
  const [durationSeconds, setDurationSeconds] = useState("30");
  const [p95Ms, setP95Ms] = useState("1000");
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      const [projRes, runRes] = await Promise.all([
        api.listProjects(),
        api.listRuns({ limit: 50 }),
      ]);
      setProjects(projRes.projects || []);
      setRuns(runRes.runs || []);
    } catch (err) {
      console.error("Dashboard load error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    const hasActive = runs.some((r) => r.status === "QUEUED" || r.status === "RUNNING");
    if (!hasActive) return;
    const timer = setInterval(loadDashboard, 2000);
    return () => clearInterval(timer);
  }, [runs, loadDashboard]);

  useEffect(() => {
    if (!selectedProjectId) {
      setProjectTargets([]);
      setSelectedTargetId("");
      return;
    }
    api
      .getProject(selectedProjectId)
      .then((res) => {
        const targets = res.project?.targets || [];
        setProjectTargets(targets);
        setSelectedTargetId(targets[0]?.id || "");
      })
      .catch(() => {
        setProjectTargets([]);
        setSelectedTargetId("");
      });
  }, [selectedProjectId]);

  const projectMap = new Map(projects.map((p) => [p.id, p.name]));

  const succeededCount = runs.filter((r) => r.status === "SUCCEEDED").length;
  const activeCount = runs.filter((r) => r.status === "QUEUED" || r.status === "RUNNING").length;
  const failedCount = runs.filter((r) => r.status === "FAILED").length;
  const totalTargetsCount = projects.reduce((acc, p) => acc + (p.targetCount || 0), 0);

  const stats = [
    {
      id: "stat-projects",
      type: "projects",
      title: "Total Projects",
      value: projects.length,
      description: "Registered security workspaces",
      change: `${totalTargetsCount} registered targets`,
    },
    {
      id: "stat-runs",
      type: "runs",
      title: "Total Test Runs",
      value: runs.length,
      description: "Runs across all testing tools",
      change: activeCount > 0 ? `${activeCount} currently running` : "All workers idle",
    },
    {
      id: "stat-succeeded",
      type: "success",
      title: "Succeeded Runs",
      value: succeededCount,
      description: "Completed without execution error",
      change: runs.length ? `${Math.round((succeededCount / runs.length) * 100)}% pass rate` : "No runs yet",
    },
    {
      id: "stat-failed",
      type: "findings",
      title: "Failed Runs",
      value: failedCount,
      description: "Runs needing inspection",
      change: failedCount > 0 ? "Check Test Runs for details" : "Zero execution errors",
    },
  ];

  const recentRunsFormatted = runs.slice(0, 5).map((r) => ({
    id: r.id,
    project: projectMap.get(r.projectId) || r.projectId,
    target: r.targetUrl,
    date: new Intl.DateTimeFormat("en-IN", {
      month: "short",
      day: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(r.createdAt || Date.now())),
    status:
      r.status === "SUCCEEDED"
        ? "Completed"
        : r.status === "RUNNING"
          ? "Running"
          : r.status === "FAILED"
            ? "Failed"
            : "Queued",
  }));

  function buildConfig() {
    switch (adapter) {
      case "TRIVY":
        return { scanTarget: scanTarget.trim() };
      case "SEMGREP":
        return { repoUrl: repoUrl.trim(), ruleset: ruleset.trim() || "p/default" };
      case "ZAP":
        return { spiderMinutes: toInt(spiderMinutes) };
      case "K6":
        return { vus: toInt(vus), durationSeconds: toInt(durationSeconds), p95Ms: toInt(p95Ms) };
      default:
        return {};
    }
  }

  async function handleCreateRun(event) {
    event.preventDefault();
    if (!selectedProjectId || !selectedTargetId) return;

    setSubmitting(true);
    setModalError("");
    try {
      const res = await api.createRun({
        projectId: selectedProjectId,
        targetId: selectedTargetId,
        adapterType: adapter,
        config: buildConfig(),
      });

      setShowModal(false);
      setSelectedProjectId("");
      setSelectedTargetId("");
      setAdapter("PLAYWRIGHT");
      await loadDashboard();

      setSuccessMessage(`Run ${res.run.id} dispatched to BullMQ worker (${res.run.status}).`);
      setTimeout(() => setSuccessMessage(""), 4500);
    } catch (err) {
      setModalError(err.message || "Failed to enqueue test run");
    } finally {
      setSubmitting(false);
    }
  }

  const selectedTargetObj = projectTargets.find((t) => t.id === selectedTargetId);

  return (
    <div className="mx-auto w-full max-w-[1440px] p-6 md:p-8 lg:p-10">
      <section className="mb-10 flex flex-wrap items-center justify-between gap-5">
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Overview</h2>
          <p className="text-sm leading-6 text-slate-500">
            Live distributed security testing overview from MongoDB & Redis BullMQ.
          </p>
        </div>

        <button
          onClick={() => {
            setModalError("");
            setShowModal(true);
          }}
          className="flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.98]"
        >
          <Plus size={17} />
          New Test Run
        </button>
      </section>

      <section className="mb-10">
        <div className="mb-5 space-y-1">
          <h3 className="text-base font-semibold text-slate-800">Testing Overview</h3>
          <p className="text-sm text-slate-500">
            {loading ? "Syncing live metrics..." : "Real-time metrics across your workspace."}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <StatCard key={stat.id} stat={stat} />
          ))}
        </div>
      </section>

      <section>
        <RecentRuns runs={recentRunsFormatted} onViewAll={() => onNavigate("Test Runs")} />
      </section>

      {successMessage && (
        <div className="fixed right-6 top-6 z-[60] flex items-center gap-3 rounded-xl border border-green-200 bg-white px-5 py-4 shadow-lg">
          <CheckCircle2 size={20} className="text-green-600" />
          <div>
            <p className="text-sm font-semibold text-slate-900">Test run queued</p>
            <p className="mt-1 text-xs text-slate-500">{successMessage}</p>
          </div>
          <button onClick={() => setSuccessMessage("")} className="ml-2 text-slate-400 hover:text-slate-700">
            <X size={16} />
          </button>
        </div>
      )}

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
        >
          <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 px-7 py-6">
              <div>
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Play size={19} />
                </div>
                <h2 className="text-xl font-semibold tracking-tight text-slate-900">Create Test Run</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Dispatch a live scan to the distributed worker queue.
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateRun}>
              <div className="space-y-5 px-7 py-6">
                {modalError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {modalError}
                  </div>
                )}

                <div>
                  <label htmlFor="project" className="mb-2 block text-sm font-medium text-slate-700">
                    Select Project
                  </label>
                  <div className="relative">
                    <FolderKanban
                      size={17}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <select
                      id="project"
                      required
                      value={selectedProjectId}
                      onChange={(e) => setSelectedProjectId(e.target.value)}
                      className="h-11 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    >
                      <option value="">Choose a project</option>
                      {projects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="target" className="mb-2 block text-sm font-medium text-slate-700">
                    Select Target URL
                  </label>
                  <div className="relative">
                    <Globe
                      size={17}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <select
                      id="target"
                      required
                      disabled={!selectedProjectId || projectTargets.length === 0}
                      value={selectedTargetId}
                      onChange={(e) => setSelectedTargetId(e.target.value)}
                      className="h-11 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50"
                    >
                      {projectTargets.length === 0 ? (
                        <option value="">
                          {selectedProjectId ? "No targets in this project (add one in Projects)" : "Select a project first"}
                        </option>
                      ) : (
                        projectTargets.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label ? `${t.label} — ${t.url}` : t.url}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-3 block text-sm font-medium text-slate-700">Testing Adapter</label>
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                    {ADAPTERS.map((a) => (
                      <button
                        key={a.type}
                        type="button"
                        onClick={() => setAdapter(a.type)}
                        className={`rounded-xl border p-4 text-left transition ${
                          adapter === a.type
                            ? "border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-100"
                            : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-slate-900">{a.name}</span>
                          {adapter === a.type && <CheckCircle2 size={17} className="text-indigo-600" />}
                        </div>
                        <p className="mt-2 text-xs leading-5 text-slate-500">{a.description}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {adapter === "TRIVY" && (
                  <div>
                    <label htmlFor="scanTarget" className="mb-2 block text-sm font-medium text-slate-700">
                      Container Image (scanTarget)
                    </label>
                    <input
                      id="scanTarget"
                      type="text"
                      required
                      value={scanTarget}
                      onChange={(e) => setScanTarget(e.target.value)}
                      placeholder="e.g., alpine:3.15 or nginx:1.21"
                      className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                    <p className="mt-1.5 text-xs text-slate-400">
                      Trivy scans this container image and normalizes CVEs into Findings.
                    </p>
                  </div>
                )}

                {adapter === "SEMGREP" && (
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label htmlFor="repoUrl" className="mb-2 block text-sm font-medium text-slate-700">
                        Git Repository URL
                      </label>
                      <input
                        id="repoUrl"
                        type="url"
                        required
                        pattern="https://.*"
                        value={repoUrl}
                        onChange={(e) => setRepoUrl(e.target.value)}
                        placeholder="https://github.com/org/repo"
                        className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                      />
                    </div>
                    <div>
                      <label htmlFor="ruleset" className="mb-2 block text-sm font-medium text-slate-700">
                        Ruleset
                      </label>
                      <input
                        id="ruleset"
                        type="text"
                        value={ruleset}
                        onChange={(e) => setRuleset(e.target.value)}
                        placeholder="p/default"
                        className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                      />
                    </div>
                    <p className="text-xs text-slate-400 sm:col-span-3">
                      Semgrep clones this public repository and scans its source code with the chosen registry ruleset.
                    </p>
                  </div>
                )}

                {adapter === "ZAP" && (
                  <div>
                    <label htmlFor="spiderMinutes" className="mb-2 block text-sm font-medium text-slate-700">
                      Crawl time (minutes)
                    </label>
                    <input
                      id="spiderMinutes"
                      type="number"
                      min={1}
                      max={10}
                      value={spiderMinutes}
                      onChange={(e) => setSpiderMinutes(e.target.value)}
                      className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                    <p className="mt-1.5 text-xs text-slate-400">
                      ZAP crawls the target URL and reports passive security alerts. It does not run active attacks.
                    </p>
                  </div>
                )}

                {adapter === "K6" && (
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label htmlFor="vus" className="mb-2 block text-sm font-medium text-slate-700">Virtual users</label>
                      <input id="vus" type="number" min={1} max={50} value={vus} onChange={(e) => setVus(e.target.value)} className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
                    </div>
                    <div>
                      <label htmlFor="durationSeconds" className="mb-2 block text-sm font-medium text-slate-700">Duration (s)</label>
                      <input id="durationSeconds" type="number" min={5} max={120} value={durationSeconds} onChange={(e) => setDurationSeconds(e.target.value)} className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
                    </div>
                    <div>
                      <label htmlFor="p95Ms" className="mb-2 block text-sm font-medium text-slate-700">p95 budget (ms)</label>
                      <input id="p95Ms" type="number" min={50} max={60000} value={p95Ms} onChange={(e) => setP95Ms(e.target.value)} className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
                    </div>
                    <p className="text-xs text-slate-400 sm:col-span-3">
                      k6 sends GET requests to the target URL and flags slow p95 response times or failed requests. Only load-test sites you own.
                    </p>
                  </div>
                )}

                {selectedTargetObj && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                    Target URL: <span className="font-semibold text-slate-900">{selectedTargetObj.url}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50/70 px-7 py-5">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedProjectId || !selectedTargetId || submitting}
                  className="flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Play size={15} />
                  {submitting ? "Dispatching..." : "Create Test Run"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardPage;

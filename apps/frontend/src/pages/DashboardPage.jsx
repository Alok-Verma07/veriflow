import { useState } from "react";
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

import {
  dashboardStats,
  recentRuns as initialRecentRuns,
} from "../data/mockDashboard";

import { projects as initialProjects } from "../data/mockProjects";

function DashboardPage({ onNavigate }) {
  const [createdRunsCount, setCreatedRunsCount] = useState(0);
  const [nextRunNumber, setNextRunNumber] = useState(1051);
  const [showModal, setShowModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState("");
  const [adapter, setAdapter] = useState("PLAYWRIGHT");

  const [runs, setRuns] = useState(initialRecentRuns);
  const [successMessage, setSuccessMessage] = useState("");

  const activeProjects = initialProjects.filter(
    (project) => project.status === "Active",
  );

  const selectedProjectData = activeProjects.find(
    (project) => project.id === selectedProject,
  );
  const dynamicDashboardStats = dashboardStats.map((stat) => {
    if (stat.type === "runs") {
      return {
        ...stat,
        value: Number(stat.value) + createdRunsCount,
        change:
          createdRunsCount > 0
            ? `+${createdRunsCount} created this session`
            : stat.change,
      };
    }

    return stat;
  });

  function handleCreateRun(event) {
    event.preventDefault();

    if (!selectedProjectData) return;

    const newRun = {
      id: `RUN-${nextRunNumber}`,
      project: selectedProjectData.name,
      target: selectedProjectData.target,
      date: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      }).format(new Date()),
      status: "Queued",
    };
    setNextRunNumber((previous) => previous + 1);
    setCreatedRunsCount((previous) => previous + 1);

    setRuns((previousRuns) => [newRun, ...previousRuns].slice(0, 5));

    setShowModal(false);
    setSelectedProject("");
    setAdapter("PLAYWRIGHT");

    setSuccessMessage(`${newRun.id} has been added to your test runs.`);

    setTimeout(() => {
      setSuccessMessage("");
    }, 3500);
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] p-6 md:p-8 lg:p-10">
      {/* Page Heading */}
      <section className="mb-10 flex flex-wrap items-center justify-between gap-5">
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Overview
          </h2>

          <p className="text-sm leading-6 text-slate-500">
            Monitor your application security and testing activity.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.98]"
        >
          <Plus size={17} />
          New Test Run
        </button>
      </section>

      {/* Statistics */}
      <section className="mb-10">
        <div className="mb-5 space-y-1">
          <h3 className="text-base font-semibold text-slate-800">
            Testing Overview
          </h3>

          <p className="text-sm text-slate-500">
            Summary of your testing activity.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {dynamicDashboardStats.map((stat) => (
            <StatCard key={stat.id} stat={stat} />
          ))}
        </div>
      </section>

      {/* Recent Test Runs */}
      <section>
        <RecentRuns runs={runs} onViewAll={() => onNavigate("Test Runs")} />
      </section>

      {/* Success Notification */}
      {successMessage && (
        <div className="fixed right-6 top-6 z-[60] flex items-center gap-3 rounded-xl border border-green-200 bg-white px-5 py-4 shadow-lg">
          <CheckCircle2 size={20} className="text-green-600" />

          <div>
            <p className="text-sm font-semibold text-slate-900">
              Test run created
            </p>

            <p className="mt-1 text-xs text-slate-500">{successMessage}</p>
          </div>

          <button
            onClick={() => setSuccessMessage("")}
            className="ml-2 text-slate-400 hover:text-slate-700"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* New Test Run Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowModal(false);
            }
          }}
        >
          <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-200 px-7 py-6">
              <div>
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Play size={19} />
                </div>

                <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                  Create Test Run
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Configure a security test for your application.
                </p>
              </div>

              <button
                onClick={() => setShowModal(false)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateRun}>
              <div className="space-y-6 px-7 py-6">
                {/* Project Selection */}
                <div>
                  <label
                    htmlFor="project"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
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
                      value={selectedProject}
                      onChange={(event) =>
                        setSelectedProject(event.target.value)
                      }
                      className="h-11 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    >
                      <option value="">Choose a project</option>

                      {activeProjects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Target URL */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Target URL
                  </label>

                  <div className="flex h-11 items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3">
                    <Globe size={17} className="shrink-0 text-slate-400" />

                    <span className="truncate text-sm text-slate-600">
                      {selectedProjectData
                        ? selectedProjectData.target
                        : "Select a project to view its target URL"}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-slate-400">
                    Target URL is taken from the selected project.
                  </p>
                </div>

                {/* Adapter Selection */}
                <div>
                  <label className="mb-3 block text-sm font-medium text-slate-700">
                    Testing Adapter
                  </label>

                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => setAdapter("PLAYWRIGHT")}
                      className={`rounded-xl border p-4 text-left transition ${
                        adapter === "PLAYWRIGHT"
                          ? "border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-100"
                          : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-900">
                          Playwright
                        </span>

                        {adapter === "PLAYWRIGHT" && (
                          <CheckCircle2 size={17} className="text-indigo-600" />
                        )}
                      </div>

                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        Web application testing
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAdapter("TRIVY")}
                      className={`rounded-xl border p-4 text-left transition ${
                        adapter === "TRIVY"
                          ? "border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-100"
                          : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-900">
                          Trivy
                        </span>

                        {adapter === "TRIVY" && (
                          <CheckCircle2 size={17} className="text-indigo-600" />
                        )}
                      </div>

                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        Vulnerability scanning
                      </p>
                    </button>
                  </div>
                </div>

                {/* Configuration Summary */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Configuration Summary
                  </p>

                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="text-slate-500">Project</span>

                    <span className="font-medium text-slate-800">
                      {selectedProjectData?.name || "Not selected"}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="text-slate-500">Adapter</span>

                    <span className="font-medium text-slate-800">
                      {adapter}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="text-slate-500">Initial status</span>

                    <span className="font-medium text-amber-600">Queued</span>
                  </div>
                </div>
              </div>

              {/* Footer */}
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
                  disabled={!selectedProject}
                  className="flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Play size={15} />
                  Create Test Run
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

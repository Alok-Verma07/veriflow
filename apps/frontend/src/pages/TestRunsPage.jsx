import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Eye,
  Clock3,
  CheckCircle2,
  LoaderCircle,
  XCircle,
  X,
  Ban,
} from "lucide-react";
import { api } from "../lib/api";

const statusStyles = {
  QUEUED: "bg-slate-100 text-slate-700",
  RUNNING: "bg-blue-50 text-blue-700",
  SUCCEEDED: "bg-green-50 text-green-700",
  FAILED: "bg-red-50 text-red-700",
  CANCELLED: "bg-amber-50 text-amber-700",
};

const statusLabels = {
  QUEUED: "Queued",
  RUNNING: "Running",
  SUCCEEDED: "Succeeded",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};

function formatDate(date) {
  if (!date) return "—";
  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function TestRunsPage() {
  const [runs, setRuns] = useState([]);
  const [projectMap, setProjectMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [adapterFilter, setAdapterFilter] = useState("All");
  const [selectedRun, setSelectedRun] = useState(null);

  const loadRuns = useCallback(async () => {
    try {
      const [runRes, projRes] = await Promise.all([
        api.listRuns({ limit: 100 }),
        api.listProjects(),
      ]);
      setRuns(runRes.runs || []);
      const map = {};
      (projRes.projects || []).forEach((p) => {
        map[p.id] = p.name;
      });
      setProjectMap(map);
    } catch (err) {
      console.error("Failed to load test runs:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  // Live poll every 2 seconds whenever any run is QUEUED or RUNNING
  useEffect(() => {
    const hasActive = runs.some((r) => r.status === "QUEUED" || r.status === "RUNNING");
    if (!hasActive) return;
    const timer = setInterval(loadRuns, 2000);
    return () => clearInterval(timer);
  }, [runs, loadRuns]);

  async function handleInspectRun(run) {
    setSelectedRun({ ...run, findings: run.findings || [] });
    try {
      const full = await api.getRun(run.id);
      setSelectedRun(full.run);
    } catch (err) {
      console.error("Failed to fetch run details:", err);
    }
  }

  async function handleCancelRun(runId) {
    try {
      await api.cancelRun(runId);
      await loadRuns();
      if (selectedRun?.id === runId) {
        const updated = await api.getRun(runId);
        setSelectedRun(updated.run);
      }
    } catch (err) {
      console.error("Cancel failed:", err);
    }
  }

  const totalRuns = runs.length;
  const successfulRuns = runs.filter((run) => run.status === "SUCCEEDED").length;
  const activeRuns = runs.filter(
    (run) => run.status === "RUNNING" || run.status === "QUEUED",
  ).length;
  const failedRuns = runs.filter((run) => run.status === "FAILED").length;

  const filteredRuns = runs.filter((run) => {
    const projName = projectMap[run.projectId] || run.projectId;
    const matchesSearch =
      run.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      run.targetUrl.toLowerCase().includes(searchTerm.toLowerCase()) ||
      projName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "All" || run.status === statusFilter;
    const matchesAdapter = adapterFilter === "All" || run.adapterType === adapterFilter;

    return matchesSearch && matchesStatus && matchesAdapter;
  });

  const summaryCards = [
    {
      title: "Total Runs",
      value: totalRuns,
      description: "All recorded executions",
      icon: Clock3,
      iconStyle: "bg-blue-50 text-blue-600",
    },
    {
      title: "Successful",
      value: successfulRuns,
      description: "Completed successfully",
      icon: CheckCircle2,
      iconStyle: "bg-green-50 text-green-600",
    },
    {
      title: "In Progress",
      value: activeRuns,
      description: "Queued or currently running",
      icon: LoaderCircle,
      iconStyle: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Failed",
      value: failedRuns,
      description: "Execution failures",
      icon: XCircle,
      iconStyle: "bg-red-50 text-red-600",
    },
  ];

  return (
    <div className="space-y-7 p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Test Runs</h1>
        <p className="mt-1 text-sm text-slate-500">
          Monitor live BullMQ worker executions and inspect detailed scan reports.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-600">{card.title}</p>
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${card.iconStyle}`}>
                  <Icon size={19} strokeWidth={1.8} />
                </div>
              </div>
              <h2 className="mt-5 text-3xl font-semibold tracking-tight text-slate-900">{card.value}</h2>
              <p className="mt-1 text-sm text-slate-500">{card.description}</p>
            </div>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-4 border-b border-slate-200 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Execution History</h2>
            <p className="mt-1 text-sm text-slate-500">
              {loading ? "Loading runs from MongoDB..." : "Auto-refreshing active runs every 2 seconds."}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search size={17} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search runs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-52"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600 outline-none focus:border-blue-400"
            >
              <option value="All">All Statuses</option>
              <option value="QUEUED">Queued</option>
              <option value="RUNNING">Running</option>
              <option value="SUCCEEDED">Succeeded</option>
              <option value="FAILED">Failed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            <select
              value={adapterFilter}
              onChange={(e) => setAdapterFilter(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600 outline-none focus:border-blue-400"
            >
              <option value="All">All Adapters</option>
              <option value="PLAYWRIGHT">Playwright</option>
              <option value="TRIVY">Trivy</option>
              <option value="SEMGREP">Semgrep</option>
              <option value="ZAP">OWASP ZAP</option>
              <option value="K6">k6</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200">
                {["Run ID", "Project", "Target", "Adapter", "Status", "Started At", "Actions"].map((h) => (
                  <th key={h} className="px-5 py-3.5 text-xs font-semibold tracking-wide text-slate-500">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredRuns.length > 0 ? (
                filteredRuns.map((run) => (
                  <tr key={run.id} className="transition-colors hover:bg-slate-50">
                    <td className="px-5 py-4 font-mono text-xs font-medium text-slate-900">{run.id}</td>
                    <td className="px-5 py-4 text-sm text-slate-700">
                      {projectMap[run.projectId] || run.projectId}
                    </td>
                    <td className="max-w-[220px] truncate px-5 py-4 text-sm text-slate-600">{run.targetUrl}</td>
                    <td className="px-5 py-4">
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                        {run.adapterType}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[run.status]}`}>
                        {statusLabels[run.status] || run.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-500">{formatDate(run.startedAt)}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleInspectRun(run)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-blue-600 transition hover:bg-blue-50"
                        >
                          <Eye size={15} />
                          View
                        </button>
                        {(run.status === "QUEUED" || run.status === "RUNNING") && (
                          <button
                            onClick={() => handleCancelRun(run.id)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-amber-700 transition hover:bg-amber-50"
                          >
                            <Ban size={14} />
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="px-5 py-12 text-center text-sm text-slate-500">
                    {loading ? "Loading test runs..." : "No test runs found. Launch a run from Overview!"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-200 px-5 py-3.5">
          <p className="text-xs text-slate-500">
            Showing {filteredRuns.length} of {totalRuns} test runs
          </p>
        </div>
      </div>

      {/* Run Details Modal */}
      {selectedRun && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 p-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Run Details</h2>
                <p className="mt-1 font-mono text-xs text-slate-500">{selectedRun.id}</p>
              </div>
              <button
                onClick={() => setSelectedRun(null)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-6 p-6">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-slate-500">Project</p>
                  <p className="mt-1 text-sm font-medium text-slate-900">
                    {projectMap[selectedRun.projectId] || selectedRun.projectId}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Adapter</p>
                  <p className="mt-1 text-sm font-medium text-slate-900">{selectedRun.adapterType}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Status</p>
                  <span
                    className={`mt-1 inline-block rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[selectedRun.status]}`}
                  >
                    {statusLabels[selectedRun.status] || selectedRun.status}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Attempt Count</p>
                  <p className="mt-1 text-sm font-medium text-slate-900">{selectedRun.attemptCount ?? 0}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Started At</p>
                  <p className="mt-1 text-sm text-slate-900">{formatDate(selectedRun.startedAt)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Finished At</p>
                  <p className="mt-1 text-sm text-slate-900">
                    {formatDate(selectedRun.finishedAt || selectedRun.completedAt)}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">Target URL</p>
                <p className="mt-1 break-all text-sm text-slate-900">{selectedRun.targetUrl}</p>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Findings ({selectedRun.findings?.length || 0})
                </h3>

                {selectedRun.findings?.length > 0 ? (
                  <div className="mt-3 space-y-3">
                    {selectedRun.findings.map((finding, index) => (
                      <div key={index} className="rounded-lg border border-slate-200 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-medium text-slate-900">{finding.title}</p>
                          <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700">
                            {finding.severity}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-slate-500">
                          {finding.category} · {finding.toolName || selectedRun.adapterType}
                        </p>
                        {finding.evidence && (
                          <div className="mt-3">
                            <p className="text-xs font-semibold text-slate-700">Evidence</p>
                            <p className="mt-1 text-sm text-slate-600">{finding.evidence}</p>
                          </div>
                        )}
                        {finding.remediation && (
                          <div className="mt-3">
                            <p className="text-xs font-semibold text-slate-700">Remediation</p>
                            <p className="mt-1 text-sm text-slate-600">{finding.remediation}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                    No security findings recorded for this run.
                  </p>
                )}
              </div>

              {(selectedRun.error?.message || selectedRun.errorMessage) && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                  <p className="text-sm font-semibold text-red-800">Execution Error</p>
                  <p className="mt-1 text-sm text-red-700">
                    {selectedRun.error?.message || selectedRun.errorMessage}
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end border-t border-slate-200 p-5">
              <button
                onClick={() => setSelectedRun(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TestRunsPage;

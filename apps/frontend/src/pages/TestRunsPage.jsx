import { useState } from "react";
import {
  Search,
  Eye,
  Clock3,
  CheckCircle2,
  LoaderCircle,
  XCircle,
  X,
} from "lucide-react";

import { initialTestRuns } from "../data/mockTestRuns";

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
  });
}

function TestRunsPage() {
  const [runs] = useState(initialTestRuns);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [adapterFilter, setAdapterFilter] = useState("All");
  const [selectedRun, setSelectedRun] = useState(null);

  // Summary calculations
  const totalRuns = runs.length;

  const successfulRuns = runs.filter(
    (run) => run.status === "SUCCEEDED",
  ).length;

  const activeRuns = runs.filter(
    (run) => run.status === "RUNNING" || run.status === "QUEUED",
  ).length;

  const failedRuns = runs.filter((run) => run.status === "FAILED").length;

  // Search and filters
  const filteredRuns = runs.filter((run) => {
    const matchesSearch =
      run.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      run.targetUrl.toLowerCase().includes(searchTerm.toLowerCase()) ||
      run.projectId.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "All" || run.status === statusFilter;

    const matchesAdapter =
      adapterFilter === "All" || run.adapterType === adapterFilter;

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
      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Test Runs
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Monitor and review security test executions across your projects.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-600">
                  {card.title}
                </p>

                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-lg ${card.iconStyle}`}
                >
                  <Icon size={19} strokeWidth={1.8} />
                </div>
              </div>

              <h2 className="mt-5 text-3xl font-semibold tracking-tight text-slate-900">
                {card.value}
              </h2>

              <p className="mt-1 text-sm text-slate-500">{card.description}</p>
            </div>
          );
        })}
      </div>

      {/* Runs Table Section */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {/* Search and Filters */}
        <div className="flex flex-col gap-4 border-b border-slate-200 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Execution History
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              View and inspect previous test executions.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            {/* Search */}
            <div className="relative">
              <Search
                size={17}
                className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                placeholder="Search runs..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-52"
              />
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600 outline-none focus:border-blue-400"
            >
              <option value="All">All Statuses</option>
              <option value="QUEUED">Queued</option>
              <option value="RUNNING">Running</option>
              <option value="SUCCEEDED">Succeeded</option>
              <option value="FAILED">Failed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            {/* Adapter Filter */}
            <select
              value={adapterFilter}
              onChange={(event) => setAdapterFilter(event.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600 outline-none focus:border-blue-400"
            >
              <option value="All">All Adapters</option>
              <option value="PLAYWRIGHT">Playwright</option>
              <option value="TRIVY">Trivy</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200">
                {[
                  "Run ID",
                  "Project",
                  "Target",
                  "Adapter",
                  "Status",
                  "Started At",
                  "Actions",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-5 py-3.5 text-xs font-semibold tracking-wide text-slate-500"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredRuns.length > 0 ? (
                filteredRuns.map((run) => (
                  <tr
                    key={run.id}
                    className="transition-colors hover:bg-slate-50"
                  >
                    <td className="px-5 py-4 text-sm font-medium text-slate-900">
                      {run.id}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {run.projectId}
                    </td>

                    <td className="max-w-[220px] truncate px-5 py-4 text-sm text-slate-600">
                      {run.targetUrl}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                        {run.adapterType}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[run.status]}`}
                      >
                        {statusLabels[run.status]}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-500">
                      {formatDate(run.startedAt)}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => setSelectedRun(run)}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-blue-600 transition hover:bg-blue-50"
                      >
                        <Eye size={15} />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan="7"
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    No test runs match your search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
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
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 p-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Run Details
                </h2>
                <p className="mt-1 text-sm text-slate-500">{selectedRun.id}</p>
              </div>

              <button
                onClick={() => setSelectedRun(null)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={19} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="space-y-6 p-6">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Project ID
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-900">
                    {selectedRun.projectId}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500">Adapter</p>
                  <p className="mt-1 text-sm font-medium text-slate-900">
                    {selectedRun.adapterType}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500">Status</p>
                  <span
                    className={`mt-1 inline-block rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[selectedRun.status]}`}
                  >
                    {statusLabels[selectedRun.status]}
                  </span>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Attempt Count
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-900">
                    {selectedRun.attemptCount}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Started At
                  </p>
                  <p className="mt-1 text-sm text-slate-900">
                    {formatDate(selectedRun.startedAt)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Completed At
                  </p>
                  <p className="mt-1 text-sm text-slate-900">
                    {formatDate(selectedRun.completedAt)}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">Target URL</p>
                <p className="mt-1 break-all text-sm text-slate-900">
                  {selectedRun.targetUrl}
                </p>
              </div>

              {/* Findings */}
              <div className="border-t border-slate-200 pt-5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Findings ({selectedRun.findings.length})
                </h3>

                {selectedRun.findings.length > 0 ? (
                  <div className="mt-3 space-y-3">
                    {selectedRun.findings.map((finding, index) => (
                      <div
                        key={index}
                        className="rounded-lg border border-slate-200 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-medium text-slate-900">
                            {finding.title}
                          </p>

                          <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700">
                            {finding.severity}
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-slate-500">
                          {finding.category} · {finding.toolName}
                        </p>

                        <div className="mt-4">
                          <p className="text-xs font-semibold text-slate-700">
                            Evidence
                          </p>
                          <p className="mt-1 text-sm text-slate-600">
                            {finding.evidence}
                          </p>
                        </div>

                        <div className="mt-3">
                          <p className="text-xs font-semibold text-slate-700">
                            Remediation
                          </p>
                          <p className="mt-1 text-sm text-slate-600">
                            {finding.remediation}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                    No findings recorded for this run.
                  </p>
                )}
              </div>

              {/* Error Message */}
              {selectedRun.errorMessage && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                  <p className="text-sm font-semibold text-red-800">
                    Execution Error
                  </p>
                  <p className="mt-1 text-sm text-red-700">
                    {selectedRun.errorMessage}
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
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

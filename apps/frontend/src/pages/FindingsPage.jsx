import { useMemo, useState } from "react";
import { Search, Eye, ShieldAlert, AlertTriangle, Info, X } from "lucide-react";

import { initialTestRuns } from "../data/mockTestRuns";

const severityStyles = {
  CRITICAL: "bg-red-100 text-red-700",
  HIGH: "bg-orange-100 text-orange-700",
  MEDIUM: "bg-amber-100 text-amber-700",
  LOW: "bg-blue-100 text-blue-700",
  INFO: "bg-slate-100 text-slate-700",
};

const severityOrder = {
  CRITICAL: 1,
  HIGH: 2,
  MEDIUM: 3,
  LOW: 4,
  INFO: 5,
};

function FindingsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [selectedFinding, setSelectedFinding] = useState(null);

  // Extract findings from the test runs.
  const findings = useMemo(() => {
    const extractedFindings = [];

    initialTestRuns.forEach((run) => {
      run.findings.forEach((finding) => {
        extractedFindings.push({
          ...finding,
          id: `FND-${String(extractedFindings.length + 1).padStart(3, "0")}`,
          runId: run.id,
          projectId: run.projectId,
          targetUrl: run.targetUrl,
        });
      });
    });

    return extractedFindings.sort(
      (a, b) => severityOrder[a.severity] - severityOrder[b.severity],
    );
  }, []);

  // Summary calculations
  const totalFindings = findings.length;

  const criticalCount = findings.filter(
    (finding) => finding.severity === "CRITICAL",
  ).length;

  const highCount = findings.filter(
    (finding) => finding.severity === "HIGH",
  ).length;

  const mediumCount = findings.filter(
    (finding) => finding.severity === "MEDIUM",
  ).length;

  // const lowCount = findings.filter(
  //   (finding) => finding.severity === "LOW" || finding.severity === "INFO",
  // ).length;

  // Search and severity filter
  const filteredFindings = findings.filter((finding) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      finding.id.toLowerCase().includes(search) ||
      finding.title.toLowerCase().includes(search) ||
      finding.category.toLowerCase().includes(search) ||
      finding.toolName.toLowerCase().includes(search) ||
      finding.projectId.toLowerCase().includes(search);

    const matchesSeverity =
      severityFilter === "All" || finding.severity === severityFilter;

    return matchesSearch && matchesSeverity;
  });

  const summaryCards = [
    {
      title: "Total Findings",
      value: totalFindings,
      description: "Issues detected across scans",
      icon: ShieldAlert,
      iconStyle: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Critical",
      value: criticalCount,
      description: "Require immediate attention",
      icon: AlertTriangle,
      iconStyle: "bg-red-50 text-red-600",
    },
    {
      title: "High",
      value: highCount,
      description: "High-priority security issues",
      icon: AlertTriangle,
      iconStyle: "bg-orange-50 text-orange-600",
    },
    {
      title: "Medium",
      value: mediumCount,
      description: "Issues requiring review",
      icon: Info,
      iconStyle: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <div className="space-y-7 p-8">
      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Findings
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Review security vulnerabilities and remediation recommendations.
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

      {/* Findings Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {/* Search and Filters */}
        <div className="flex flex-col gap-4 border-b border-slate-200 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Security Findings
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Inspect detected issues and their recommended remediation.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                placeholder="Search findings..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-60"
              />
            </div>

            <select
              value={severityFilter}
              onChange={(event) => setSeverityFilter(event.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600 outline-none focus:border-blue-400"
            >
              <option value="All">All Severities</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
              <option value="INFO">Info</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left">
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200">
                {[
                  "Finding",
                  "Severity",
                  "Category",
                  "Project",
                  "Run ID",
                  "Tool",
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
              {filteredFindings.length > 0 ? (
                filteredFindings.map((finding) => (
                  <tr
                    key={finding.id}
                    className="transition-colors hover:bg-slate-50"
                  >
                    <td className="max-w-[240px] px-5 py-4">
                      <p className="text-sm font-medium text-slate-900">
                        {finding.title}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {finding.id}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${severityStyles[finding.severity]}`}
                      >
                        {finding.severity}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {finding.category}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {finding.projectId}
                    </td>

                    <td className="px-5 py-4 text-sm font-medium text-slate-700">
                      {finding.runId}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                        {finding.toolName}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => setSelectedFinding(finding)}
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
                    No findings match your search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 px-5 py-3.5">
          <p className="text-xs text-slate-500">
            Showing {filteredFindings.length} of {totalFindings} findings
          </p>
        </div>
      </div>

      {/* Finding Details Modal */}
      {selectedFinding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 p-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Finding Details
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {selectedFinding.id}
                </p>
              </div>

              <button
                onClick={() => setSelectedFinding(null)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={19} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="space-y-6 p-6">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-base font-semibold text-slate-900">
                    {selectedFinding.title}
                  </h3>

                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${severityStyles[selectedFinding.severity]}`}
                  >
                    {selectedFinding.severity}
                  </span>
                </div>

                <p className="mt-2 text-sm text-slate-500">
                  {selectedFinding.category} · {selectedFinding.toolName}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Project ID
                  </p>

                  <p className="mt-1 text-sm font-medium text-slate-900">
                    {selectedFinding.projectId}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500">Test Run</p>

                  <p className="mt-1 text-sm font-medium text-slate-900">
                    {selectedFinding.runId}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Detection Tool
                  </p>

                  <p className="mt-1 text-sm text-slate-900">
                    {selectedFinding.toolName}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Target URL
                  </p>

                  <p className="mt-1 break-all text-sm text-slate-900">
                    {selectedFinding.targetUrl}
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Evidence
                </h3>

                <p className="mt-2 rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                  {selectedFinding.evidence}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Recommended Remediation
                </h3>

                <p className="mt-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm leading-6 text-green-800">
                  {selectedFinding.remediation}
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end border-t border-slate-200 p-5">
              <button
                onClick={() => setSelectedFinding(null)}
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

export default FindingsPage;

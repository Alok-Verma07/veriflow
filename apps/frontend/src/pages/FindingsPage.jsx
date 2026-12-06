import { useEffect, useState } from "react";
import { Search, Eye, ShieldAlert, AlertTriangle, Info, X } from "lucide-react";
import { api } from "../lib/api";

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
  const [findings, setFindings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [selectedFinding, setSelectedFinding] = useState(null);

  useEffect(() => {
    async function loadAllFindings() {
      try {
        const [runRes, projRes] = await Promise.all([
          api.listRuns({ limit: 30 }),
          api.listProjects(),
        ]);
        const projectMap = {};
        (projRes.projects || []).forEach((p) => {
          projectMap[p.id] = p.name;
        });

        const runs = runRes.runs || [];
        const fullRuns = await Promise.all(
          runs.map((r) => api.getRun(r.id).then((res) => res.run).catch(() => r)),
        );

        const extracted = [];
        fullRuns.forEach((run) => {
          (run.findings || []).forEach((finding) => {
            extracted.push({
              ...finding,
              id: `FND-${String(extracted.length + 1).padStart(3, "0")}`,
              runId: run.id,
              projectId: projectMap[run.projectId] || run.projectId,
              targetUrl: run.targetUrl,
              toolName: finding.toolName || run.adapterType,
            });
          });
        });

        extracted.sort(
          (a, b) => (severityOrder[a.severity] || 9) - (severityOrder[b.severity] || 9),
        );
        setFindings(extracted);
      } catch (err) {
        console.error("Failed to load findings:", err);
      } finally {
        setLoading(false);
      }
    }

    loadAllFindings();
  }, []);

  const totalFindings = findings.length;
  const criticalCount = findings.filter((f) => f.severity === "CRITICAL").length;
  const highCount = findings.filter((f) => f.severity === "HIGH").length;
  const mediumCount = findings.filter((f) => f.severity === "MEDIUM").length;

  const filteredFindings = findings.filter((finding) => {
    const search = searchTerm.toLowerCase();
    const matchesSearch =
      finding.id.toLowerCase().includes(search) ||
      (finding.title || "").toLowerCase().includes(search) ||
      (finding.category || "").toLowerCase().includes(search) ||
      (finding.toolName || "").toLowerCase().includes(search) ||
      (finding.projectId || "").toLowerCase().includes(search);

    const matchesSeverity = severityFilter === "All" || finding.severity === severityFilter;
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
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Findings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Review security vulnerabilities and remediation recommendations from executed scans.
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
            <h2 className="text-base font-semibold text-slate-900">Security Findings</h2>
            <p className="mt-1 text-sm text-slate-500">
              {loading ? "Aggregating findings from MongoDB..." : "Inspect detected issues and remediation steps."}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search size={17} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search findings..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-60"
              />
            </div>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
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

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left">
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200">
                {["Finding", "Severity", "Category", "Project", "Run ID", "Tool", "Actions"].map((h) => (
                  <th key={h} className="px-5 py-3.5 text-xs font-semibold tracking-wide text-slate-500">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredFindings.length > 0 ? (
                filteredFindings.map((finding) => (
                  <tr key={finding.id} className="transition-colors hover:bg-slate-50">
                    <td className="max-w-[240px] px-5 py-4">
                      <p className="text-sm font-medium text-slate-900">{finding.title}</p>
                      <p className="mt-1 text-xs text-slate-500">{finding.id}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${severityStyles[finding.severity] || severityStyles.INFO}`}
                      >
                        {finding.severity}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">{finding.category || "Security"}</td>
                    <td className="px-5 py-4 text-sm text-slate-600">{finding.projectId}</td>
                    <td className="px-5 py-4 font-mono text-xs font-medium text-slate-700">{finding.runId}</td>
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
                  <td colSpan="7" className="px-5 py-12 text-center text-sm text-slate-500">
                    {loading ? "Loading findings..." : "No findings recorded across current runs."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-200 px-5 py-3.5">
          <p className="text-xs text-slate-500">
            Showing {filteredFindings.length} of {totalFindings} findings
          </p>
        </div>
      </div>

      {selectedFinding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 p-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Finding Details</h2>
                <p className="mt-1 text-sm text-slate-500">{selectedFinding.id}</p>
              </div>
              <button
                onClick={() => setSelectedFinding(null)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-base font-semibold text-slate-900">{selectedFinding.title}</h3>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${severityStyles[selectedFinding.severity] || severityStyles.INFO}`}
                >
                  {selectedFinding.severity}
                </span>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">Target URL</p>
                <p className="mt-1 break-all text-sm text-slate-900">{selectedFinding.targetUrl}</p>
              </div>

              {selectedFinding.evidence && (
                <div>
                  <p className="text-xs font-semibold text-slate-700">Evidence</p>
                  <p className="mt-1 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                    {selectedFinding.evidence}
                  </p>
                </div>
              )}

              {selectedFinding.remediation && (
                <div>
                  <p className="text-xs font-semibold text-slate-700">Remediation</p>
                  <p className="mt-1 rounded-lg bg-green-50 p-3 text-sm text-green-900">
                    {selectedFinding.remediation}
                  </p>
                </div>
              )}
            </div>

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

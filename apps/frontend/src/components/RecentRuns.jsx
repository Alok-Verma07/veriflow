import { useEffect, useState } from "react";
import { ArrowUpRight, X } from "lucide-react";

const statusStyles = {
  Completed: "bg-green-50 text-green-700 border-green-200",
  Failed: "bg-red-50 text-red-700 border-red-200",
  Running: "bg-blue-50 text-blue-700 border-blue-200",
  Queued: "bg-amber-50 text-amber-700 border-amber-200",
};

function RecentRuns({ runs, onViewAll }) {
  const [selectedRun, setSelectedRun] = useState(null);

  useEffect(() => {
    if (!selectedRun) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setSelectedRun(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedRun]);

  return (
    <>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Recent Test Runs
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Latest security testing activity.
            </p>
          </div>

          <button
            onClick={onViewAll}
            className="text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-800"
          >
            View all runs →
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200">
                {[
                  "Run ID",
                  "Project",
                  "Target",
                  "Date",
                  "Status",
                  "Action",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {runs.map((run) => (
                <tr
                  key={run.id}
                  className="transition-colors hover:bg-slate-50"
                >
                  <td className="whitespace-nowrap px-6 py-5 text-sm font-medium text-slate-700">
                    {run.id}
                  </td>

                  <td className="whitespace-nowrap px-6 py-5 text-sm font-medium text-slate-800">
                    {run.project}
                  </td>

                  <td className="whitespace-nowrap px-6 py-5 text-sm text-slate-500">
                    {run.target}
                  </td>

                  <td className="whitespace-nowrap px-6 py-5 text-sm text-slate-500">
                    {run.date}
                  </td>

                  <td className="whitespace-nowrap px-6 py-5">
                    <span
                      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${
                        statusStyles[run.status] ||
                        "bg-slate-50 text-slate-600 border-slate-200"
                      }`}
                    >
                      {run.status}
                    </span>
                  </td>

                  <td className="px-6 py-5">
                    <button
                      type="button"
                      onClick={() => setSelectedRun(run)}
                      aria-label={`View ${run.id}`}
                      className="rounded-md p-2 text-slate-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
                    >
                      <ArrowUpRight size={17} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Run Details Modal */}
      {selectedRun && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedRun(null);
            }
          }}
        >
          <div className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Run Details
                </h2>
                <p className="mt-1 text-sm text-slate-500">{selectedRun.id}</p>
              </div>

              <button
                onClick={() => setSelectedRun(null)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X size={19} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="space-y-5 p-6">
              <div>
                <p className="text-xs font-medium text-slate-500">Project</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {selectedRun.project}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">Target URL</p>
                <p className="mt-1 break-all text-sm text-slate-900">
                  {selectedRun.target}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">Date</p>
                <p className="mt-1 text-sm text-slate-900">
                  {selectedRun.date}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">Status</p>
                <span
                  className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-medium ${
                    statusStyles[selectedRun.status] ||
                    "bg-slate-50 text-slate-600 border-slate-200"
                  }`}
                >
                  {selectedRun.status}
                </span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end border-t border-slate-200 px-6 py-4">
              <button
                onClick={() => setSelectedRun(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default RecentRuns;

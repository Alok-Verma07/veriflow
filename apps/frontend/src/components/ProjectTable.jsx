import { useState } from "react";
import {
  MoreHorizontal,
  ExternalLink,
  Eye,
  Pencil,
  Power,
  Trash2,
} from "lucide-react";

const statusStyles = {
  Active: "bg-green-50 text-green-700 border-green-200",
  Inactive: "bg-slate-100 text-slate-600 border-slate-200",
};

const environmentStyles = {
  Production: "bg-blue-50 text-blue-700",
  Staging: "bg-amber-50 text-amber-700",
  Development: "bg-slate-100 text-slate-600",
};

function ProjectTable({ projects, onView, onEdit, onToggleStatus, onDelete }) {
  const [openMenu, setOpenMenu] = useState(null);

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      {/* Table Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            All Projects
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Manage your registered applications.
          </p>
        </div>

        <span className="text-sm text-slate-500">
          {projects.length} projects
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50">
            <tr className="border-b border-slate-200">
              {[
                "Project",
                "Target URL",
                "Environment",
                "Last Scan",
                "Status",
                "Actions",
              ].map((heading) => (
                <th
                  key={heading}
                  className="whitespace-nowrap px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {projects.map((project) => (
              <tr
                key={project.id}
                className="transition-colors hover:bg-slate-50"
              >
                {/* Project */}
                <td className="whitespace-nowrap px-6 py-5">
                  <p className="text-sm font-medium text-slate-800">
                    {project.name}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">{project.id}</p>
                </td>

                {/* Target URL */}
                <td className="whitespace-nowrap px-6 py-5">
                  <a
                    href={project.target}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-slate-600 hover:text-indigo-600"
                  >
                    {project.target}
                    <ExternalLink size={13} />
                  </a>
                </td>

                {/* Environment */}
                <td className="whitespace-nowrap px-6 py-5">
                  <span
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                      environmentStyles[project.environment]
                    }`}
                  >
                    {project.environment}
                  </span>
                </td>

                {/* Last Scan */}
                <td className="whitespace-nowrap px-6 py-5 text-sm text-slate-500">
                  {project.lastScan}
                </td>

                {/* Status */}
                <td className="whitespace-nowrap px-6 py-5">
                  <span
                    className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${
                      statusStyles[project.status]
                    }`}
                  >
                    {project.status}
                  </span>
                </td>

                {/* Actions */}
                <td className="relative whitespace-nowrap px-6 py-5">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenu(openMenu === project.id ? null : project.id)
                    }
                    aria-label={`Actions for ${project.name}`}
                    aria-expanded={openMenu === project.id}
                    className="rounded-md p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                  >
                    <MoreHorizontal size={18} />
                  </button>

                  {openMenu === project.id && (
                    <div className="absolute right-10 top-12 z-30 w-48 rounded-lg border border-slate-200 bg-white py-2 shadow-lg">
                      <button
                        onClick={() => {
                          onView(project);
                          setOpenMenu(null);
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-slate-600 hover:bg-slate-50"
                      >
                        <Eye size={16} />
                        View Details
                      </button>

                      <button
                        onClick={() => {
                          onEdit(project);
                          setOpenMenu(null);
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-slate-600 hover:bg-slate-50"
                      >
                        <Pencil size={16} />
                        Edit Project
                      </button>

                      <button
                        onClick={() => {
                          onToggleStatus(project);
                          setOpenMenu(null);
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-slate-600 hover:bg-slate-50"
                      >
                        <Power size={16} />
                        {project.status === "Active"
                          ? "Deactivate"
                          : "Activate"}
                      </button>

                      <div className="my-1 border-t border-slate-100" />

                      <button
                        onClick={() => {
                          onDelete(project);
                          setOpenMenu(null);
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={16} />
                        Delete Project
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default ProjectTable;

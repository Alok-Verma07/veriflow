import { useState } from "react";
import {
  Plus,
  Search,
  SlidersHorizontal,
  X,
  ChevronDown,
  ExternalLink,
  Globe2,
  CalendarDays,
  Layers3,
  Fingerprint,
  Pencil,
  ShieldCheck,
} from "lucide-react";

import StatCard from "../components/StatCard";
import ProjectTable from "../components/ProjectTable";

import {
  projectStats as initialStats,
  projects as initialProjects,
} from "../data/mockProjects";

function ProjectsPage() {
  const [projects, setProjects] = useState(initialProjects);

  const [searchTerm, setSearchTerm] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const [statusFilter, setStatusFilter] = useState("All");
  const [environmentFilter, setEnvironmentFilter] = useState("All");

  const [modalMode, setModalMode] = useState("add");
  const [selectedProject, setSelectedProject] = useState(null);

  const [showDetails, setShowDetails] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    target: "",
    environment: "Development",
  });

  const [error, setError] = useState("");

  // Dynamic Statistics
  const activeCount = projects.filter(
    (project) => project.status === "Active",
  ).length;

  const inactiveCount = projects.filter(
    (project) => project.status === "Inactive",
  ).length;

  const dynamicStats = initialStats.map((stat) => {
    if (stat.type === "projects") {
      return { ...stat, value: projects.length };
    }

    if (stat.type === "runs") {
      return { ...stat, value: activeCount };
    }

    if (stat.type === "inactive") {
      return { ...stat, value: inactiveCount };
    }

    return stat;
  });

  // Search and Filters
  const filteredProjects = projects.filter((project) => {
    const search = searchTerm.toLowerCase().trim();

    const matchesSearch =
      project.name.toLowerCase().includes(search) ||
      project.id.toLowerCase().includes(search) ||
      project.target.toLowerCase().includes(search);

    const matchesStatus =
      statusFilter === "All" || project.status === statusFilter;

    const matchesEnvironment =
      environmentFilter === "All" || project.environment === environmentFilter;

    return matchesSearch && matchesStatus && matchesEnvironment;
  });

  // Form Input
  function handleChange(e) {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  // Open Add Modal
  function openAddModal() {
    setModalMode("add");
    setSelectedProject(null);

    setFormData({
      name: "",
      target: "",
      environment: "Development",
    });

    setError("");
    setShowModal(true);
  }

  // Open Edit Modal
  function openEditModal(project) {
    setModalMode("edit");
    setSelectedProject(project);

    setFormData({
      name: project.name,
      target: project.target,
      environment: project.environment,
    });

    setError("");
    setShowModal(true);
  }

  // Create or Update Project
  function handleSubmit(e) {
    e.preventDefault();

    const projectName = formData.name.trim();
    const targetUrl = formData.target.trim();

    if (!projectName || !targetUrl) {
      setError("Please fill in all required fields.");
      return;
    }

    try {
      const parsedUrl = new URL(targetUrl);

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        setError("Please enter a valid HTTP or HTTPS URL.");
        return;
      }
    } catch {
      setError("Please enter a valid URL, including https://.");
      return;
    }

    if (modalMode === "add") {
      const nextNumber =
        Math.max(
          0,
          ...projects.map(
            (project) => Number(project.id.replace("PRJ-", "")) || 0,
          ),
        ) + 1;

      const newProject = {
        id: `PRJ-${String(nextNumber).padStart(3, "0")}`,
        name: projectName,
        target: targetUrl,
        environment: formData.environment,
        lastScan: "Never",
        status: "Active",
      };

      setProjects((prev) => [newProject, ...prev]);
    } else {
      setProjects((prev) =>
        prev.map((project) =>
          project.id === selectedProject.id
            ? {
                ...project,
                name: projectName,
                target: targetUrl,
                environment: formData.environment,
              }
            : project,
        ),
      );
    }

    closeModal();
  }

  // Close Form Modal
  function closeModal() {
    setShowModal(false);
    setError("");
    setSelectedProject(null);
  }

  // View Project Details
  function handleView(project) {
    setSelectedProject(project);
    setShowDetails(true);
  }

  // Activate / Deactivate
  function handleToggleStatus(project) {
    setProjects((prev) =>
      prev.map((item) =>
        item.id === project.id
          ? {
              ...item,
              status: item.status === "Active" ? "Inactive" : "Active",
            }
          : item,
      ),
    );
  }

  // Delete Project
  function handleDelete() {
    if (!projectToDelete) return;

    setProjects((prev) =>
      prev.filter((project) => project.id !== projectToDelete.id),
    );

    setProjectToDelete(null);
  }

  // Reset Filters
  function resetFilters() {
    setStatusFilter("All");
    setEnvironmentFilter("All");
  }

  const hasActiveFilters =
    statusFilter !== "All" || environmentFilter !== "All";

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-10 p-6 md:p-8 lg:p-10">
      {/* Page Heading */}
      <section className="flex flex-wrap items-center justify-between gap-5">
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Projects
          </h2>

          <p className="text-sm leading-6 text-slate-500">
            Manage and monitor your registered applications.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex h-10 items-center gap-2 rounded-md bg-indigo-600 px-4 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
        >
          <Plus size={17} />
          Add Project
        </button>
      </section>

      {/* Statistics */}
      <section>
        <div className="mb-5">
          <h3 className="text-base font-semibold text-slate-800">
            Project Overview
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {dynamicStats.map((stat) => (
            <StatCard key={stat.id} stat={stat} />
          ))}
        </div>
      </section>

      {/* Search and Filters */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search projects..."
            className="h-10 w-full rounded-md border border-slate-200 bg-white pl-10 pr-4 text-sm outline-none transition-colors placeholder:text-slate-400 focus:border-indigo-400"
          />
        </div>

        <div className="relative">
          <button
            onClick={() => setShowFilters((prev) => !prev)}
            className={`flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors ${
              hasActiveFilters
                ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <SlidersHorizontal size={16} />
            Filters
            <ChevronDown size={15} />
          </button>

          {showFilters && (
            <div className="absolute right-0 top-12 z-20 w-64 rounded-lg border border-slate-200 bg-white p-5 shadow-lg">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-800">
                  Filter Projects
                </h3>

                <button
                  onClick={() => setShowFilters(false)}
                  className="text-slate-400 hover:text-slate-700"
                  aria-label="Close filters"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="mb-4 space-y-2">
                <label className="text-xs font-medium text-slate-600">
                  Status
                </label>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400"
                >
                  <option value="All">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="mb-5 space-y-2">
                <label className="text-xs font-medium text-slate-600">
                  Environment
                </label>

                <select
                  value={environmentFilter}
                  onChange={(e) => setEnvironmentFilter(e.target.value)}
                  className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400"
                >
                  <option value="All">All Environments</option>
                  <option value="Development">Development</option>
                  <option value="Staging">Staging</option>
                  <option value="Production">Production</option>
                </select>
              </div>

              <button
                onClick={resetFilters}
                className="w-full rounded-md border border-slate-200 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Project Table */}
      <section>
        <ProjectTable
          projects={filteredProjects}
          onView={handleView}
          onEdit={openEditModal}
          onToggleStatus={handleToggleStatus}
          onDelete={setProjectToDelete}
        />

        {filteredProjects.length === 0 && (
          <p className="mt-4 text-center text-sm text-slate-500">
            No projects match your search or filters.
          </p>
        )}
      </section>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {modalMode === "add" ? "Add New Project" : "Edit Project"}
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {modalMode === "add"
                    ? "Register an application for security testing."
                    : "Update your project information."}
                </p>
              </div>

              <button
                onClick={closeModal}
                className="rounded-md p-2 text-slate-400 hover:bg-slate-100"
                aria-label="Close modal"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              <div className="space-y-2">
                <label
                  htmlFor="projectName"
                  className="text-sm font-medium text-slate-700"
                >
                  Project Name <span className="text-red-500">*</span>
                </label>

                <input
                  id="projectName"
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. E-Commerce API"
                  required
                  className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-indigo-400"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="projectTarget"
                  className="text-sm font-medium text-slate-700"
                >
                  Target URL <span className="text-red-500">*</span>
                </label>

                <input
                  id="projectTarget"
                  name="target"
                  type="url"
                  value={formData.target}
                  onChange={handleChange}
                  placeholder="https://example.com"
                  required
                  className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-indigo-400"
                />

                <p className="text-xs text-slate-400">
                  Enter an application URL you are authorized to test.
                </p>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="projectEnvironment"
                  className="text-sm font-medium text-slate-700"
                >
                  Environment
                </label>

                <select
                  id="projectEnvironment"
                  name="environment"
                  value={formData.environment}
                  onChange={handleChange}
                  className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400"
                >
                  <option value="Development">Development</option>
                  <option value="Staging">Staging</option>
                  <option value="Production">Production</option>
                </select>
              </div>

              {error && (
                <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={closeModal}
                  className="h-10 rounded-md border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="flex h-10 items-center gap-2 rounded-md bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  {modalMode === "add" ? (
                    <>
                      <Plus size={16} />
                      Create Project
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {showDetails && selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 px-7 py-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <ShieldCheck size={25} strokeWidth={1.8} />
                </div>

                <div>
                  <h3 className="text-xl font-semibold tracking-tight text-slate-900">
                    {selectedProject.name}
                  </h3>

                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-400">
                      {selectedProject.id}
                    </span>

                    <span className="h-1 w-1 rounded-full bg-slate-300" />

                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        selectedProject.status === "Active"
                          ? "border-green-200 bg-green-50 text-green-700"
                          : "border-slate-200 bg-slate-100 text-slate-600"
                      }`}
                    >
                      {selectedProject.status}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowDetails(false)}
                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close details"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="space-y-7 p-7">
              {/* Overview */}
              <section>
                <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Project Overview
                </h4>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Environment Card */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
                    <div className="flex items-center gap-2 text-slate-400">
                      <Layers3 size={17} />
                      <span className="text-xs font-medium">Environment</span>
                    </div>

                    <p className="mt-3 text-lg font-semibold text-slate-800">
                      {selectedProject.environment}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Registered deployment environment
                    </p>
                  </div>

                  {/* Last Scan Card */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
                    <div className="flex items-center gap-2 text-slate-400">
                      <CalendarDays size={17} />
                      <span className="text-xs font-medium">Last Scan</span>
                    </div>

                    <p className="mt-3 text-lg font-semibold text-slate-800">
                      {selectedProject.lastScan}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Most recent recorded security scan
                    </p>
                  </div>
                </div>
              </section>

              {/* Target Information */}
              <section>
                <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Target Information
                </h4>

                <div className="rounded-lg border border-slate-200 p-5">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Globe2 size={17} />
                    <span className="text-xs font-medium">Target URL</span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <p className="break-all text-sm font-medium text-slate-800">
                      {selectedProject.target}
                    </p>

                    <a
                      href={selectedProject.target}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      Visit Target
                      <ExternalLink size={13} />
                    </a>
                  </div>
                </div>
              </section>

              {/* Project Identification */}
              <section>
                <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Project Identification
                </h4>

                <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                    <Fingerprint size={20} />
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      Unique Project Identifier
                    </p>

                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {selectedProject.id}
                    </p>
                  </div>
                </div>
              </section>
            </div>

            {/* Modal Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-7 py-5">
              <p className="text-xs text-slate-400">
                Project registered in Assurance Orchestrator
              </p>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowDetails(false)}
                  className="h-10 rounded-md border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
                >
                  Close
                </button>

                <button
                  onClick={() => {
                    setShowDetails(false);
                    openEditModal(selectedProject);
                  }}
                  className="flex h-10 items-center gap-2 rounded-md bg-indigo-600 px-4 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
                >
                  <Pencil size={15} />
                  Edit Project
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {projectToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">
              Delete Project?
            </h3>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-800">
                {projectToDelete.name}
              </span>
              ? This action cannot be undone.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setProjectToDelete(null)}
                className="h-10 rounded-md border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                onClick={handleDelete}
                className="h-10 rounded-md bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700"
              >
                Delete Project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProjectsPage;

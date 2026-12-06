import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  X,
  ExternalLink,
  Fingerprint,
  Trash2,
  Globe,
  FolderKanban,
} from "lucide-react";
import ProjectTable from "../components/ProjectTable";
import { api } from "../lib/api";

function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Create Project Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [targetLabel, setTargetLabel] = useState("Production Web");
  const [targetUrl, setTargetUrl] = useState("");
  const [saving, setSaving] = useState(false);

  // Project Details & Target Manager Modal
  const [selectedProject, setSelectedProject] = useState(null);
  const [newTargetLabel, setNewTargetLabel] = useState("");
  const [newTargetUrl, setNewTargetUrl] = useState("");
  const [addingTarget, setAddingTarget] = useState(false);
  const [detailError, setDetailError] = useState("");

  // Delete Confirmation
  const [projectToDelete, setProjectToDelete] = useState(null);

  const loadProjects = useCallback(async () => {
    try {
      const res = await api.listProjects();
      const rawProjects = res.projects || [];
      // Enrich with first target URL for the table display
      const enriched = await Promise.all(
        rawProjects.map(async (p) => {
          try {
            const detail = await api.getProject(p.id);
            const targets = detail.project?.targets || [];
            return {
              ...p,
              targets,
              target: targets[0]?.url || "No target configured",
              environment: "Production",
              lastScan: new Date(p.updatedAt || p.createdAt).toLocaleDateString("en-IN"),
              status: "Active",
            };
          } catch {
            return {
              ...p,
              targets: [],
              target: "—",
              environment: "Production",
              lastScan: "—",
              status: "Active",
            };
          }
        }),
      );
      setProjects(enriched);
    } catch (err) {
      setError(err.message || "Failed to load projects");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  async function handleCreateProject(event) {
    event.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    setError("");
    try {
      const created = await api.createProject({
        name: name.trim(),
        description: description.trim(),
      });
      if (targetUrl.trim()) {
        await api.addTarget(created.project.id, {
          label: targetLabel.trim() || "Primary Target",
          url: targetUrl.trim(),
        });
      }
      setShowCreateModal(false);
      setName("");
      setDescription("");
      setTargetLabel("Production Web");
      setTargetUrl("");
      await loadProjects();
    } catch (err) {
      setError(err.message || "Failed to create project");
    } finally {
      setSaving(false);
    }
  }

  async function openDetails(project) {
    setDetailError("");
    setNewTargetLabel("");
    setNewTargetUrl("");
    try {
      const res = await api.getProject(project.id);
      setSelectedProject({
        ...project,
        ...res.project,
        targets: res.project.targets || [],
      });
    } catch {
      setSelectedProject(project);
    }
  }

  async function handleAddTarget(event) {
    event.preventDefault();
    if (!selectedProject || !newTargetUrl.trim()) return;

    setAddingTarget(true);
    setDetailError("");
    try {
      await api.addTarget(selectedProject.id, {
        label: newTargetLabel.trim() || "Web Target",
        url: newTargetUrl.trim(),
      });
      setNewTargetLabel("");
      setNewTargetUrl("");
      const updated = await api.getProject(selectedProject.id);
      setSelectedProject((prev) => ({
        ...prev,
        ...updated.project,
        targets: updated.project.targets || [],
      }));
      await loadProjects();
    } catch (err) {
      setDetailError(err.message || "Failed to add target (check URL / SSRF policy)");
    } finally {
      setAddingTarget(false);
    }
  }

  async function handleRemoveTarget(targetId) {
    if (!selectedProject) return;
    setDetailError("");
    try {
      await api.deleteTarget(selectedProject.id, targetId);
      const updated = await api.getProject(selectedProject.id);
      setSelectedProject((prev) => ({
        ...prev,
        ...updated.project,
        targets: updated.project.targets || [],
      }));
      await loadProjects();
    } catch (err) {
      setDetailError(err.message || "Failed to delete target");
    }
  }

  async function handleDeleteProject() {
    if (!projectToDelete) return;
    try {
      await api.deleteProject(projectToDelete.id);
      setProjectToDelete(null);
      await loadProjects();
    } catch (err) {
      setError(err.message || "Failed to delete project");
      setProjectToDelete(null);
    }
  }

  const filteredProjects = projects.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.target.toLowerCase().includes(search.toLowerCase()) ||
      p.id.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-8 p-6 md:p-8 lg:p-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Projects</h1>
          <p className="mt-1 text-sm text-slate-500">
            Register applications and manage SSRF-validated scan targets.
          </p>
        </div>

        <button
          onClick={() => {
            setError("");
            setShowCreateModal(true);
          }}
          className="flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus size={17} />
          New Project
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search size={17} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search projects or URLs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
          />
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading projects from MongoDB...
        </div>
      ) : (
        <ProjectTable
          projects={filteredProjects}
          onView={openDetails}
          onEdit={openDetails}
          onToggleStatus={openDetails}
          onDelete={(project) => setProjectToDelete(project)}
        />
      )}

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <FolderKanban size={18} />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">Register New Project</h3>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Project Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Customer Portal Web App"
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional scope description"
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Target Label</label>
                  <input
                    type="text"
                    value={targetLabel}
                    onChange={(e) => setTargetLabel(e.target.value)}
                    placeholder="Production"
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Initial Target URL</label>
                  <input
                    type="url"
                    required
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-10 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? "Creating..." : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Project Details & Target Manager Modal */}
      {selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-7 py-5">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">{selectedProject.name}</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selectedProject.description || "Registered project in Veriflow"}
                </p>
              </div>
              <button
                onClick={() => setSelectedProject(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-6 p-7">
              <section>
                <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Project Identification
                </h4>
                <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                    <Fingerprint size={20} />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">MongoDB ObjectId</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-slate-800">
                      {selectedProject.id}
                    </p>
                  </div>
                </div>
              </section>

              <section>
                <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Registered Targets ({selectedProject.targets?.length || 0})
                </h4>

                {detailError && (
                  <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {detailError}
                  </div>
                )}

                <div className="space-y-2.5">
                  {(selectedProject.targets || []).map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-700">{t.label || "Target"}</p>
                        <p className="truncate text-sm text-slate-600">{t.url}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <a
                          href={t.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          Visit <ExternalLink size={12} />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRemoveTarget(t.id)}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          title="Remove target"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add Target Form */}
                <form onSubmit={handleAddTarget} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="text"
                    value={newTargetLabel}
                    onChange={(e) => setNewTargetLabel(e.target.value)}
                    placeholder="Label (e.g. Staging)"
                    className="h-10 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-indigo-500 sm:w-40"
                  />
                  <div className="relative flex-1">
                    <Globe size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                    <input
                      type="url"
                      required
                      value={newTargetUrl}
                      onChange={(e) => setNewTargetUrl(e.target.value)}
                      placeholder="https://..."
                      className="h-10 w-full rounded-lg border border-slate-200 pr-3 pl-9 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={addingTarget}
                    className="h-10 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                  >
                    {addingTarget ? "Adding..." : "Add Target"}
                  </button>
                </form>
              </section>
            </div>

            <div className="flex justify-end border-t border-slate-100 bg-slate-50/70 px-7 py-4">
              <button
                onClick={() => setSelectedProject(null)}
                className="h-10 rounded-md border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {projectToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">Delete Project?</h3>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-800">{projectToDelete.name}</span>? All its targets and run history will be removed.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setProjectToDelete(null)}
                className="h-10 rounded-md border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteProject}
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

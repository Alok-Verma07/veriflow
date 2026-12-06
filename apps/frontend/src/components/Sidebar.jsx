import {
  LayoutDashboard,
  FolderKanban,
  PlayCircle,
  ShieldAlert,
  Settings,
  ShieldCheck,
  ChevronDown,
  UserRound,
} from "lucide-react";

const navigation = [
  {
    section: "WORKSPACE",
    items: [
      { name: "Overview", icon: LayoutDashboard },
      { name: "Projects", icon: FolderKanban },
      { name: "Test Runs", icon: PlayCircle },
      { name: "Findings", icon: ShieldAlert },
    ],
  },
  {
    section: "PREFERENCES",
    items: [{ name: "Settings", icon: Settings }],
  },
];

function Sidebar({ activePage = "Overview", onNavigate }) {
  return (
    <aside className="fixed left-0 top-0 flex h-screen w-[260px] shrink-0 flex-col border-r border-slate-200 bg-white">
      {/* Brand */}
      <div className="flex h-[72px] items-center gap-3 border-b border-slate-100 px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
          <ShieldCheck size={21} strokeWidth={2} />
        </div>

        <div>
          <h1 className="text-[15px] font-semibold tracking-tight text-slate-900">
            Assurance
          </h1>
          <p className="text-[11px] text-slate-500">Security Orchestrator</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6">
        {navigation.map((group) => (
          <div key={group.section} className="mb-7">
            <p className="mb-3 px-3 text-[10px] font-semibold tracking-[0.12em] text-slate-400">
              {group.section}
            </p>

            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.name;

                return (
                  <button
                    key={item.name}
                    onClick={() => onNavigate?.(item.name)}
                    className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-[13px] font-medium transition-colors duration-150 ${
                      isActive
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <Icon size={17} strokeWidth={1.8} />
                    <span>{item.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User Profile */}
      <div className="mt-auto border-t border-slate-100 p-5">
        <button className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-slate-50">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <UserRound size={18} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-slate-800">
              Parth
            </p>
            <p className="text-[11px] text-slate-500">Administrator</p>
          </div>

          <ChevronDown size={16} className="text-slate-400" />
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;

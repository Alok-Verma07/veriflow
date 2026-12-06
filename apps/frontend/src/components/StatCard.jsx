import {
  FolderKanban,
  PlayCircle,
  CheckCircle2,
  ShieldAlert,
  PauseCircle,
} from "lucide-react";

const icons = {
  projects: FolderKanban,
  runs: PlayCircle,
  success: CheckCircle2,
  findings: ShieldAlert,
  inactive: PauseCircle,
};

const iconStyles = {
  projects: "bg-blue-50 text-blue-600",
  runs: "bg-indigo-50 text-indigo-600",
  success: "bg-green-50 text-green-600",
  findings: "bg-amber-50 text-amber-600",
  inactive: "bg-slate-100 text-slate-600",
};

function StatCard({ stat }) {
  const Icon = icons[stat.type];

  return (
    <div className="flex min-h-[170px] flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-shadow duration-200 hover:shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-600">{stat.title}</p>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${iconStyles[stat.type]}`}
        >
          <Icon size={19} strokeWidth={1.8} />
        </div>
      </div>

      {/* Main Content */}
      <div className="mt-5">
        <h3 className="text-3xl font-semibold tracking-tight text-slate-900">
          {stat.value}
        </h3>

        <p className="mt-1 text-sm text-slate-500">{stat.description}</p>
      </div>

      {/* Footer */}
      <div className="mt-5 border-t border-slate-100 pt-3">
        <p className="text-xs font-medium text-slate-600">{stat.change}</p>
      </div>
    </div>
  );
}

export default StatCard;

import Sidebar from "./Sidebar";
import Header from "./Header";

const pageMeta = {
  Overview: {
    title: "Overview",
    description: "Monitor your application security and testing activity.",
  },
  Projects: {
    title: "Projects",
    description: "Register applications and manage SSRF-validated scan targets.",
  },
  "Test Runs": {
    title: "Test Runs",
    description: "Monitor live BullMQ worker executions and inspect detailed scan reports.",
  },
  Findings: {
    title: "Findings",
    description: "Review security vulnerabilities and remediation recommendations.",
  },
  Settings: {
    title: "Settings",
    description: "Manage your account and application preferences.",
  },
};

function Layout({ activePage, onNavigate, user, onLogout, children }) {
  const meta = pageMeta[activePage] || { title: activePage, description: "" };

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar activePage={activePage} onNavigate={onNavigate} user={user} onLogout={onLogout} />
      <div className="pl-[260px]">
        <Header title={meta.title} description={meta.description} onNavigate={onNavigate} />
        <main>{children}</main>
      </div>
    </div>
  );
}

export default Layout;

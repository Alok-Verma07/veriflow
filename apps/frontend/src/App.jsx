import { useState } from "react";

import Layout from "./components/Layout";

import DashboardPage from "./pages/DashboardPage";
import ProjectsPage from "./pages/ProjectsPage";
import TestRunsPage from "./pages/TestRunsPage";
import FindingsPage from "./pages/FindingsPage";
import SettingsPage from "./pages/SettingsPage";
import LoginPage from "./pages/LoginPage";

function App() {
  const [activePage, setActivePage] = useState("Overview");

  function handleLogout() {
    setActivePage("Login");
  }

  function renderPage() {
    switch (activePage) {
      case "Overview":
        return <DashboardPage onNavigate={setActivePage} />;

      case "Projects":
        return <ProjectsPage />;

      case "Test Runs":
        return <TestRunsPage />;

      case "Findings":
        return <FindingsPage />;

      case "Settings":
        return <SettingsPage onLogout={handleLogout} />;

      default:
        return (
          <div className="p-8">
            <h2 className="text-xl font-semibold text-slate-900">
              {activePage}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              This section is coming soon.
            </p>
          </div>
        );
    }
  }

  if (activePage === "Login") {
    return <LoginPage onLogin={() => setActivePage("Overview")} />;
  }

  return (
    <Layout activePage={activePage} onNavigate={setActivePage}>
      {renderPage()}
    </Layout>
  );
}

export default App;

import { useEffect, useState } from "react";
import Layout from "./components/Layout";
import DashboardPage from "./pages/DashboardPage";
import ProjectsPage from "./pages/ProjectsPage";
import TestRunsPage from "./pages/TestRunsPage";
import FindingsPage from "./pages/FindingsPage";
import SettingsPage from "./pages/SettingsPage";
import LoginPage from "./pages/LoginPage";
import { api, clearAuthSession, getStoredUser, getToken } from "./lib/api";

function App() {
  const [user, setUser] = useState(() => (getToken() ? getStoredUser() : null));
  const [activePage, setActivePage] = useState(() => (getToken() ? "Overview" : "Login"));

  useEffect(() => {
    if (!getToken()) return;
    api
      .me()
      .then((res) => setUser(res.user))
      .catch(() => {
        clearAuthSession();
        setUser(null);
        setActivePage("Login");
      });
  }, []);

  function handleLoginSuccess(loggedInUser) {
    setUser(loggedInUser);
    setActivePage("Overview");
  }

  function handleLogout() {
    clearAuthSession();
    setUser(null);
    setActivePage("Login");
  }

  if (!user || activePage === "Login") {
    return <LoginPage onLogin={handleLoginSuccess} />;
  }

  function renderPage() {
    switch (activePage) {
      case "Overview":
        return <DashboardPage onNavigate={setActivePage} />;
      case "Projects":
        return <ProjectsPage user={user} />;
      case "Test Runs":
        return <TestRunsPage />;
      case "Findings":
        return <FindingsPage />;
      case "Settings":
        return <SettingsPage user={user} onLogout={handleLogout} />;
      default:
        return <DashboardPage onNavigate={setActivePage} />;
    }
  }

  return (
    <Layout activePage={activePage} onNavigate={setActivePage} user={user} onLogout={handleLogout}>
      {renderPage()}
    </Layout>
  );
}

export default App;

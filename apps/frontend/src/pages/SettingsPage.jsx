import { useState, useEffect } from "react";
import {
  UserRound,
  SlidersHorizontal,
  Bell,
  ShieldCheck,
  Save,
  LogOut,
  X,
  CheckCircle2,
} from "lucide-react";

const settingsNavigation = [
  { name: "Profile", icon: UserRound },
  { name: "Preferences", icon: SlidersHorizontal },
  { name: "Notifications", icon: Bell },
  { name: "Security", icon: ShieldCheck },
];

function SettingsPage({ onLogout }) {
  const [activeSection, setActiveSection] = useState("Profile");
  const [toast, setToast] = useState("");
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const [profile, setProfile] = useState({
    name: "Parth",
    email: "parth@example.com",
    role: "Administrator",
  });

  const [notifications, setNotifications] = useState({
    testCompleted: true,
    testFailed: true,
    newFindings: true,
    emailNotifications: false,
  });

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => {
      setToast("");
    }, 3000);

    return () => clearTimeout(timer);
  }, [toast]);

  function updateProfile(event) {
    const { name, value } = event.target;

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function toggleNotification(name) {
    setNotifications((previous) => ({
      ...previous,
      [name]: !previous[name],
    }));
  }

  function handleSave() {
    setToast("Changes saved successfully.");
  }

  function handleLogout() {
    setShowLogoutModal(false);

    if (onLogout) {
      onLogout();
    } else {
      setToast("Logout will be enabled after authentication integration.");
    }
  }

  function renderSection() {
    switch (activeSection) {
      case "Profile":
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Profile Information
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Manage your personal account information.
              </p>
            </div>

            <div className="flex items-center gap-4 rounded-xl border border-slate-200 p-5">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-lg font-semibold text-blue-700">
                {profile.name.charAt(0).toUpperCase() || "U"}
              </div>

              <div>
                <p className="font-semibold text-slate-900">
                  {profile.name || "Your Name"}
                </p>
                <p className="mt-1 text-sm text-slate-500">{profile.role}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-slate-700">
                  Full Name
                </label>

                <input
                  name="name"
                  value={profile.name}
                  onChange={updateProfile}
                  className="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">
                  Email Address
                </label>

                <input
                  name="email"
                  type="email"
                  value={profile.email}
                  onChange={updateProfile}
                  className="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">
                  Role
                </label>

                <input
                  value={profile.role}
                  disabled
                  className="mt-2 h-10 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500"
                />
              </div>
            </div>
          </div>
        );

      case "Preferences":
        return (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Application Preferences
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Preferences for your application experience.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <SlidersHorizontal size={19} />
                </div>

                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Interface customization
                  </p>

                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Additional interface preferences will be available as the
                    application develops. Theme customization is not enabled yet
                    because it requires application-wide support.
                  </p>
                </div>
              </div>
            </div>
          </div>
        );

      case "Notifications":
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Notification Preferences
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Choose which application events you want to be notified about.
              </p>
            </div>

            {[
              {
                key: "testCompleted",
                title: "Test Completed",
                description: "When a security test finishes successfully.",
              },
              {
                key: "testFailed",
                title: "Test Failed",
                description: "When a test execution encounters an error.",
              },
              {
                key: "newFindings",
                title: "New Findings",
                description: "When new security findings are detected.",
              },
              {
                key: "emailNotifications",
                title: "Email Notifications",
                description: "Receive supported notifications through email.",
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 border-b border-slate-100 pb-5 last:border-0"
              >
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    {item.title}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    {item.description}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={notifications[item.key]}
                  onClick={() => toggleNotification(item.key)}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    notifications[item.key] ? "bg-blue-600" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                      notifications[item.key]
                        ? "translate-x-6"
                        : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        );

      case "Security":
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Account Security
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Manage your account access and security.
              </p>
            </div>

            <div className="flex items-start gap-4 rounded-xl border border-slate-200 p-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <ShieldCheck size={20} />
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Account Protection
                </p>

                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Password management and session controls will be available
                  when account authentication is integrated.
                </p>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-6">
              <h3 className="text-sm font-semibold text-slate-900">
                Account Actions
              </h3>

              <div className="mt-4 flex flex-col gap-4 rounded-xl border border-red-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Log out of your account
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    End your current application session.
                  </p>
                </div>

                <button
                  onClick={() => setShowLogoutModal(true)}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                >
                  <LogOut size={16} />
                  Log Out
                </button>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  }

  return (
    <div className="relative space-y-7 p-8">
      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Settings
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Manage your account and application preferences.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[230px_minmax(0,1fr)]">
        {/* Navigation */}
        <div className="h-fit rounded-xl border border-slate-200 bg-white p-3">
          <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Preferences
          </p>

          <div className="space-y-1">
            {settingsNavigation.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.name;

              return (
                <button
                  key={item.name}
                  onClick={() => setActiveSection(item.name)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Icon size={17} />
                  {item.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-6">
          {renderSection()}

          {activeSection !== "Security" && (
            <div className="mt-8 flex justify-end border-t border-slate-200 pt-5">
              <button
                onClick={handleSave}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                <Save size={16} />
                Save Changes
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <h2 className="text-base font-semibold text-slate-900">
                Confirm Logout
              </h2>

              <button
                onClick={() => setShowLogoutModal(false)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                  <LogOut size={19} />
                </div>

                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Are you sure you want to log out?
                  </p>

                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    You may need to sign in again to access your workspace.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 p-5">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
              >
                <LogOut size={15} />
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Toast */}
      {toast && (
        <div className="fixed right-6 bottom-6 z-[100] flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-lg">
          <CheckCircle2 size={21} className="shrink-0 text-green-600" />

          <div>
            <p className="text-sm font-semibold text-slate-900">
              Changes saved
            </p>

            <p className="mt-0.5 text-xs text-slate-500">{toast}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default SettingsPage;

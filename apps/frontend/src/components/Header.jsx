import { useEffect, useState } from "react";
import {
  Bell,
  ChevronRight,
  Search,
  X,
  FolderKanban,
  PlayCircle,
  ShieldAlert,
  LayoutDashboard,
  Settings,
  Check,
} from "lucide-react";

const navigationItems = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Projects", icon: FolderKanban },
  { name: "Test Runs", icon: PlayCircle },
  { name: "Findings", icon: ShieldAlert },
  { name: "Settings", icon: Settings },
];

const initialNotifications = [
  {
    id: 1,
    title: "Test run completed",
    description: "E-Commerce API testing has completed.",
    time: "Recently",
    read: false,
    icon: Check,
  },
  {
    id: 2,
    title: "New security finding",
    description: "A high-severity finding requires attention.",
    time: "Earlier",
    read: false,
    icon: ShieldAlert,
  },
  {
    id: 3,
    title: "Project registered",
    description: "A new project was added to your workspace.",
    time: "Yesterday",
    read: true,
    icon: FolderKanban,
  },
];

function Header({
  title = "Overview",
  description = "Monitor your application security and testing activity.",
  onNavigate,
}) {
  const [showSearch, setShowSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifications, setNotifications] = useState(initialNotifications);

  const unreadCount = notifications.filter(
    (notification) => !notification.read,
  ).length;

  const filteredItems = navigationItems.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  useEffect(() => {
    function handleKeyboard(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setShowSearch(true);
        setShowNotifications(false);
      }

      if (event.key === "Escape") {
        setShowSearch(false);
        setShowNotifications(false);
      }
    }

    window.addEventListener("keydown", handleKeyboard);

    return () => window.removeEventListener("keydown", handleKeyboard);
  }, []);

  function navigateTo(page) {
    onNavigate?.(page);
    setShowSearch(false);
    setSearchQuery("");
  }

  function markAllAsRead() {
    setNotifications((previous) =>
      previous.map((notification) => ({
        ...notification,
        read: true,
      })),
    );
  }

  return (
    <>
      <header className="relative z-30 flex h-18 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-8">
        {/* Page Information */}
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs text-slate-400">
            <span>Workspace</span>
            <ChevronRight size={13} />
            <span className="font-medium text-slate-600">{title}</span>
          </div>

          <p className="text-[13px] text-slate-500">{description}</p>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setShowSearch(true);
              setShowNotifications(false);
            }}
            className="flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm text-slate-500 transition-colors hover:bg-slate-50"
            aria-label="Search"
          >
            <Search size={16} />
            <span>Search</span>
            <kbd className="ml-3 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px]">
              Ctrl K
            </kbd>
          </button>

          <button
            onClick={() => {
              setShowNotifications((previous) => !previous);
              setShowSearch(false);
            }}
            className="relative flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50"
            aria-label="Notifications"
          >
            <Bell size={17} />

            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-indigo-500 ring-2 ring-white" />
            )}
          </button>
        </div>

        {/* Notifications Dropdown */}
        {showNotifications && (
          <div className="absolute right-8 top-14 z-50 w-[360px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Notifications
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {unreadCount} unread notifications
                </p>
              </div>

              <button
                onClick={markAllAsRead}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
              >
                Mark all as read
              </button>
            </div>

            <div className="max-h-[350px] overflow-y-auto">
              {notifications.map((notification) => {
                const Icon = notification.icon;

                return (
                  <button
                    key={notification.id}
                    onClick={() =>
                      setNotifications((previous) =>
                        previous.map((item) =>
                          item.id === notification.id
                            ? { ...item, read: true }
                            : item,
                        ),
                      )
                    }
                    className={`flex w-full gap-3 border-b border-slate-100 px-5 py-4 text-left transition hover:bg-slate-50 ${
                      !notification.read ? "bg-indigo-50/30" : ""
                    }`}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                      <Icon size={17} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-slate-800">
                          {notification.title}
                        </p>

                        {!notification.read && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-indigo-500" />
                        )}
                      </div>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {notification.description}
                      </p>

                      <p className="mt-2 text-[11px] text-slate-400">
                        {notification.time}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="border-t border-slate-100 px-5 py-3 text-center">
              <p className="text-xs text-slate-400">You're all caught up.</p>
            </div>
          </div>
        )}
      </header>

      {/* Search Overlay */}
      {showSearch && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center bg-slate-950/40 px-4 pt-[18vh] backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowSearch(false);
            }
          }}
        >
          <div className="w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center gap-3 border-b border-slate-200 px-5">
              <Search size={19} className="shrink-0 text-slate-400" />

              <input
                autoFocus
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search pages..."
                className="h-14 min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />

              <button
                onClick={() => setShowSearch(false)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
                aria-label="Close search"
              >
                <X size={17} />
              </button>
            </div>

            <div className="p-3">
              <p className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Navigation
              </p>

              {filteredItems.length > 0 ? (
                filteredItems.map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.name}
                      onClick={() => navigateTo(item.name)}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition hover:bg-slate-50"
                    >
                      <Icon size={18} className="text-slate-500" />

                      <span className="flex-1 text-sm font-medium text-slate-700">
                        {item.name}
                      </span>

                      <ChevronRight size={16} className="text-slate-400" />
                    </button>
                  );
                })
              ) : (
                <div className="px-3 py-8 text-center">
                  <Search size={24} className="mx-auto mb-3 text-slate-300" />
                  <p className="text-sm font-medium text-slate-700">
                    No pages found
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Try another search term.
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-between border-t border-slate-100 bg-slate-50 px-5 py-3">
              <span className="text-xs text-slate-400">Navigate to a page</span>
              <span className="text-xs text-slate-400">ESC to close</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Header;

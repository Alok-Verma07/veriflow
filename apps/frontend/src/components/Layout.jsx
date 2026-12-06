import Sidebar from "./Sidebar";
import Header from "./Header";

function Layout({ activePage, onNavigate, children }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar activePage={activePage} onNavigate={onNavigate} />

      <div className="ml-[260px] flex h-screen min-w-0 flex-col">
        <Header title={activePage} onNavigate={onNavigate} />

        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}

export default Layout;

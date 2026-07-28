import { useState } from "react";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

export default function MainLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar open={sidebarOpen} />
      <Navbar sidebarOpen={sidebarOpen} onToggleSidebar={() => setSidebarOpen((v) => !v)} />
      <main
        className={`pt-16 p-8 transition-[margin-left] duration-200 ${
          sidebarOpen ? "ml-64" : "ml-0"
        }`}
      >
        <div className="max-w-[1600px] mx-auto">{children}</div>
      </main>
    </div>
  );
}

"use client";

import { useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

type DashboardLayoutProps = {
  children: React.ReactNode;
  activeSection: string;
  onSectionChange: (section: string) => void;
  userRole?: string;
  advisorName?: string;
  onLogout: () => void;
};

export default function DashboardLayout({
  children,
  activeSection,
  onSectionChange,
  userRole,
  advisorName,
  onLogout,
}: DashboardLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleSectionChange = (section: string) => {
    onSectionChange(section);
    setIsSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex">
      <Sidebar
        activeSection={activeSection}
        onSectionChange={handleSectionChange}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        userRole={userRole}
        advisorName={advisorName}
        onLogout={onLogout}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          activeSection={activeSection}
          onMenuClick={() => setIsSidebarOpen(true)}
        />

        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

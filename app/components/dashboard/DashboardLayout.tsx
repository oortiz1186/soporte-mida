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
  systemName?: string;
  companyName?: string;
  logoUrl?: string;
  onChangePassword: () => void;
};

export default function DashboardLayout({
  children,
  activeSection,
  onSectionChange,
  userRole,
  advisorName,
  onLogout,
  systemName,
  companyName,
  logoUrl,
  onChangePassword,
}: DashboardLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const handleSectionChange = (section: string) => {
    onSectionChange(section);
    setIsSidebarOpen(false);
  };

  return (
    <div className="h-screen bg-gray-100 flex overflow-hidden">
      <Sidebar
        activeSection={activeSection}
        onSectionChange={handleSectionChange}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        userRole={userRole}
        advisorName={advisorName}
        onLogout={onLogout}
        systemName={systemName}
        companyName={companyName}
        logoUrl={logoUrl}
        onChangePassword={onChangePassword}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <Topbar
          activeSection={activeSection}
          onMenuClick={() => setIsSidebarOpen(true)}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          systemName={systemName}
          companyName={companyName}
          logoUrl={logoUrl}
        />

        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

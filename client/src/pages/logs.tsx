import { Sidebar } from "@/components/layout/sidebar";
import { SystemLogs } from "@/components/system-logs";

export default function Logs() {
  return (
    <div className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">System Logs</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Monitor real-time system activity and troubleshoot issues
              </p>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto p-6">
          <SystemLogs />
        </main>
      </div>
    </div>
  );
}

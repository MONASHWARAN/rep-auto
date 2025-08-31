import { Sidebar } from "@/components/layout/sidebar";
import { ConfigurationPanel } from "@/components/configuration-panel";

export default function Configuration() {
  return (
    <div className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">Configuration</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Manage your API integrations and automation settings
              </p>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto p-6">
          <ConfigurationPanel />
        </main>
      </div>
    </div>
  );
}

import { Link, useLocation } from "wouter";
import { BarChart3, Settings, FileText, TrendingUp, FileSearch, Key } from "lucide-react";

export function Sidebar() {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Dashboard", icon: BarChart3 },
    { href: "/api", label: "API Settings", icon: Key },
    { href: "/configuration", label: "Configuration", icon: Settings },
    { href: "/reports", label: "Report Templates", icon: FileText },
    { href: "/analytics", label: "Analytics", icon: TrendingUp },
    { href: "/logs", label: "Logs", icon: FileSearch },
  ];

  return (
    <div className="w-64 bg-card border-r border-border flex flex-col">
      <div className="p-6">
        <h1 className="text-xl font-bold text-foreground">Report Automation</h1>
        <p className="text-sm text-muted-foreground mt-1">Dashboard</p>
      </div>
      
      <nav className="flex-1 px-4">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            const Icon = item.icon;
            
            return (
              <li key={item.href}>
                <Link href={item.href}>
                  <a 
                    className={`nav-item flex items-center px-3 py-2 rounded-lg text-sm font-medium ${
                      isActive 
                        ? "active bg-primary text-primary-foreground" 
                        : "text-muted-foreground hover:bg-muted"
                    }`}
                    data-testid={`nav-${item.label.toLowerCase().replace(" ", "-")}`}
                  >
                    <Icon className="w-5 h-5 mr-3" />
                    {item.label}
                  </a>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      
      <div className="p-4 border-t border-border">
        <div className="bg-muted rounded-lg p-3">
          <p className="text-xs font-medium text-muted-foreground mb-1">System Status</p>
          <div className="flex items-center text-sm">
            <span className="status-indicator status-success"></span>
            <span data-testid="system-status">All services operational</span>
          </div>
        </div>
      </div>
    </div>
  );
}

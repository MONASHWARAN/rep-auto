import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { BarChart3, RefreshCw, Download, Play, Wifi } from "lucide-react";

export function QuickActions() {
  const { toast } = useToast();

  const generateReportMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/reports/generate"),
    onSuccess: () => {
      toast({
        title: "Report generation started",
        description: "Your manual report is being generated and will be sent shortly.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/reports"] });
    },
    onError: (error: any) => {
      toast({
        title: "Generation failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const syncDataMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/sync"),
    onSuccess: () => {
      toast({
        title: "Data sync completed",
        description: "All API connections have been refreshed.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/status"] });
    },
    onError: (error: any) => {
      toast({
        title: "Sync failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const downloadLogs = async () => {
    try {
      const response = await fetch("/api/logs");
      const logs = await response.json();
      
      const dataStr = JSON.stringify(logs, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `system-logs-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast({
        title: "Logs exported",
        description: "System logs have been downloaded successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Export failed",
        description: "Failed to download system logs.",
        variant: "destructive",
      });
    }
  };

  const actions = [
    {
      icon: BarChart3,
      title: "Generate Report",
      description: "Create manual report",
      color: "blue",
      onClick: () => generateReportMutation.mutate(),
      loading: generateReportMutation.isPending,
      testId: "button-generate-report",
    },
    {
      icon: Wifi,
      title: "Test Connections",
      description: "Verify all APIs",
      color: "green",
      onClick: () => syncDataMutation.mutate(),
      loading: syncDataMutation.isPending,
      testId: "button-test-connections",
    },
    {
      icon: RefreshCw,
      title: "Sync Data",
      description: "Force refresh all",
      color: "purple",
      onClick: () => syncDataMutation.mutate(),
      loading: syncDataMutation.isPending,
      testId: "button-sync-data",
    },
    {
      icon: Download,
      title: "Export Logs",
      description: "Download activity",
      color: "amber",
      onClick: downloadLogs,
      loading: false,
      testId: "button-export-logs",
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
        <p className="text-sm text-muted-foreground">Common automation tasks and utilities</p>
      </CardHeader>
      
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {actions.map((action) => {
            const Icon = action.icon;
            const colorClasses = {
              blue: "bg-blue-100 group-hover:bg-blue-200 text-blue-600",
              green: "bg-green-100 group-hover:bg-green-200 text-green-600",
              purple: "bg-purple-100 group-hover:bg-purple-200 text-purple-600",
              amber: "bg-amber-100 group-hover:bg-amber-200 text-amber-600",
            };
            
            return (
              <Button
                key={action.title}
                variant="outline"
                className="flex flex-col items-center p-6 h-auto group"
                onClick={action.onClick}
                disabled={action.loading}
                data-testid={action.testId}
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 transition-colors ${colorClasses[action.color as keyof typeof colorClasses]}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-sm font-medium text-foreground">
                  {action.loading ? 'Processing...' : action.title}
                </span>
                <span className="text-xs text-muted-foreground mt-1">
                  {action.description}
                </span>
              </Button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

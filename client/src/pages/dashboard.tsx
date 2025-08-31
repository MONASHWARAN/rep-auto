import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sidebar } from "@/components/layout/sidebar";
import { StatusCard } from "@/components/status-card";
import { RecentActivity } from "@/components/recent-activity";
import { SystemLogs } from "@/components/system-logs";
import { QuickActions } from "@/components/quick-actions";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Play, CheckCircle, Clock, FileText, Plus, Mail } from "lucide-react";

export default function Dashboard() {
  const { toast } = useToast();

  const { data: status, isLoading: statusLoading } = useQuery({
    queryKey: ["/api/status"],
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  const { data: activeConfig } = useQuery({
    queryKey: ["/api/configurations/active"],
  });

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

  const getServiceStatus = (serviceName: string) => {
    if (!status?.services) return { status: 'disconnected', lastSuccessfulCall: null };
    const service = status.services.find((s: any) => s.service === serviceName);
    return service || { status: 'disconnected', lastSuccessfulCall: null };
  };

  const formatLastSync = (lastCall: string | null) => {
    if (!lastCall) return "Never synced";
    
    const diff = Date.now() - new Date(lastCall).getTime();
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return "Synced just now";
    if (minutes < 60) return `Synced ${minutes} min ago`;
    
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `Synced ${hours}h ago`;
    
    const days = Math.floor(hours / 24);
    return `Synced ${days}d ago`;
  };

  const getNextScheduledTime = () => {
    if (!status?.nextScheduledRun) return "Not scheduled";
    
    const nextRun = new Date(status.nextScheduledRun);
    const now = new Date();
    const diff = nextRun.getTime() - now.getTime();
    
    if (diff < 0) return "Overdue";
    if (diff < 24 * 60 * 60 * 1000) { // Less than 24 hours
      const hours = Math.floor(diff / (60 * 60 * 1000));
      const minutes = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
      if (hours === 0) return `${minutes}m`;
      return `${hours}h ${minutes}m`;
    }
    
    return nextRun.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  // Mock data preview (this would come from actual API calls in production)
  const getDataPreview = () => {
    return {
      testRail: {
        passed: 247,
        failed: 12,
        blocked: 3,
        totalCases: 262,
        passRate: 94.3
      },
      jira: {
        openBugs: 8,
        inProgress: 15,
        completed: 23,
        totalIssues: 46
      },
      quip: {
        documentsAccessed: 3,
        documents: [
          { title: "Sprint Planning Notes", lastModified: new Date(Date.now() - 2 * 60 * 60 * 1000) },
          { title: "Release Metrics", lastModified: new Date(Date.now() - 24 * 60 * 60 * 1000) },
          { title: "Team Goals Q1", lastModified: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) }
        ]
      }
    };
  };

  const dataPreview = getDataPreview();

  return (
    <div className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">Automation Dashboard</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Monitor and manage your daily report automation
              </p>
            </div>
            <div className="flex items-center space-x-4">
              {status?.nextScheduledRun && (
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-muted-foreground">Next Run:</span>
                  <span className="text-sm font-medium" data-testid="next-run-display">
                    {getNextScheduledTime()}
                  </span>
                </div>
              )}
              <Button 
                onClick={() => generateReportMutation.mutate()}
                disabled={generateReportMutation.isPending}
                data-testid="button-run-report-now"
              >
                <Play className="w-4 h-4 mr-2" />
                {generateReportMutation.isPending ? 'Generating...' : 'Run Report Now'}
              </Button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto p-6">
          {/* Status Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatusCard
              title="TestRail Status"
              status={getServiceStatus('testrail').status === 'connected' ? 'Connected' : 'Disconnected'}
              lastSync={formatLastSync(getServiceStatus('testrail').lastSuccessfulCall)}
              isConnected={getServiceStatus('testrail').status === 'connected'}
              iconColor="text-green-600"
            />
            
            <StatusCard
              title="Jira Status"
              status={getServiceStatus('jira').status === 'connected' ? 'Connected' : 'Disconnected'}
              lastSync={formatLastSync(getServiceStatus('jira').lastSuccessfulCall)}
              isConnected={getServiceStatus('jira').status === 'connected'}
              iconColor="text-green-600"
            />
            
            <StatusCard
              title="Quip Status"
              status={getServiceStatus('quip').status === 'connected' ? 'Connected' : 'Disconnected'}
              lastSync={formatLastSync(getServiceStatus('quip').lastSuccessfulCall)}
              isConnected={getServiceStatus('quip').status === 'connected'}
              iconColor="text-green-600"
            />
            
            <div className="bg-card rounded-lg border border-border p-6 card-hover">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Next Scheduled</p>
                  <p className="text-2xl font-bold text-foreground mt-1" data-testid="next-scheduled-time">
                    {getNextScheduledTime()}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {activeConfig?.scheduleFrequency || 'Daily'} report
                  </p>
                </div>
                <div className="p-3 bg-blue-100 rounded-full">
                  <Clock className="w-5 h-5 text-blue-600" />
                </div>
              </div>
            </div>
          </div>

          {/* Main Dashboard Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Data Preview */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Current Data Preview</CardTitle>
                  <p className="text-sm text-muted-foreground">Live data from your integrations</p>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* TestRail Summary */}
                  <div>
                    <h4 className="font-medium text-foreground mb-3 flex items-center">
                      <CheckCircle className="w-5 h-5 mr-2 text-blue-600" />
                      TestRail Summary
                    </h4>
                    <div className="grid grid-cols-4 gap-4 text-center">
                      <div className="bg-muted/50 rounded-lg p-3">
                        <p className="text-2xl font-bold text-green-600" data-testid="testrail-passed">
                          {dataPreview.testRail.passed}
                        </p>
                        <p className="text-xs text-muted-foreground">Passed</p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-3">
                        <p className="text-2xl font-bold text-red-600" data-testid="testrail-failed">
                          {dataPreview.testRail.failed}
                        </p>
                        <p className="text-xs text-muted-foreground">Failed</p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-3">
                        <p className="text-2xl font-bold text-amber-600" data-testid="testrail-blocked">
                          {dataPreview.testRail.blocked}
                        </p>
                        <p className="text-xs text-muted-foreground">Blocked</p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-3">
                        <p className="text-2xl font-bold text-blue-600" data-testid="testrail-total">
                          {dataPreview.testRail.totalCases}
                        </p>
                        <p className="text-xs text-muted-foreground">Total</p>
                      </div>
                    </div>
                    <p className="mt-3 text-sm">
                      <strong>Pass Rate:</strong> 
                      <span className="text-green-600 ml-1" data-testid="testrail-pass-rate">
                        {dataPreview.testRail.passRate}%
                      </span>
                    </p>
                  </div>

                  {/* Jira Summary */}
                  <div>
                    <h4 className="font-medium text-foreground mb-3 flex items-center">
                      <Plus className="w-5 h-5 mr-2 text-indigo-600" />
                      Jira Summary
                    </h4>
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div className="bg-muted/50 rounded-lg p-3">
                        <p className="text-2xl font-bold text-red-600" data-testid="jira-open-bugs">
                          {dataPreview.jira.openBugs}
                        </p>
                        <p className="text-xs text-muted-foreground">Open Bugs</p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-3">
                        <p className="text-2xl font-bold text-amber-600" data-testid="jira-in-progress">
                          {dataPreview.jira.inProgress}
                        </p>
                        <p className="text-xs text-muted-foreground">In Progress</p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-3">
                        <p className="text-2xl font-bold text-green-600" data-testid="jira-completed">
                          {dataPreview.jira.completed}
                        </p>
                        <p className="text-xs text-muted-foreground">Completed</p>
                      </div>
                    </div>
                  </div>

                  {/* Quip Documents */}
                  <div>
                    <h4 className="font-medium text-foreground mb-3 flex items-center">
                      <FileText className="w-5 h-5 mr-2 text-emerald-600" />
                      Quip Documents
                    </h4>
                    <div className="space-y-2">
                      {dataPreview.quip.documents.map((doc, index) => (
                        <div key={index} className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">{doc.title}</span>
                          <span className="text-foreground font-medium" data-testid={`quip-doc-${index}-updated`}>
                            Updated {formatLastSync(doc.lastModified.toISOString())}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Email Template Preview */}
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Mail className="w-5 h-5 mr-2" />
                    Email Template Preview
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">Preview of generated report</p>
                </CardHeader>
                <CardContent>
                  <div className="bg-muted/30 rounded-lg p-4 text-sm">
                    <div className="mb-4">
                      <p className="font-medium text-foreground">
                        Subject: Daily QA Report - {new Date().toLocaleDateString('en-US', { 
                          month: 'long', 
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </p>
                    </div>
                    
                    <div className="space-y-3 text-muted-foreground">
                      <p><strong>Test Execution Summary:</strong></p>
                      <p>• Total Cases: {dataPreview.testRail.totalCases} ({dataPreview.testRail.passed} passed, {dataPreview.testRail.failed} failed, {dataPreview.testRail.blocked} blocked)</p>
                      <p>• Pass Rate: {dataPreview.testRail.passRate}%</p>
                      
                      <p className="mt-3"><strong>Open Issues:</strong></p>
                      <p>• Critical Bugs: {dataPreview.jira.openBugs}</p>
                      <p>• Tasks In Progress: {dataPreview.jira.inProgress}</p>
                      
                      <p className="mt-3"><strong>Documents Updated:</strong></p>
                      {dataPreview.quip.documents.slice(0, 2).map((doc, index) => (
                        <p key={index}>• {doc.title} ({formatLastSync(doc.lastModified.toISOString())})</p>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <div>
              <RecentActivity />
            </div>
          </div>

          {/* Quick Actions */}
          <div className="mt-8">
            <QuickActions />
          </div>

          {/* System Logs */}
          <div className="mt-8">
            <SystemLogs />
          </div>
        </main>
      </div>
    </div>
  );
}

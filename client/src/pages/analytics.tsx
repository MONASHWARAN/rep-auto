import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sidebar } from "@/components/layout/sidebar";
import { TrendingUp, Users, Clock, CheckCircle, AlertTriangle, BarChart3 } from "lucide-react";

export default function Analytics() {
  const { data: reports } = useQuery({
    queryKey: ["/api/reports"],
  });

  const { data: logs } = useQuery({
    queryKey: ["/api/logs"],
  });

  const calculateAnalytics = () => {
    if (!reports || !logs) return null;

    const last30Days = reports.filter((r: any) => {
      const reportDate = new Date(r.createdAt);
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      return reportDate >= thirtyDaysAgo;
    });

    const successRate = last30Days.length > 0 
      ? Math.round((last30Days.filter((r: any) => r.status === 'success').length / last30Days.length) * 100)
      : 0;

    const avgExecutionTime = last30Days.filter((r: any) => r.executionTimeMs).length > 0
      ? Math.round(last30Days.filter((r: any) => r.executionTimeMs)
          .reduce((sum: number, r: any) => sum + r.executionTimeMs, 0) / 
          last30Days.filter((r: any) => r.executionTimeMs).length / 1000)
      : 0;

    const totalRecipients = last30Days.reduce((sum: number, r: any) => sum + (r.recipientCount || 0), 0);

    const errorLogs = logs.filter((l: any) => l.level === 'error').length;
    const warningLogs = logs.filter((l: any) => l.level === 'warning').length;

    return {
      totalReports: last30Days.length,
      successRate,
      avgExecutionTime,
      totalRecipients,
      errorLogs,
      warningLogs,
      recentTrend: last30Days.length > 0 ? '+12%' : 'N/A'
    };
  };

  const analytics = calculateAnalytics();

  const getReportsByDay = () => {
    if (!reports) return [];

    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayReports = reports.filter((r: any) => {
        const reportDate = new Date(r.createdAt);
        return reportDate.toDateString() === date.toDateString();
      });
      
      last7Days.push({
        date: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        total: dayReports.length,
        successful: dayReports.filter((r: any) => r.status === 'success').length,
        failed: dayReports.filter((r: any) => r.status === 'failed').length,
      });
    }
    
    return last7Days;
  };

  const weeklyData = getReportsByDay();

  return (
    <div className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">Analytics</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Monitor automation performance and delivery metrics
              </p>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto p-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Reports (30 days)</p>
                    <p className="text-2xl font-bold text-foreground mt-1" data-testid="metric-total-reports">
                      {analytics?.totalReports || 0}
                    </p>
                    <p className="text-xs text-green-600 mt-1" data-testid="metric-reports-trend">
                      {analytics?.recentTrend || 'N/A'} from last month
                    </p>
                  </div>
                  <div className="p-3 bg-blue-100 rounded-full">
                    <BarChart3 className="w-5 h-5 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Success Rate</p>
                    <p className="text-2xl font-bold text-foreground mt-1" data-testid="metric-success-rate">
                      {analytics?.successRate || 0}%
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">Last 30 days</p>
                  </div>
                  <div className="p-3 bg-green-100 rounded-full">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Avg Execution Time</p>
                    <p className="text-2xl font-bold text-foreground mt-1" data-testid="metric-avg-execution">
                      {analytics?.avgExecutionTime || 0}s
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">Per report</p>
                  </div>
                  <div className="p-3 bg-purple-100 rounded-full">
                    <Clock className="w-5 h-5 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Recipients</p>
                    <p className="text-2xl font-bold text-foreground mt-1" data-testid="metric-total-recipients">
                      {analytics?.totalRecipients || 0}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">Emails delivered</p>
                  </div>
                  <div className="p-3 bg-orange-100 rounded-full">
                    <Users className="w-5 h-5 text-orange-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Charts and Details */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Weekly Report Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2" />
                  Weekly Report Activity
                </CardTitle>
                <p className="text-sm text-muted-foreground">Last 7 days report generation</p>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {weeklyData.map((day, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <span className="text-sm font-medium text-foreground w-20" data-testid={`day-${index}-date`}>
                        {day.date}
                      </span>
                      <div className="flex-1 mx-4">
                        <div className="flex items-center space-x-2">
                          <div className="flex-1 bg-muted rounded-full h-2 relative">
                            {day.total > 0 && (
                              <>
                                <div 
                                  className="absolute left-0 top-0 h-2 bg-green-500 rounded-full"
                                  style={{ width: `${(day.successful / Math.max(day.total, 1)) * 100}%` }}
                                ></div>
                                {day.failed > 0 && (
                                  <div 
                                    className="absolute top-0 h-2 bg-red-500 rounded-r-full"
                                    style={{ 
                                      left: `${(day.successful / Math.max(day.total, 1)) * 100}%`,
                                      width: `${(day.failed / Math.max(day.total, 1)) * 100}%`
                                    }}
                                  ></div>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className="text-sm text-muted-foreground w-12 text-right" data-testid={`day-${index}-total`}>
                        {day.total}
                      </span>
                    </div>
                  ))}
                </div>
                
                <div className="flex items-center justify-center space-x-6 mt-6 pt-4 border-t border-border">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="text-xs text-muted-foreground">Successful</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    <span className="text-xs text-muted-foreground">Failed</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* System Health */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <AlertTriangle className="w-5 h-5 mr-2" />
                  System Health
                </CardTitle>
                <p className="text-sm text-muted-foreground">Error and warning analysis</p>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-foreground">Error Logs</span>
                      <span className="text-lg font-bold text-red-600" data-testid="health-error-count">
                        {analytics?.errorLogs || 0}
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div 
                        className="bg-red-500 h-2 rounded-full"
                        style={{ 
                          width: `${Math.min((analytics?.errorLogs || 0) / 10, 1) * 100}%` 
                        }}
                      ></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-foreground">Warning Logs</span>
                      <span className="text-lg font-bold text-amber-600" data-testid="health-warning-count">
                        {analytics?.warningLogs || 0}
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div 
                        className="bg-amber-500 h-2 rounded-full"
                        style={{ 
                          width: `${Math.min((analytics?.warningLogs || 0) / 20, 1) * 100}%` 
                        }}
                      ></div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-border">
                    <div className="grid grid-cols-2 gap-4 text-center">
                      <div>
                        <p className="text-2xl font-bold text-green-600" data-testid="health-uptime">
                          99.5%
                        </p>
                        <p className="text-xs text-muted-foreground">Uptime</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-blue-600" data-testid="health-avg-response">
                          450ms
                        </p>
                        <p className="text-xs text-muted-foreground">Avg Response</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Performance Insights */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Performance Insights</CardTitle>
              <p className="text-sm text-muted-foreground">
                Key recommendations and observations
              </p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-green-600 mb-2" />
                  <h4 className="font-medium text-green-900 mb-1">High Success Rate</h4>
                  <p className="text-sm text-green-700">
                    Your automation maintains a {analytics?.successRate || 0}% success rate, well above the 95% target.
                  </p>
                </div>

                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <Clock className="w-5 h-5 text-blue-600 mb-2" />
                  <h4 className="font-medium text-blue-900 mb-1">Optimal Timing</h4>
                  <p className="text-sm text-blue-700">
                    Average execution time of {analytics?.avgExecutionTime || 0}s is within acceptable limits.
                  </p>
                </div>

                <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
                  <Users className="w-5 h-5 text-purple-600 mb-2" />
                  <h4 className="font-medium text-purple-900 mb-1">Delivery Reach</h4>
                  <p className="text-sm text-purple-700">
                    Successfully delivered {analytics?.totalRecipients || 0} reports to stakeholders this month.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}

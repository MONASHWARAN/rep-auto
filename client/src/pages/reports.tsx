import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sidebar } from "@/components/layout/sidebar";
import { CheckCircle, AlertTriangle, Clock, FileText, Eye, Download } from "lucide-react";

export default function Reports() {
  const { data: reports, isLoading } = useQuery({
    queryKey: ["/api/reports"],
    refetchInterval: 30000,
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'failed':
        return <AlertTriangle className="w-4 h-4 text-red-600" />;
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-600" />;
      default:
        return <Clock className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-green-100 text-green-800">Success</Badge>;
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>;
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const formatDuration = (ms: number | null) => {
    if (!ms) return 'N/A';
    
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  };

  return (
    <div className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">Report Templates</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Manage and view generated reports
              </p>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Reports List */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <FileText className="w-5 h-5 mr-2" />
                    Generated Reports
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    History of all generated reports
                  </p>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="space-y-4">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="animate-pulse flex items-center space-x-4 p-4 border border-border rounded-lg">
                          <div className="w-8 h-8 bg-muted rounded-full"></div>
                          <div className="flex-1">
                            <div className="h-4 bg-muted rounded w-3/4"></div>
                            <div className="h-3 bg-muted rounded w-1/2 mt-2"></div>
                          </div>
                          <div className="w-16 h-6 bg-muted rounded"></div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {reports?.map((report: any) => (
                        <div key={report.id} className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors">
                          <div className="flex items-center space-x-4">
                            <div className="w-8 h-8 bg-background rounded-full flex items-center justify-center">
                              {getStatusIcon(report.status)}
                            </div>
                            <div>
                              <div className="flex items-center space-x-3 mb-1">
                                <h4 className="font-medium text-foreground" data-testid={`report-title-${report.id}`}>
                                  {report.type === 'manual' ? 'Manual' : 'Scheduled'} Report
                                </h4>
                                {getStatusBadge(report.status)}
                              </div>
                              <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                                <span data-testid={`report-date-${report.id}`}>
                                  {formatDate(report.createdAt)}
                                </span>
                                <span>•</span>
                                <span data-testid={`report-duration-${report.id}`}>
                                  {formatDuration(report.executionTimeMs)}
                                </span>
                                {report.recipientCount > 0 && (
                                  <>
                                    <span>•</span>
                                    <span data-testid={`report-recipients-${report.id}`}>
                                      {report.recipientCount} recipients
                                    </span>
                                  </>
                                )}
                              </div>
                              {report.errorMessage && (
                                <p className="text-sm text-red-600 mt-1" data-testid={`report-error-${report.id}`}>
                                  {report.errorMessage}
                                </p>
                              )}
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              data-testid={`button-view-report-${report.id}`}
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              View
                            </Button>
                            {report.status === 'success' && (
                              <Button 
                                variant="ghost" 
                                size="sm"
                                data-testid={`button-download-report-${report.id}`}
                              >
                                <Download className="w-4 h-4 mr-1" />
                                Export
                              </Button>
                            )}
                          </div>
                        </div>
                      )) || (
                        <div className="text-center py-8">
                          <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                          <p className="text-muted-foreground">No reports generated yet</p>
                          <p className="text-sm text-muted-foreground mt-1">
                            Reports will appear here once they are generated
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Report Statistics */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Report Statistics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Total Reports</span>
                      <span className="font-semibold" data-testid="total-reports">
                        {reports?.length || 0}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Successful</span>
                      <span className="font-semibold text-green-600" data-testid="successful-reports">
                        {reports?.filter((r: any) => r.status === 'success').length || 0}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Failed</span>
                      <span className="font-semibold text-red-600" data-testid="failed-reports">
                        {reports?.filter((r: any) => r.status === 'failed').length || 0}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Pending</span>
                      <span className="font-semibold text-yellow-600" data-testid="pending-reports">
                        {reports?.filter((r: any) => r.status === 'pending').length || 0}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Report Template</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Email template settings
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Include Charts</span>
                      <Badge variant="outline" data-testid="template-charts">Enabled</Badge>
                    </div>
                    
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Template Type</span>
                      <Badge variant="outline" data-testid="template-type">HTML</Badge>
                    </div>
                    
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Attachments</span>
                      <Badge variant="outline" data-testid="template-attachments">None</Badge>
                    </div>
                  </div>
                  
                  <Button variant="outline" className="w-full mt-4" data-testid="button-customize-template">
                    Customize Template
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

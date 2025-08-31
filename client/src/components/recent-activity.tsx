import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, AlertTriangle, Clock } from "lucide-react";

export function RecentActivity() {
  const { data: reports, isLoading } = useQuery({
    queryKey: ["/api/reports"],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const { data: status } = useQuery({
    queryKey: ["/api/status"],
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  const getStatusIcon = (reportStatus: string) => {
    switch (reportStatus) {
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

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const getNextRunDisplay = () => {
    if (!status?.nextScheduledRun) return "Not scheduled";
    
    const nextRun = new Date(status.nextScheduledRun);
    const now = new Date();
    const diff = nextRun.getTime() - now.getTime();
    
    if (diff < 24 * 60 * 60 * 1000) { // Less than 24 hours
      const hours = Math.floor(diff / (60 * 60 * 1000));
      const minutes = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
      return `${hours}h ${minutes}m`;
    }
    
    return nextRun.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-6">
      {/* Recent Reports */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Reports</CardTitle>
          <p className="text-sm text-muted-foreground">Last 5 generated reports</p>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="animate-pulse flex items-center space-x-3">
                  <div className="w-8 h-8 bg-muted rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-muted rounded w-3/4"></div>
                    <div className="h-3 bg-muted rounded w-1/2 mt-1"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {reports?.slice(0, 5).map((report: any) => (
                <div key={report.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-background rounded-full flex items-center justify-center mr-3">
                      {getStatusIcon(report.status)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground" data-testid={`report-name-${report.id}`}>
                        {report.type === 'manual' ? 'Manual' : 'Daily'} Report - {formatDate(report.createdAt)}
                      </p>
                      <p className="text-xs text-muted-foreground" data-testid={`report-details-${report.id}`}>
                        {report.emailStatus === 'sent' 
                          ? `Sent to ${report.recipientCount} recipients` 
                          : report.errorMessage || 'Processing...'}
                      </p>
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    data-testid={`button-view-report-${report.id}`}
                  >
                    View
                  </Button>
                </div>
              )) || (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No reports generated yet
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Next Scheduled Run */}
      <Card>
        <CardHeader>
          <CardTitle>Schedule Settings</CardTitle>
          <p className="text-sm text-muted-foreground">Automated report delivery</p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
              <div>
                <p className="text-sm font-medium text-foreground">Next Scheduled Run</p>
                <p className="text-xs text-muted-foreground" data-testid="next-run-time">
                  {getNextRunDisplay()}
                </p>
              </div>
              <Clock className="w-5 h-5 text-muted-foreground" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

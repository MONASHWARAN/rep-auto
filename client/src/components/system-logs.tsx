import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export function SystemLogs() {
  const { toast } = useToast();
  
  const { data: logs, isLoading } = useQuery({
    queryKey: ["/api/logs"],
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  const clearLogsMutation = useMutation({
    mutationFn: () => apiRequest("DELETE", "/api/logs"),
    onSuccess: () => {
      toast({
        title: "Logs cleared",
        description: "All system logs have been cleared.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/logs"] });
    },
    onError: (error: any) => {
      toast({
        title: "Clear failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'error':
        return 'destructive';
      case 'warning':
        return 'secondary';
      case 'info':
        return 'default';
      default:
        return 'outline';
    }
  };

  const getStatusIndicatorClass = (level: string) => {
    switch (level) {
      case 'error':
        return 'status-error';
      case 'warning':
        return 'status-warning';
      case 'info':
        return 'status-success';
      default:
        return 'status-idle';
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { 
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>System Logs</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Real-time system activity and error tracking
            </p>
          </div>
          <div className="flex space-x-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/logs"] })}
              data-testid="button-refresh-logs"
            >
              Refresh
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => clearLogsMutation.mutate()}
              disabled={clearLogsMutation.isPending}
              data-testid="button-clear-logs"
            >
              {clearLogsMutation.isPending ? 'Clearing...' : 'Clear Logs'}
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse flex items-start space-x-3">
                <div className="w-16 h-6 bg-muted rounded"></div>
                <div className="w-2 h-2 bg-muted rounded-full mt-2"></div>
                <div className="flex-1 h-4 bg-muted rounded"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {logs?.map((log: any) => (
              <div key={log.id} className="flex items-start space-x-3 text-sm">
                <Badge variant="outline" className="text-xs font-mono">
                  {formatTime(log.createdAt)}
                </Badge>
                <span className={`status-indicator ${getStatusIndicatorClass(log.level)} mt-1.5`}></span>
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <Badge variant={getLevelColor(log.level)} className="text-xs">
                      {log.source}
                    </Badge>
                    <span className="text-foreground" data-testid={`log-message-${log.id}`}>
                      {log.message}
                    </span>
                  </div>
                  {log.metadata && Object.keys(log.metadata).length > 0 && (
                    <details className="mt-1">
                      <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                        Show details
                      </summary>
                      <pre className="text-xs text-muted-foreground mt-1 bg-muted/50 p-2 rounded overflow-x-auto">
                        {JSON.stringify(log.metadata, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              </div>
            )) || (
              <p className="text-sm text-muted-foreground text-center py-4">
                No logs available
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

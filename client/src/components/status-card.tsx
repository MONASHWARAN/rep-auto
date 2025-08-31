import { CheckCircle, Clock } from "lucide-react";

interface StatusCardProps {
  title: string;
  status: string;
  lastSync: string;
  isConnected: boolean;
  iconColor: string;
}

export function StatusCard({ title, status, lastSync, isConnected, iconColor }: StatusCardProps) {
  return (
    <div className="bg-card rounded-lg border border-border p-6 card-hover">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold text-foreground mt-1" data-testid={`status-${title.toLowerCase()}`}>
            {status}
          </p>
          <p className="text-xs text-muted-foreground mt-1" data-testid={`sync-${title.toLowerCase()}`}>
            {lastSync}
          </p>
        </div>
        <div className={`p-3 rounded-full ${isConnected ? 'bg-green-100' : 'bg-red-100'}`}>
          {isConnected ? (
            <CheckCircle className={`w-5 h-5 ${iconColor}`} />
          ) : (
            <Clock className={`w-5 h-5 ${iconColor}`} />
          )}
        </div>
      </div>
    </div>
  );
}

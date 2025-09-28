import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MessageSquare, Clock } from 'lucide-react';

interface GlossDisplayProps {
  currentGloss: string;
  recentGlosses: Array<{ gloss: string; timestamp: number; confidence?: number }>;
  isDetecting: boolean;
}

export const GlossDisplay = ({ currentGloss, recentGlosses, isDetecting }: GlossDisplayProps) => {
  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <Card className="p-6 bg-gradient-to-br from-background to-muted">
      <div className="flex items-center gap-2 mb-4">
        <MessageSquare className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold">Detected Signs</h2>
      </div>

      {/* Current Detection */}
      <div className="mb-6">
        <div className="text-sm text-muted-foreground mb-2">Current Detection:</div>
        <div className="relative">
          {currentGloss ? (
            <div className="bg-gloss-bg text-gloss-text px-6 py-4 rounded-lg text-center">
              <div className="text-2xl font-bold tracking-wide">
                {currentGloss}
              </div>
            </div>
          ) : (
            <div className="bg-muted px-6 py-4 rounded-lg text-center border-2 border-dashed border-border">
              <div className="text-muted-foreground">
                {isDetecting ? 'Watching for signs...' : 'Start camera to begin detection'}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Detections */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <div className="text-sm text-muted-foreground">Recent Detections:</div>
        </div>
        
        {recentGlosses.length > 0 ? (
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {recentGlosses.slice(-10).reverse().map((detection, index) => (
              <div
                key={`${detection.timestamp}-${index}`}
                className="flex items-center justify-between p-3 bg-card rounded-lg border transition-colors hover:bg-muted/50"
              >
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className="font-mono">
                    {detection.gloss}
                  </Badge>
                  {detection.confidence && (
                    <div className="text-xs text-muted-foreground">
                      {Math.round(detection.confidence * 100)}% confidence
                    </div>
                  )}
                </div>
                <div className="text-xs text-muted-foreground">
                  {formatTime(detection.timestamp)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No signs detected yet</p>
            <p className="text-xs mt-1">Position your hands in view of the camera</p>
          </div>
        )}
      </div>
    </Card>
  );
};
import { useState, useCallback } from 'react';
import { WebcamCapture } from '@/components/WebcamCapture';
import { GlossDisplay } from '@/components/GlossDisplay';
import { detectASLSign, type ASLGloss } from '@/lib/aslDetection';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Hand, Brain, Zap } from 'lucide-react';

interface GlossDetection {
  gloss: string;
  timestamp: number;
  confidence?: number;
}

const Index = () => {
  const [isDetecting, setIsDetecting] = useState(false);
  const [currentGloss, setCurrentGloss] = useState<string>('');
  const [recentGlosses, setRecentGlosses] = useState<GlossDetection[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const handleFrameCapture = useCallback(async (imageData: string) => {
    if (!isDetecting || isProcessing) return;

    setIsProcessing(true);
    try {
      const result = await detectASLSign(imageData);
      
      if (result.gloss) {
        setCurrentGloss(result.gloss);
        setRecentGlosses(prev => [...prev, {
          gloss: result.gloss,
          timestamp: Date.now(),
          confidence: result.confidence
        }]);
      } else {
        setCurrentGloss('');
      }
    } catch (error) {
      console.error('Detection error:', error);
      toast({
        title: "Detection Error",
        description: "Failed to process the frame. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  }, [isDetecting, isProcessing, toast]);

  const toggleDetection = () => {
    setIsDetecting(!isDetecting);
    if (!isDetecting) {
      setCurrentGloss('');
      toast({
        title: "Detection Started",
        description: "ASL sign detection is now active.",
      });
    } else {
      toast({
        title: "Detection Stopped",
        description: "ASL sign detection has been paused.",
      });
    }
  };

  const clearHistory = () => {
    setRecentGlosses([]);
    setCurrentGloss('');
    toast({
      title: "History Cleared",
      description: "All detection history has been cleared.",
    });
  };

  return (
    <div className="min-h-screen bg-[var(--gradient-subtle)] p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="p-3 bg-primary rounded-xl">
              <Hand className="h-8 w-8 text-primary-foreground" />
            </div>
            <h1 className="text-4xl font-bold bg-[var(--gradient-primary)] bg-clip-text text-transparent">
              ASL Sign Detector
            </h1>
          </div>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Real-time American Sign Language detection using computer vision. 
            Position yourself in front of the camera and start signing.
          </p>
        </div>

        {/* Status Cards */}
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          <Card className="p-4 text-center">
            <Brain className="h-8 w-8 text-primary mx-auto mb-2" />
            <div className="text-2xl font-bold">{recentGlosses.length}</div>
            <div className="text-sm text-muted-foreground">Signs Detected</div>
          </Card>
          
          <Card className="p-4 text-center">
            <Zap className="h-8 w-8 text-accent mx-auto mb-2" />
            <div className="text-2xl font-bold">
              {isDetecting ? (isProcessing ? 'Processing' : 'Active') : 'Idle'}
            </div>
            <div className="text-sm text-muted-foreground">Detection Status</div>
          </Card>
          
          <Card className="p-4 text-center">
            <Hand className="h-8 w-8 text-gloss-bg mx-auto mb-2" />
            <div className="text-2xl font-bold">30</div>
            <div className="text-sm text-muted-foreground">Vocabulary Size</div>
          </Card>
        </div>

        {/* Control Panel */}
        <Card className="p-6 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Button
                onClick={toggleDetection}
                size="lg"
                className={isDetecting ? "bg-destructive hover:bg-destructive/90" : ""}
              >
                {isDetecting ? 'Stop Detection' : 'Start Detection'}
              </Button>
              
              <Badge variant={isDetecting ? "default" : "secondary"}>
                {isDetecting ? 'Detecting' : 'Paused'}
              </Badge>
            </div>
            
            <Button
              onClick={clearHistory}
              variant="outline"
              disabled={recentGlosses.length === 0}
            >
              Clear History
            </Button>
          </div>
        </Card>

        {/* Main Content */}
        <div className="grid lg:grid-cols-2 gap-8">
          <WebcamCapture
            onFrameCapture={handleFrameCapture}
            isDetecting={isDetecting}
          />
          
          <GlossDisplay
            currentGloss={currentGloss}
            recentGlosses={recentGlosses}
            isDetecting={isDetecting}
          />
        </div>

        {/* Footer Info */}
        <Card className="mt-8 p-6 bg-muted/50">
          <div className="text-center text-sm text-muted-foreground">
            <p className="mb-2">
              <strong>Demo Mode:</strong> This is a demonstration interface. 
              In production, this would be connected to a trained ASL recognition model.
            </p>
            <p>
              The app captures frames every second and processes them for sign detection. 
              Results are displayed in real-time with confidence scores.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Index;

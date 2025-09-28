import { useRef, useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Camera, Square, Play } from 'lucide-react';

interface WebcamCaptureProps {
  onFrameCapture: (imageData: string) => void;
  isDetecting: boolean;
}

export const WebcamCapture = ({ onFrameCapture, isDetecting }: WebcamCaptureProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isStreamActive, setIsStreamActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const startCamera = useCallback(async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user'
        }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsStreamActive(true);
      }
    } catch (err) {
      setError('Failed to access camera. Please ensure camera permissions are granted.');
      console.error('Camera access error:', err);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setIsStreamActive(false);
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const captureFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !isStreamActive) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (!ctx) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);

    const imageData = canvas.toDataURL('image/jpeg', 0.8);
    onFrameCapture(imageData);
  }, [isStreamActive, onFrameCapture]);

  const startDetection = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    
    // Capture frame immediately
    captureFrame();
    
    // Then capture every second
    intervalRef.current = setInterval(captureFrame, 1000);
  }, [captureFrame]);

  const stopDetection = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (isDetecting && isStreamActive) {
      startDetection();
    } else {
      stopDetection();
    }

    return () => stopDetection();
  }, [isDetecting, isStreamActive, startDetection, stopDetection]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  return (
    <Card className="p-6 bg-gradient-to-br from-background to-muted">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Camera className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Camera Feed</h2>
        </div>
        <Badge 
          variant={isStreamActive ? "default" : "secondary"}
          className={isStreamActive ? "bg-status-active text-white" : ""}
        >
          {isStreamActive ? 'Live' : 'Inactive'}
        </Badge>
      </div>

      <div className="relative">
        <div className="relative bg-camera-bg rounded-lg overflow-hidden border-2 border-camera-border shadow-[var(--shadow-camera)]">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-[360px] object-cover ${!isStreamActive ? 'hidden' : ''}`}
            style={{ transform: 'scaleX(-1)' }} // Mirror the video
          />
          
          {!isStreamActive && (
            <div className="w-full h-[360px] flex items-center justify-center bg-muted">
              <div className="text-center">
                <Camera className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Camera not active</p>
              </div>
            </div>
          )}

          {isDetecting && isStreamActive && (
            <div className="absolute top-4 right-4">
              <div className="flex items-center gap-2 bg-gloss-bg text-gloss-text px-3 py-1 rounded-full text-sm font-medium">
                <div className="w-2 h-2 bg-status-active rounded-full animate-pulse"></div>
                Detecting
              </div>
            </div>
          )}
        </div>

        <canvas
          ref={canvasRef}
          className="hidden"
        />

        {error && (
          <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
            <p className="text-destructive text-sm">{error}</p>
          </div>
        )}

        <div className="flex gap-2 mt-4">
          {!isStreamActive ? (
            <Button 
              onClick={startCamera}
              className="flex items-center gap-2"
            >
              <Play className="h-4 w-4" />
              Start Camera
            </Button>
          ) : (
            <Button 
              onClick={stopCamera}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Square className="h-4 w-4" />
              Stop Camera
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
};
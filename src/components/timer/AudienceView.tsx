import { useEffect, useState, useRef } from 'react';
import { useTimer } from '@/hooks/useTimer';
import { useFullscreen } from '@/hooks/useFullscreen';
import { formatTime } from '@/lib/timerTypes';
import { Maximize2, Minimize2, Upload, X } from 'lucide-react';

const PDF_CHANNEL_NAME = 'presentation-pdf';

export function AudienceView() {
  const { state, remainingSeconds, countdownSeconds } = useTimer(false);
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfChannelRef = useRef<BroadcastChannel | null>(null);
  const pdfUrlRef = useRef<string | null>(null);

  // Keep pdfUrlRef in sync with pdfUrl state
  useEffect(() => {
    pdfUrlRef.current = pdfUrl;
  }, [pdfUrl]);

  // Initialize PDF from localStorage and set up BroadcastChannel
  useEffect(() => {
    // Load saved PDF from localStorage
    const savedPdf = localStorage.getItem('presentation-pdf');
    if (savedPdf) {
      setPdfUrl(savedPdf);
    }

    // Set up BroadcastChannel for PDF sync
    if ('BroadcastChannel' in window) {
      pdfChannelRef.current = new BroadcastChannel(PDF_CHANNEL_NAME);
      pdfChannelRef.current.onmessage = (event) => {
        if (event.data.type === 'PDF_UPDATE') {
          setPdfUrl(event.data.url);
        } else if (event.data.type === 'PDF_CLEAR') {
          setPdfUrl(null);
        } else if (event.data.type === 'PDF_REQUEST') {
          // Another window is asking for the current PDF
          // Use ref to get current value and avoid stale closure
          if (pdfUrlRef.current) {
            pdfChannelRef.current?.postMessage({ type: 'PDF_UPDATE', url: pdfUrlRef.current });
          }
        }
      };

      // Request current PDF from other windows
      pdfChannelRef.current.postMessage({ type: 'PDF_REQUEST' });
    }

    return () => {
      pdfChannelRef.current?.close();
    };
  }, []);

  // Keyboard controls for fullscreen only
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyF') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.code === 'KeyU' && !isFullscreen) {
        e.preventDefault();
        setShowUpload(prev => !prev);
      } else if (e.code === 'Escape') {
        setShowUpload(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleFullscreen, isFullscreen]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setPdfUrl(dataUrl);
        localStorage.setItem('presentation-pdf', dataUrl);
        pdfChannelRef.current?.postMessage({ type: 'PDF_UPDATE', url: dataUrl });
        setShowUpload(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearPdf = () => {
    setPdfUrl(null);
    localStorage.removeItem('presentation-pdf');
    pdfChannelRef.current?.postMessage({ type: 'PDF_CLEAR' });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const showTimer = state === 'COUNTDOWN' || state === 'RUNNING' || state === 'TIME_UP';
  const isTimeUp = state === 'TIME_UP' || remainingSeconds <= 0;

  return (
    <div className="fullscreen-view select-none">
      {/* PDF Display - 16:9 aspect ratio */}
      {pdfUrl && (
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <div className="relative w-full h-full max-w-[177.78vh] max-h-[56.25vw]">
            <object
              data={pdfUrl}
              type="application/pdf"
              className="w-full h-full rounded-lg"
              style={{ aspectRatio: '16/9' }}
            >
              <p className="text-muted-foreground text-center">
                Unable to display PDF. Please use a browser that supports PDF viewing.
              </p>
            </object>
          </div>
        </div>
      )}

      {/* Upload controls - only visible when not in fullscreen or when showUpload is true */}
      {!isFullscreen && (
        <div className="absolute top-4 left-4 z-20 flex gap-2">
          <button
            onClick={() => setShowUpload(prev => !prev)}
            className="p-2 rounded-lg bg-secondary/80 hover:bg-secondary transition-colors opacity-60 hover:opacity-100"
            aria-label="Upload PDF"
            title="Upload PDF (U)"
          >
            <Upload className="w-4 h-4 text-foreground" />
          </button>
          {pdfUrl && (
            <button
              onClick={clearPdf}
              className="p-2 rounded-lg bg-destructive/80 hover:bg-destructive transition-colors opacity-60 hover:opacity-100"
              aria-label="Clear PDF"
              title="Clear PDF"
            >
              <X className="w-4 h-4 text-foreground" />
            </button>
          )}
        </div>
      )}

      {/* Upload dialog */}
      {showUpload && !isFullscreen && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-30">
          <div className="bg-card p-6 rounded-lg shadow-lg max-w-md w-full mx-4">
            <h2 className="text-lg font-semibold mb-4">Upload Presentation PDF</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Select a PDF file to display in 16:9 aspect ratio. The PDF will be synchronized across all audience views.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              onChange={handleFileUpload}
              className="w-full text-sm text-foreground file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-primary file:text-primary-foreground file:cursor-pointer hover:file:bg-primary/90"
            />
            <div className="flex justify-end mt-4">
              <button
                onClick={() => setShowUpload(false)}
                className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle fullscreen toggle */}
      <button
        onClick={toggleFullscreen}
        className="absolute top-4 right-4 p-2 rounded-lg opacity-30 hover:opacity-60 transition-opacity z-10"
        aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
      >
        {isFullscreen ? (
          <Minimize2 className="w-4 h-4 text-muted-foreground" />
        ) : (
          <Maximize2 className="w-4 h-4 text-muted-foreground" />
        )}
      </button>

      {/* Waiting state - only show if no PDF */}
      {state === 'IDLE' && !pdfUrl && (
        <div className="flex flex-col items-center justify-center opacity-40">
          <div className="w-16 h-16 border-2 border-muted-foreground rounded-full flex items-center justify-center">
            <div className="w-0 h-0 border-l-[12px] border-l-muted-foreground border-y-[8px] border-y-transparent ml-1" />
          </div>
          <p className="control-hint mt-4">Waiting to start...</p>
        </div>
      )}

      {/* Countdown overlay */}
      {state === 'COUNTDOWN' && (
        <div 
          key={countdownSeconds}
          className="timer-display text-[25vw] font-bold text-foreground/20 countdown-pulse z-10"
        >
          {countdownSeconds}
        </div>
      )}

      {/* Timer at bottom - audience view */}
      {showTimer && (
        <div 
          className={`audience-timer timer-display text-[4vw] font-bold transition-colors duration-300 z-10 ${
            isTimeUp 
              ? 'text-timer-danger flash-animation' 
              : 'text-foreground/50'
          }`}
        >
          {formatTime(remainingSeconds)}
        </div>
      )}

      {/* Subtle corner indicator */}
      <div className="absolute bottom-4 left-4 opacity-30 z-10">
        <span className="control-hint text-xs">Audience View</span>
      </div>
    </div>
  );
}

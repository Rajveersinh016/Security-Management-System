import { useEffect, useRef, useState, useCallback } from 'react';
import { Camera, RotateCcw, Video, VideoOff, RefreshCw, AlertCircle } from 'lucide-react';

interface CameraCaptureProps {
  onCapture: (photoDataUrl: string | null) => void;
  initialPhoto?: string | null;
  disabled?: boolean;
}

const LAST_CAMERA_KEY = 'pgp_last_camera_id';
const MAX_AUTO_RETRIES = 3;

export default function CameraCapture({ onCapture, initialPhoto, disabled = false }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const activeDeviceIdRef = useRef<string>(localStorage.getItem(LAST_CAMERA_KEY) || '');
  const isInitializingRef = useRef<boolean>(false);
  const retryCountRef = useRef<number>(0);

  const [status, setStatus] = useState<'loading' | 'ready' | 'captured' | 'error'>('loading');
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(initialPhoto ?? null);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(() => activeDeviceIdRef.current);
  const [message, setMessage] = useState('Initializing camera…');
  const [errorType, setErrorType] = useState<'not_found' | 'permission_denied' | 'busy' | 'failed' | null>(null);

  // Safely stop active stream tracks
  const stopStream = useCallback((reason: string = 'User Action / Unmount') => {
    console.log(`[CameraDebug] Cleanup executed. Reason: ${reason}`);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        console.log(`[CameraDebug] Stopping track: ${track.label} (ID: ${track.id}, state: ${track.readyState})`);
        try {
          track.stop();
        } catch (e) {
          console.warn('[CameraDebug] Error stopping track:', e);
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
  }, []);

  // Enumerate connected video devices without destroying active streams
  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) {
      console.warn('[CameraDebug] enumerateDevices API unsupported');
      setCameras([]);
      return [];
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter((d) => d.kind === 'videoinput');
      console.log(`[CameraDebug] Devices found: ${videoDevices.length}`, videoDevices.map(d => ({ id: d.deviceId, label: d.label })));
      setCameras(videoDevices);
      return videoDevices;
    } catch (err) {
      console.error('[CameraDebug] Error enumerating devices:', err);
      setCameras([]);
      return [];
    }
  }, []);

  // Primary Camera Start Routine (with Auto-Retry)
  const startCamera = useCallback(async (deviceIdToUse?: string) => {
    if (isInitializingRef.current) {
      console.log('[CameraDebug] Initialization already in progress. Skipping duplicate call.');
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      console.error('[CameraDebug] getUserMedia API unsupported in browser');
      setStatus('error');
      setErrorType('not_found');
      setMessage('Camera Not Found (API unsupported in browser)');
      return;
    }

    isInitializingRef.current = true;
    console.log('[CameraDebug] Starting camera initialization...');
    stopStream('Starting new stream');
    setStatus('loading');
    setMessage('Connecting to camera…');
    setErrorType(null);

    const targetDeviceId = deviceIdToUse || activeDeviceIdRef.current || localStorage.getItem(LAST_CAMERA_KEY) || '';
    console.log(`[CameraDebug] Target camera deviceId: "${targetDeviceId}"`);

    const attemptGetUserMedia = async (attemptsRemaining: number): Promise<boolean> => {
      try {
        const constraints: MediaStreamConstraints = {
          audio: false,
          video: targetDeviceId
            ? { deviceId: { exact: targetDeviceId } }
            : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        };

        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia(constraints);
        } catch (err) {
          // If exact deviceId constraint failed, fallback to generic video: true
          if (targetDeviceId) {
            console.warn('[CameraDebug] Exact deviceId stream failed. Falling back to generic video constraint.', err);
            stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          } else {
            throw err;
          }
        }

        streamRef.current = stream;
        console.log(`[CameraDebug] getUserMedia success! Stream ID: ${stream.id}`);

        const activeTrack = stream.getVideoTracks()[0];
        if (activeTrack) {
          console.log(`[CameraDebug] Track State: ${activeTrack.readyState}, Label: "${activeTrack.label}"`);
          activeTrack.onended = () => {
            console.warn(`[CameraDebug] Track Ended event fired on track: ${activeTrack.label}`);
          };
        }

        // Attach stream to video element
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          try {
            await videoRef.current.play();
            console.log('[CameraDebug] Video preview play() succeeded');
          } catch (playErr) {
            console.warn('[CameraDebug] Video play() warning:', playErr);
          }
        }

        // Update active device ref & storage (without triggering state dependency loops)
        const actualDeviceId = activeTrack?.getSettings()?.deviceId || targetDeviceId || '';
        if (actualDeviceId) {
          activeDeviceIdRef.current = actualDeviceId;
          localStorage.setItem(LAST_CAMERA_KEY, actualDeviceId);
          setSelectedDeviceId(actualDeviceId);
        }

        // Populate device dropdown labels
        void refreshDevices();

        retryCountRef.current = 0;
        setStatus('ready');
        setMessage('Camera Connected');
        return true;
      } catch (err: unknown) {
        console.error(`[CameraDebug] getUserMedia attempt failed (${attemptsRemaining} retries left):`, err);

        if (attemptsRemaining > 0) {
          console.log(`[CameraDebug] Auto-retrying camera initialization in 500ms...`);
          await new Promise((resolve) => setTimeout(resolve, 500));
          return attemptGetUserMedia(attemptsRemaining - 1);
        }

        // Exhausted retries -> handle error
        stopStream('Initialization failed after retries');
        setStatus('error');

        const errorName = (err as { name?: string })?.name || '';
        if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError') {
          setErrorType('permission_denied');
          setMessage('Permission Denied: Please allow camera access in browser settings');
        } else if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError') {
          setErrorType('not_found');
          setMessage('Camera Not Found: No video camera detected');
        } else if (errorName === 'NotReadableError' || errorName === 'TrackStartError') {
          setErrorType('busy');
          setMessage('Camera Busy: Camera is in use by another application');
        } else {
          setErrorType('failed');
          setMessage('Camera Initialization Failed: Unable to start video stream');
        }
        return false;
      }
    };

    try {
      await attemptGetUserMedia(MAX_AUTO_RETRIES);
    } finally {
      isInitializingRef.current = false;
    }
  }, [stopStream, refreshDevices]);

  // Component Mount Effect — RUNS ONCE ON MOUNT
  useEffect(() => {
    console.log('[CameraDebug] Component mounted');

    if (initialPhoto) {
      setCapturedPhoto(initialPhoto);
      setStatus('captured');
      setMessage('Photo Available');
      return;
    }

    // Initial camera startup
    void startCamera();

    // Hot-plugging devicechange listener
    const handleDeviceChange = async () => {
      console.log('[CameraDebug] devicechange event detected');
      const updatedDevices = await refreshDevices();

      // If active stream is live and healthy, DO NOT kill or set error state!
      const isStreamActive = streamRef.current && streamRef.current.active && streamRef.current.getVideoTracks().some((t) => t.readyState === 'live');
      if (isStreamActive) {
        console.log('[CameraDebug] Active stream is healthy. Preserving stream despite devicechange event.');
        return;
      }

      if (!updatedDevices.length) {
        console.warn('[CameraDebug] Zero video devices enumerated after devicechange.');
        stopStream('Device disconnected');
        setStatus('error');
        setErrorType('not_found');
        setMessage('Camera Not Found: Camera disconnected');
      } else {
        console.log('[CameraDebug] Re-initializing camera following devicechange...');
        void startCamera(updatedDevices[0]?.deviceId);
      }
    };

    if (navigator.mediaDevices?.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', handleDeviceChange);
    }

    // Cleanup ONLY executes when component unmounts
    return () => {
      console.log('[CameraDebug] Component unmounted');
      stopStream('Component unmounted');
      if (navigator.mediaDevices?.removeEventListener) {
        navigator.mediaDevices.removeEventListener('devicechange', handleDeviceChange);
      }
    };
  }, []); // Intentionally empty dependency array to prevent premature unmount cleanup!

  // Photo Capture
  const capturePhoto = () => {
    console.log('[CameraDebug] Capturing photo...');
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;

    const width = 400;
    const height = 500;
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context || video.readyState < 2) {
      console.error('[CameraDebug] Capture failed: Video readyState < 2');
      setStatus('error');
      setErrorType('failed');
      setMessage('Camera Capture Failed: Stream not ready');
      return;
    }

    const videoWidth = video.videoWidth || 640;
    const videoHeight = video.videoHeight || 480;
    const scale = Math.max(width / videoWidth, height / videoHeight);
    const drawWidth = videoWidth * scale;
    const drawHeight = videoHeight * scale;

    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(
      video,
      (width - drawWidth) / 2,
      (height - drawHeight) / 2,
      drawWidth,
      drawHeight
    );

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    console.log('[CameraDebug] Photo captured successfully. Data URL length:', dataUrl.length);
    setCapturedPhoto(dataUrl);
    onCapture(dataUrl);
    stopStream('Photo Captured');
    setStatus('captured');
    setMessage('Photo Captured Successfully');
  };

  // Retake Photo
  const retakePhoto = async () => {
    console.log('[CameraDebug] Retaking photo...');
    setCapturedPhoto(null);
    onCapture(null);
    await startCamera(activeDeviceIdRef.current || undefined);
  };

  return (
    <div className="camera-card">
      <div className="camera-stage relative overflow-hidden bg-slate-900 rounded-xl min-h-[260px] flex items-center justify-center">
        {/* VIDEO ELEMENT IS ALWAYS MOUNTED IN DOM TO PREVENT REF NULL RACE CONDITIONS */}
        <video
          ref={videoRef}
          className={`camera-video w-full h-[260px] object-cover rounded-xl ${status === 'ready' ? 'block' : 'hidden'}`}
          autoPlay
          playsInline
          muted
        />

        {status === 'loading' && (
          <div className="camera-placeholder flex flex-col items-center justify-center p-6 text-center text-slate-300">
            <RefreshCw className="animate-spin mb-3 text-blue-400" size={32} />
            <p className="font-medium text-sm">{message}</p>
          </div>
        )}

        {status === 'error' && (
          <div className="camera-placeholder error-state flex flex-col items-center justify-center p-6 text-center text-red-400">
            <AlertCircle className="mb-3" size={36} />
            <p className="font-semibold text-sm mb-1">{message}</p>
            <p className="text-xs text-slate-400 mb-4">
              {errorType === 'permission_denied' && 'Check browser icon in address bar to allow camera access.'}
              {errorType === 'busy' && 'Close Zoom, Teams, or other tabs using the camera.'}
              {errorType === 'not_found' && 'Ensure a USB or built-in webcam is plugged in.'}
              {errorType === 'failed' && 'Click Retry below to attempt re-connecting.'}
            </p>
            <button
              type="button"
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
              onClick={() => void startCamera(selectedDeviceId || undefined)}
            >
              <RefreshCw size={14} /> Retry Camera
            </button>
          </div>
        )}

        {(status === 'captured' || capturedPhoto) && capturedPhoto && (
          <img src={capturedPhoto} alt="Captured visitor" className="camera-image w-full h-[260px] object-cover rounded-xl" />
        )}
      </div>

      <canvas ref={canvasRef} className="hidden" />

      <div className="camera-controls mt-3 flex flex-col gap-2">
        {cameras.length > 1 && status !== 'captured' && (
          <label className="camera-selector flex items-center justify-between text-xs text-slate-300 bg-slate-800 p-2 rounded-lg">
            <span className="font-medium">Camera Device:</span>
            <select
              className="bg-slate-700 text-white border border-slate-600 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              value={selectedDeviceId}
              onChange={(e) => {
                const nextId = e.target.value;
                console.log(`[CameraDebug] User changed camera to: ${nextId}`);
                activeDeviceIdRef.current = nextId;
                setSelectedDeviceId(nextId);
                localStorage.setItem(LAST_CAMERA_KEY, nextId);
                void startCamera(nextId);
              }}
            >
              {cameras.map((d, idx) => (
                <option key={d.deviceId || idx} value={d.deviceId}>
                  {d.label || `Camera ${idx + 1}`}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="camera-actions flex items-center gap-2">
          {status === 'captured' ? (
            <button
              type="button"
              className="ghost-btn flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-xs font-medium transition cursor-pointer"
              onClick={() => void retakePhoto()}
              disabled={disabled}
            >
              <RotateCcw size={14} />
              Retake Photo
            </button>
          ) : (
            <button
              type="button"
              className="primary-btn flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              onClick={capturePhoto}
              disabled={disabled || status !== 'ready'}
            >
              <Camera size={14} />
              Capture Photo
            </button>
          )}
        </div>
      </div>

      <div className="camera-status-pill mt-2 flex items-center gap-1.5 text-[11px] text-slate-400">
        {status === 'ready' ? (
          <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
            <Video size={12} /> {message}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-slate-400">
            <VideoOff size={12} /> {message}
          </span>
        )}
      </div>
    </div>
  );
}



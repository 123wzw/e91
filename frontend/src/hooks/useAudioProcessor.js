import { useState, useRef, useCallback, useEffect } from 'react';

export function useAudioProcessor() {
  const [processingStatus, setProcessingStatus] = useState('idle');
  const [processingProgress, setProcessingProgress] = useState(0);
  const [audioData, setAudioData] = useState(null);
  const [error, setError] = useState(null);
  
  const workerRef = useRef(null);

  useEffect(() => {
    workerRef.current = new Worker(
      new URL('../workers/audioProcessor.worker.js', import.meta.url),
      { type: 'module' }
    );

    const worker = workerRef.current;

    worker.onmessage = (e) => {
      const { type, ...data } = e.data;

      switch (type) {
        case 'init-complete':
          setProcessingStatus('ready');
          break;
        case 'progress':
          setProcessingProgress(data.progress);
          break;
        case 'complete':
          const spectraArray = new Float32Array(data.spectra);
          setAudioData({
            spectra: spectraArray,
            totalFrames: data.totalFrames,
            spectrumSize: data.spectrumSize,
            sampleRate: data.sampleRate,
            fftSize: data.fftSize
          });
          setProcessingStatus('complete');
          setProcessingProgress(1);
          break;
        case 'error':
          setError(data.error);
          setProcessingStatus('error');
          break;
        default:
          break;
      }
    };

    worker.postMessage({ type: 'init' });

    return () => {
      worker.terminate();
    };
  }, []);

  const processAudio = useCallback((samples, sampleRate) => {
    setProcessingStatus('processing');
    setProcessingProgress(0);
    setError(null);
    
    workerRef.current.postMessage({
      type: 'process',
      samples,
      sampleRate
    });
  }, []);

  const reset = useCallback(() => {
    setAudioData(null);
    setProcessingStatus('ready');
    setProcessingProgress(0);
    setError(null);
  }, []);

  return {
    audioData,
    processingStatus,
    processingProgress,
    error,
    processAudio,
    reset
  };
}

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useAudioProcessor } from './hooks/useAudioProcessor.js';
import SpectrogramCanvas from './components/SpectrogramCanvas.jsx';
import FileUpload from './components/FileUpload.jsx';
import PlaybackControls from './components/PlaybackControls.jsx';
import PeakTable from './components/PeakTable.jsx';

function App() {
  const [file, setFile] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('idle');
  const [audioInfo, setAudioInfo] = useState(null);
  const [audioBuffer, setAudioBuffer] = useState(null);

  const audioContextRef = useRef(null);
  const sourceRef = useRef(null);
  const animationRef = useRef(null);
  const startTimeRef = useRef(0);

  const {
    audioData,
    processingStatus,
    processingProgress,
    error,
    processAudio,
    reset
  } = useAudioProcessor();

  const handleFileUpload = useCallback((uploadedFile) => {
    setFile(uploadedFile);
    setUploadStatus('uploading');
    reset();

    const formData = new FormData();
    formData.append('audio', uploadedFile);

    fetch('/api/upload', {
      method: 'POST',
      body: formData
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setUploadStatus('success');
          console.log('File uploaded:', data);
          loadAudioFile(uploadedFile);
        } else {
          setUploadStatus('error');
          console.error('Upload failed:', data.message);
        }
      })
      .catch(error => {
        setUploadStatus('error');
        console.error('Upload error:', error);
      });
  }, [reset]);

  const loadAudioFile = useCallback(async (audioFile) => {
    try {
      const arrayBuffer = await audioFile.arrayBuffer();
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const decodedBuffer = await audioContext.decodeAudioData(arrayBuffer);
      
      audioContextRef.current = audioContext;
      setAudioBuffer(decodedBuffer);
      
      const samples = decodedBuffer.getChannelData(0);
      const sampleRate = decodedBuffer.sampleRate;
      
      processAudio(samples, sampleRate);

      setDuration(decodedBuffer.duration);
      setAudioInfo({
        sampleRate: sampleRate + ' Hz',
        channels: decodedBuffer.numberOfChannels,
        duration: decodedBuffer.duration.toFixed(2) + ' s',
        fftSize: 2048
      });

    } catch (error) {
      console.error('Error loading audio file:', error);
    }
  }, [processAudio]);

  const togglePlayback = useCallback(() => {
    if (!audioBuffer || !audioContextRef.current || !audioData) return;

    if (isPlaying) {
      if (sourceRef.current) {
        sourceRef.current.stop();
        sourceRef.current = null;
      }
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      setIsPlaying(false);
    } else {
      const context = audioContextRef.current;
      const source = context.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(context.destination);
      
      source.onended = () => {
        setIsPlaying(false);
        setCurrentTime(0);
      };

      source.start(0, currentTime);
      sourceRef.current = source;
      startTimeRef.current = context.currentTime - currentTime;
      setIsPlaying(true);

      const updateTime = () => {
        if (context.state === 'running') {
          const elapsed = context.currentTime - startTimeRef.current;
          setCurrentTime(Math.min(elapsed, duration));
          if (elapsed < duration) {
            animationRef.current = requestAnimationFrame(updateTime);
          }
        }
      };
      animationRef.current = requestAnimationFrame(updateTime);
    }
  }, [isPlaying, audioBuffer, audioData, currentTime, duration]);

  const handleSeek = useCallback((newTime) => {
    if (isPlaying && sourceRef.current) {
      sourceRef.current.stop();
      sourceRef.current = null;
    }
    
    setCurrentTime(newTime);
    
    if (isPlaying && audioBuffer && audioContextRef.current) {
      const context = audioContextRef.current;
      const source = context.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(context.destination);
      source.start(0, newTime);
      sourceRef.current = source;
      startTimeRef.current = context.currentTime - newTime;
    }
  }, [isPlaying, audioBuffer]);

  useEffect(() => {
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      if (sourceRef.current) {
        sourceRef.current.stop();
      }
    };
  }, []);

  const getStatusText = () => {
    if (processingStatus === 'idle') return { text: '初始化中...', class: 'status-loading' };
    if (processingStatus === 'ready' && !file) return { text: '等待上传音频文件', class: 'status-loading' };
    if (uploadStatus === 'uploading') return { text: '上传中...', class: 'status-loading' };
    if (uploadStatus === 'error') return { text: '上传失败', class: 'status-error' };
    if (processingStatus === 'processing') {
      const percent = Math.round(processingProgress * 100);
      return { text: `处理中 ${percent}%`, class: 'status-loading' };
    }
    if (processingStatus === 'error') return { text: '处理失败', class: 'status-error' };
    if (processingStatus === 'complete') return { text: '就绪', class: 'status-ready' };
    return { text: '等待...', class: 'status-loading' };
  };

  const status = getStatusText();

  const currentPeaks = useMemo(() => {
    if (!audioData || !audioData.spectra || audioData.totalFrames === 0) {
      return [];
    }

    const frameIndex = Math.floor((currentTime / duration) * audioData.totalFrames);
    const safeFrameIndex = Math.min(Math.max(0, frameIndex), audioData.totalFrames - 1);
    const frameOffset = safeFrameIndex * audioData.spectrumSize;

    const peaks = [];
    const minDistance = 5;

    for (let i = 2; i < audioData.spectrumSize - 2; i++) {
      const idx = frameOffset + i;
      const val = audioData.spectra[idx];
      
      if (val > audioData.spectra[idx - 1] &&
          val > audioData.spectra[idx - 2] &&
          val > audioData.spectra[idx + 1] &&
          val > audioData.spectra[idx + 2] &&
          val > -60) {
        
        let isFarEnough = true;
        for (const peak of peaks) {
          if (Math.abs(peak.binIndex - i) < minDistance) {
            isFarEnough = false;
            if (val > peak.db) {
              peak.binIndex = i;
              peak.db = val;
            }
            break;
          }
        }
        
        if (isFarEnough) {
          peaks.push({ binIndex: i, db: val });
        }
      }
    }

    peaks.sort((a, b) => b.db - a.db);

    const nyquist = audioData.sampleRate / 2;
    const binWidth = nyquist / audioData.spectrumSize;

    return peaks.slice(0, 5).map(peak => ({
      frequency: peak.binIndex * binWidth,
      db: peak.db,
      binIndex: peak.binIndex
    }));
  }, [audioData, currentTime, duration]);

  return (
    <div className="app">
      <header className="header">
        <h1>🎵 音频频谱分析器</h1>
        <p>使用 Rust + WebAssembly 进行实时 FFT 频谱分析</p>
      </header>

      <main className="main-content">
        <FileUpload
          onFileUpload={handleFileUpload}
          file={file}
          uploadStatus={uploadStatus}
        />

        {processingStatus === 'processing' && (
          <div className="progress-section">
            <div className="progress-bar-container">
              <div 
                className="progress-fill-large" 
                style={{ width: `${processingProgress * 100}%` }}
              />
            </div>
            <p className="progress-text">
              正在处理音频... {Math.round(processingProgress * 100)}%
            </p>
          </div>
        )}

        {error && (
          <div className="error-message">
            处理出错: {error}
          </div>
        )}

        <section className="spectrogram-section">
          <div className="spectrogram-header">
            <h2>频率频谱图</h2>
            <span className={`status-badge ${status.class}`}>
              {status.text}
            </span>
          </div>

          <div className="canvas-container">
            <SpectrogramCanvas
              spectra={audioData?.spectra}
              totalFrames={audioData?.totalFrames}
              spectrumSize={audioData?.spectrumSize}
              currentTime={currentTime}
              duration={duration}
              sampleRate={audioData?.sampleRate}
              fftSize={2048}
            />
          </div>

          <div className="frequency-labels">
            <span>0 Hz</span>
            <span>{audioData?.sampleRate ? Math.floor(audioData.sampleRate / 4) : 0} Hz</span>
            <span>{audioData?.sampleRate ? Math.floor(audioData.sampleRate / 2) : 0} Hz (奈奎斯特频率)</span>
          </div>

          {audioData && audioBuffer && (
            <PlaybackControls
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              onTogglePlay={togglePlayback}
              onSeek={handleSeek}
            />
          )}

          {audioInfo && (
            <div className="info-section">
              <div className="info-card">
                <h4>采样率</h4>
                <p>{audioInfo.sampleRate}</p>
              </div>
              <div className="info-card">
                <h4>声道数</h4>
                <p>{audioInfo.channels}</p>
              </div>
              <div className="info-card">
                <h4>时长</h4>
                <p>{audioInfo.duration}</p>
              </div>
              <div className="info-card">
                <h4>FFT 大小</h4>
                <p>{audioInfo.fftSize}</p>
              </div>
            </div>
          )}
        </section>

        {audioData && (
          <PeakTable
            peaks={currentPeaks}
            currentTime={currentTime}
          />
        )}
      </main>
    </div>
  );
}

export default App;

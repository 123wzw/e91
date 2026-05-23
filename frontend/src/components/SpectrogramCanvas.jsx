import { useRef, useEffect } from 'react';

function SpectrogramCanvas({ spectra, totalFrames, spectrumSize, currentTime, duration, sampleRate, fftSize }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, width, height);

    if (!spectra || totalFrames === 0) {
      ctx.fillStyle = '#718096';
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('等待音频数据...', width / 2, height / 2);
      return;
    }

    const imageData = ctx.createImageData(width, height);
    const data = imageData.data;
    const numBins = spectrumSize;

    for (let x = 0; x < width; x++) {
      const frameIndex = Math.floor((x / width) * totalFrames);
      const safeFrameIndex = Math.min(frameIndex, totalFrames - 1);
      const frameOffset = safeFrameIndex * numBins;

      for (let y = 0; y < height; y++) {
        const binIndex = numBins - 1 - Math.floor((y / height) * numBins);
        const value = spectra[frameOffset + binIndex];

        const normalizedValue = (value + 100) / 100;
        const clampedValue = Math.max(0, Math.min(1, normalizedValue));

        const pixelIndex = (y * width + x) * 4;
        
        const color = getColor(clampedValue);
        data[pixelIndex] = color.r;
        data[pixelIndex + 1] = color.g;
        data[pixelIndex + 2] = color.b;
        data[pixelIndex + 3] = 255;
      }
    }

    ctx.putImageData(imageData, 0, 0);

    if (duration > 0) {
      const playheadX = (currentTime / duration) * width;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(playheadX, 0);
      ctx.lineTo(playheadX, height);
      ctx.stroke();
    }

  }, [spectra, totalFrames, spectrumSize, currentTime, duration, sampleRate, fftSize]);

  const getColor = (value) => {
    if (value < 0.2) {
      return { r: 0, g: 0, b: Math.floor(value * 5 * 128) };
    } else if (value < 0.4) {
      const t = (value - 0.2) / 0.2;
      return { r: 0, g: Math.floor(t * 128), b: Math.floor(128 + t * 127) };
    } else if (value < 0.6) {
      const t = (value - 0.4) / 0.2;
      return { r: 0, g: Math.floor(128 + t * 127), b: Math.floor(255 - t * 255) };
    } else if (value < 0.8) {
      const t = (value - 0.6) / 0.2;
      return { r: Math.floor(t * 255), g: 255, b: 0 };
    } else {
      const t = (value - 0.8) / 0.2;
      return { r: 255, g: Math.floor(255 - t * 128), b: 0 };
    }
  };

  return (
    <canvas
      ref={canvasRef}
      width={1000}
      height={400}
      className="spectrogram-canvas"
    />
  );
}

export default SpectrogramCanvas;

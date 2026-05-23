import initWasm, { AudioProcessor } from '../../public/wasm/audio_processor.js';

let audioProcessor = null;
let wasmInitialized = false;
const FFT_SIZE = 2048;
const HOP_SIZE = 512;
const BATCH_SIZE = 50;

self.onmessage = async (e) => {
  const { type, samples, sampleRate } = e.data;

  switch (type) {
    case 'init':
      if (!wasmInitialized) {
        try {
          await initWasm();
          audioProcessor = new AudioProcessor(FFT_SIZE);
          wasmInitialized = true;
          self.postMessage({ type: 'init-complete' });
        } catch (error) {
          self.postMessage({ type: 'error', error: error.message });
        }
      } else {
        self.postMessage({ type: 'init-complete' });
      }
      break;

    case 'process':
      if (!audioProcessor) {
        self.postMessage({ type: 'error', error: 'Wasm not initialized' });
        return;
      }

      try {
        const totalFrames = audioProcessor.estimate_num_frames(samples.length, HOP_SIZE);
        const spectrumSize = audioProcessor.get_spectrum_size();
        
        const spectra = new Float32Array(totalFrames * spectrumSize);
        let processedFrames = 0;

        while (processedFrames < totalFrames) {
          const remaining = totalFrames - processedFrames;
          const batchSize = Math.min(BATCH_SIZE, remaining);
          
          const startSample = processedFrames * HOP_SIZE;
          const endSample = startSample + (batchSize - 1) * HOP_SIZE + FFT_SIZE;
          const batchSamples = samples.slice(startSample, endSample);
          
          const batchResult = audioProcessor.compute_batch(
            batchSamples,
            HOP_SIZE,
            batchSize
          );
          
          const destOffset = processedFrames * spectrumSize;
          for (let i = 0; i < batchResult.length; i++) {
            spectra[destOffset + i] = batchResult[i];
          }
          
          processedFrames += batchSize;
          
          self.postMessage({
            type: 'progress',
            progress: processedFrames / totalFrames,
            processedFrames,
            totalFrames
          });
        }

        self.postMessage({
          type: 'complete',
          spectra: spectra.buffer,
          totalFrames,
          spectrumSize,
          sampleRate,
          fftSize: FFT_SIZE
        }, [spectra.buffer]);

      } catch (error) {
        self.postMessage({ type: 'error', error: error.message });
      }
      break;

    default:
      break;
  }
};

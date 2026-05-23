use wasm_bindgen::prelude::*;
use wasm_bindgen::JsCast;
use rustfft::{FftPlanner, num_complex::Complex};
use std::f32::consts::PI;

#[wasm_bindgen]
pub struct AudioProcessor {
    fft_size: usize,
    planner: FftPlanner<f32>,
    window: Vec<f32>,
    complex_buffer: Vec<Complex<f32>>,
    output_buffer: Vec<f32>,
}

#[wasm_bindgen]
impl AudioProcessor {
    #[wasm_bindgen(constructor)]
    pub fn new(fft_size: usize) -> AudioProcessor {
        let planner = FftPlanner::<f32>::new();
        let window = hann_window(fft_size);
        let complex_buffer = vec![Complex::new(0.0, 0.0); fft_size];
        let output_buffer = vec![0.0; fft_size / 2];
        
        AudioProcessor {
            fft_size,
            planner,
            window,
            complex_buffer,
            output_buffer,
        }
    }

    #[wasm_bindgen]
    pub unsafe fn compute_spectrum_inplace(&mut self, samples_ptr: *const f32, output_ptr: *mut f32) {
        let samples = std::slice::from_raw_parts(samples_ptr, self.fft_size);
        let output = std::slice::from_raw_parts_mut(output_ptr, self.fft_size / 2);
        
        let fft = self.planner.plan_fft_forward(self.fft_size);
        
        for i in 0..self.fft_size {
            self.complex_buffer[i] = Complex::new(samples[i] * self.window[i], 0.0);
        }

        fft.process(&mut self.complex_buffer);

        let spectrum_len = self.fft_size / 2;
        for i in 0..spectrum_len {
            let mag = self.complex_buffer[i].norm();
            output[i] = 20.0 * mag.log10().max(-100.0);
        }
    }

    #[wasm_bindgen]
    pub fn compute_spectrum(&mut self, samples: &[f32]) -> Vec<f32> {
        if samples.len() < self.fft_size {
            return vec![];
        }

        let fft = self.planner.plan_fft_forward(self.fft_size);
        
        for i in 0..self.fft_size {
            self.complex_buffer[i] = Complex::new(samples[i] * self.window[i], 0.0);
        }

        fft.process(&mut self.complex_buffer);

        let spectrum_len = self.fft_size / 2;
        for i in 0..spectrum_len {
            let mag = self.complex_buffer[i].norm();
            self.output_buffer[i] = 20.0 * mag.log10().max(-100.0);
        }

        self.output_buffer.clone()
    }

    #[wasm_bindgen]
    pub fn compute_batch(&mut self, samples: &[f32], hop_size: usize, max_frames: usize) -> Vec<f32> {
        let num_frames = ((samples.len() - self.fft_size) / hop_size + 1).min(max_frames);
        let spectrum_len = self.fft_size / 2;
        let mut result = vec![0.0; num_frames * spectrum_len];
        
        if num_frames == 0 {
            return result;
        }

        let fft = self.planner.plan_fft_forward(self.fft_size);

        for frame_idx in 0..num_frames {
            let sample_offset = frame_idx * hop_size;
            
            for i in 0..self.fft_size {
                self.complex_buffer[i] = Complex::new(
                    samples[sample_offset + i] * self.window[i], 
                    0.0
                );
            }

            fft.process(&mut self.complex_buffer);

            let result_offset = frame_idx * spectrum_len;
            for i in 0..spectrum_len {
                let mag = self.complex_buffer[i].norm();
                result[result_offset + i] = 20.0 * mag.log10().max(-100.0);
            }
        }

        result
    }

    #[wasm_bindgen]
    pub fn get_fft_size(&self) -> usize {
        self.fft_size
    }

    #[wasm_bindgen]
    pub fn get_spectrum_size(&self) -> usize {
        self.fft_size / 2
    }

    #[wasm_bindgen]
    pub fn estimate_num_frames(&self, sample_count: usize, hop_size: usize) -> usize {
        if sample_count < self.fft_size {
            0
        } else {
            (sample_count - self.fft_size) / hop_size + 1
        }
    }
}

fn hann_window(size: usize) -> Vec<f32> {
    (0..size)
        .map(|i| {
            0.5 * (1.0 - (2.0 * PI * i as f32 / (size as f32 - 1.0)).cos())
        })
        .collect()
}

#[wasm_bindgen]
pub fn add(left: usize, right: usize) -> usize {
    left + right
}

/**
 * STUDIO VOCE — Audio Enhancement & Studio Voice DSP Engine
 * 100% Client-Side Web Audio / OfflineAudioContext + Spectral STFT Processing
 * Pure Vanilla ES6 — Zero External Dependencies — FTP & Static Server Ready
 * Designed for Emanuele BDC (EmaF205)
 */

(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.StudioVoceDSP = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // --- FFT ENGINE (In-place Cooley-Tukey Radix-2) ---
  class FastFFT {
    constructor(size) {
      this.size = size;
      if ((size & (size - 1)) !== 0) {
        throw new Error('FFT size must be a power of 2');
      }
      this.levels = Math.log2(size);
      this.cosTable = new Float32Array(size / 2);
      this.sinTable = new Float32Array(size / 2);
      for (let i = 0; i < size / 2; i++) {
        const angle = -2 * Math.PI * i / size;
        this.cosTable[i] = Math.cos(angle);
        this.sinTable[i] = Math.sin(angle);
      }
      // Bit reversal table
      this.bitReverse = new Uint32Array(size);
      for (let i = 0; i < size; i++) {
        let rev = 0;
        let temp = i;
        for (let j = 0; j < this.levels; j++) {
          rev = (rev << 1) | (temp & 1);
          temp >>= 1;
        }
        this.bitReverse[i] = rev;
      }
    }

    forward(real, imag) {
      const n = this.size;
      const bitReverse = this.bitReverse;
      const cosTable = this.cosTable;
      const sinTable = this.sinTable;

      for (let i = 0; i < n; i++) {
        const rev = bitReverse[i];
        if (rev > i) {
          const tr = real[i]; real[i] = real[rev]; real[rev] = tr;
          const ti = imag[i]; imag[i] = imag[rev]; imag[rev] = ti;
        }
      }

      for (let size = 2; size <= n; size <<= 1) {
        const halfSize = size >> 1;
        const step = n / size;
        for (let i = 0; i < n; i += size) {
          for (let j = 0; j < halfSize; j++) {
            const tableIdx = j * step;
            const cos = cosTable[tableIdx];
            const sin = sinTable[tableIdx];
            const matchIdx = i + j + halfSize;
            const currentIdx = i + j;

            const tr = real[matchIdx] * cos - imag[matchIdx] * sin;
            const ti = real[matchIdx] * sin + imag[matchIdx] * cos;

            real[matchIdx] = real[currentIdx] - tr;
            imag[matchIdx] = imag[currentIdx] - ti;
            real[currentIdx] += tr;
            imag[currentIdx] += ti;
          }
        }
      }
    }

    inverse(real, imag) {
      // Invert sign of imaginary part
      const n = this.size;
      for (let i = 0; i < n; i++) {
        imag[i] = -imag[i];
      }
      this.forward(real, imag);
      const invN = 1 / n;
      for (let i = 0; i < n; i++) {
        real[i] = real[i] * invN;
        imag[i] = -imag[i] * invN;
      }
    }
  }

  // --- WINDOWING FUNCTIONS ---
  function createHannWindow(size) {
    const win = new Float32Array(size);
    for (let i = 0; i < size; i++) {
      win[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (size - 1)));
    }
    return win;
  }

  // Random-access, bounded probe of low-energy frames. No per-sample or per-frame
  // scratch arrays proportional to the recording length beyond the actual output.
  function spectralProcessChannel(input, sampleRate, options = {}, progress = null) {
    const denoise=options.denoise!==false, room=options.dereverb===true;
    const strength=Math.max(0,Math.min(1,options.intensity??.45));
    if(!input.length || strength===0 || (!denoise && !room))return new Float32Array(input);
    const n=2048,hop=512,half=n/2,fft=new FastFFT(n),win=createHannWindow(n);
    const real=new Float32Array(n),imag=new Float32Array(n);
    const mag=new Float32Array(half+1),prev=new Float32Array(half+1),gains=new Float32Array(half+1).fill(1);
    const profile=new Float32Array(half+1),phase=new Float32Array(hop);
    const out=new Float32Array(input.length);
    for(let i=0;i<n;i++)phase[i%hop]+=win[i]*win[i];
    function frame(offset){
      imag.fill(0);
      for(let i=0;i<n;i++)real[i]=(input[offset+i]||0)*win[i];
      fft.forward(real,imag);
    }
    let usableProfile=false;
    if(denoise && input.length>=n*2){
      const available=1+Math.floor((input.length-n)/hop);
      const count=Math.min(384,available), probes=[];
      for(let i=0;i<count;i++){
        const offset=Math.round(i*(available-1)/(count-1))*hop;
        let energy=0;
        for(let j=0;j<n;j+=4){const sample=input[offset+j];energy+=sample*sample;}
        probes.push({offset,energy});
      }
      probes.sort((a,b)=>a.energy-b.energy);
      const q=probes[Math.floor(count*.15)].energy, median=probes[Math.floor(count*.55)].energy;
      // Do not mistake a continuous tone or sustained speech for background.
      if(median>1e-8 && q<median*.32){
        const quiet=probes.slice(0,Math.max(1,Math.round(count*.15)));
        for(const probe of quiet){
          frame(probe.offset);
          for(let k=0;k<=half;k++)profile[k]+=Math.sqrt(real[k]**2+imag[k]**2);
        }
        for(let k=0;k<=half;k++)profile[k]/=quiet.length;
        usableProfile=true;
      }
    }
    if(!usableProfile&&!room){if(progress)progress(1);return new Float32Array(input);}
    const numFrames=Math.ceil(input.length/hop)+3;
    const base=1-strength*.72;
    for(let f=0;f<numFrames;f++){
      const offset=(f-3)*hop;
      frame(offset);
      for(let k=0;k<=half;k++)mag[k]=Math.sqrt(real[k]**2+imag[k]**2);
      for(let k=0;k<=half;k++){
        const current=mag[k], noise=profile[k];
        const snr=current/(noise+1e-7);
        let target=usableProfile ? 1-(1-base)/(1+(snr/1.45)**2) : 1;
        if(room && k*sampleRate/n>=200 && k*sampleRate/n<=2800 && current>1e-5){
          const decay=current/(prev[k]+1e-7);
          if(decay>.56 && decay<.94)target*=1-.15*strength;
        }
        const smoothing=target>gains[k] ? .32 : .76;
        const gain=gains[k]=smoothing*gains[k]+(1-smoothing)*target;
        prev[k]=current;
        real[k]*=gain;imag[k]*=gain;
        if(k>0&&k<half){real[n-k]=real[k];imag[n-k]=-imag[k];}
      }
      fft.inverse(real,imag);
      for(let i=Math.max(0,-offset),end=Math.min(n,input.length-offset);i<end;i++)out[offset+i]+=real[i]*win[i];
      if(progress && (f%128===0 || f===numFrames-1))progress((f+1)/numFrames);
    }
    for(let i=0;i<out.length;i++)out[i]/=phase[i%hop];
    return out;
  }

  function runSpectral(input, rate, options, report, signal) {
    if(typeof Worker==='undefined' || (typeof location!=='undefined' && location.protocol==='file:')) {
      return Promise.reject(new Error('Apri Studio Voce da localhost o HTTPS per usare la pulizia audio.'));
    }
    return new Promise((resolve,reject)=>{
      if(signal?.aborted) return reject(new DOMException('Elaborazione annullata','AbortError'));
      const worker=new Worker('spectral-worker.js');
      const finish=(fn,value)=>{worker.terminate();signal?.removeEventListener('abort',abort);fn(value);};
      const abort=()=>finish(reject,new DOMException('Elaborazione annullata','AbortError'));
      signal?.addEventListener('abort',abort,{once:true});
      worker.onmessage=({data})=>{
        if(data.type==='progress'){report?.(data.value);return;}
        if(data.type==='done')finish(resolve,new Float32Array(data.samples));
        else finish(reject,new Error(data.message||'Errore nel filtro audio.'));
      };
      worker.onerror=()=>finish(reject,new Error('Non riesco ad avviare il filtro audio. Ricarica l’app via localhost o HTTPS.'));
      const samples=input.slice().buffer;
      try{worker.postMessage({samples,rate,options},[samples]);}catch(error){finish(reject,error);}
    });
  }

  // --- AUDIO PROCESSING CLASS ---
  class StudioVoceEngine {
    constructor() {
      this.audioCtx = null;
    }

    getAudioContext() {
      if (!this.audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        this.audioCtx = new AudioContextClass();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      return this.audioCtx;
    }

    async decodeAudio(arrayBuffer) {
      const ctx = this.getAudioContext();
      return await ctx.decodeAudioData(arrayBuffer);
    }

    /**
     * Process an AudioBuffer through the full Studio Voce DSP pipeline
     * @param {AudioBuffer} sourceBuffer
     * @param {Object} options
     * @param {Function} onProgress
     * @returns {Promise<AudioBuffer>}
     */
    async process(sourceBuffer, options = {}, onProgress = null) {
      const sampleRate = sourceBuffer.sampleRate;
      const numChannels = sourceBuffer.numberOfChannels;
      const length = sourceBuffer.length;

      const opts = {
        intensity: options.intensity !== undefined ? options.intensity : 0.45,
        denoise: options.denoise !== undefined ? options.denoise : true,
        dereverb: options.dereverb !== undefined ? options.dereverb : false,
        warmth: options.warmth !== undefined ? options.warmth : false,
        dynamics: options.dynamics !== undefined ? options.dynamics : true,
        normalize: options.normalize !== undefined ? options.normalize : true
      };

      const signal=options.signal;
      if(signal?.aborted) throw new DOMException('Elaborazione annullata','AbortError');
      onProgress?.(.04,'Preparazione audio…');
      const intermediateContext = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(
        numChannels,length,sampleRate
      );
      const intermediateBuffer=intermediateContext.createBuffer(numChannels,length,sampleRate);
      for(let ch=0;ch<numChannels;ch++){
        if(signal?.aborted)throw new DOMException('Elaborazione annullata','AbortError');
        const input=sourceBuffer.getChannelData(ch);
        const data=(opts.denoise||opts.dereverb) ? await runSpectral(input,sampleRate,opts,pct=>
          onProgress?.(.06+.62*(ch+pct)/numChannels,'Riduzione del rumore…'),signal) : input;
        intermediateBuffer.copyToChannel(data,ch);
      }
      const sourceNode = intermediateContext.createBufferSource();
      sourceNode.buffer = intermediateBuffer;

      // Filter Nodes
      // A. High-pass filter (24 dB/oct at 65 Hz)
      const hpFilter1 = intermediateContext.createBiquadFilter();
      hpFilter1.type = 'highpass';
      hpFilter1.frequency.value = 65;
      hpFilter1.Q.value = 0.707;

      const hpFilter2 = intermediateContext.createBiquadFilter();
      hpFilter2.type = 'highpass';
      hpFilter2.frequency.value = 65;
      hpFilter2.Q.value = 0.707;

      // B. Notch filters for 50Hz and 60Hz electrical hum
      const notch50 = intermediateContext.createBiquadFilter();
      notch50.type = 'notch';
      notch50.frequency.value = 50;
      notch50.Q.value = 18;

      const notch60 = intermediateContext.createBiquadFilter();
      notch60.type = 'notch';
      notch60.frequency.value = 60;
      notch60.Q.value = 18;

      // C. Anti-boxiness filter (removes cheap smartphone resonance at 320Hz)
      const antiBox = intermediateContext.createBiquadFilter();
      antiBox.type = 'peaking';
      antiBox.frequency.value = 320;
      antiBox.Q.value = 1.6;
      antiBox.gain.value = opts.warmth ? -2.0 * opts.intensity : 0;

      // D. Gentle optional presence EQ
      const warmthShelf = intermediateContext.createBiquadFilter();
      warmthShelf.type = 'lowshelf';
      warmthShelf.frequency.value = 140;
      warmthShelf.gain.value = opts.warmth ? (1.6 * opts.intensity) : 0;

      const presencePeak = intermediateContext.createBiquadFilter();
      presencePeak.type = 'peaking';
      presencePeak.frequency.value = 3800;
      presencePeak.Q.value = 1.3;
      presencePeak.gain.value = opts.warmth ? (2.0 * opts.intensity) : 0;

      const airShelf = intermediateContext.createBiquadFilter();
      airShelf.type = 'highshelf';
      airShelf.frequency.value = 11500;
      airShelf.gain.value = opts.warmth ? (1.0 * opts.intensity) : 0;

      // E. De-Esser (softens aggressive high-frequency sibilants)
      const deEsser = intermediateContext.createBiquadFilter();
      deEsser.type = 'peaking';
      deEsser.frequency.value = 6800;
      deEsser.Q.value = 2.4;
      deEsser.gain.value = opts.dynamics ? (-3.2 * opts.intensity) : 0;

      // F. Broadcast Compressor (levels speech dynamics seamlessly)
      const compressor = intermediateContext.createDynamicsCompressor();
      if (opts.dynamics) {
        compressor.threshold.value = -22;
        compressor.knee.value = 10;
        compressor.ratio.value = 2.4;
        compressor.attack.value = 0.006;
        compressor.release.value = 0.085;
      } else {
        compressor.threshold.value = 0;
        compressor.ratio.value = 1;
      }

      // Wiring the audio graph
      sourceNode.connect(hpFilter1);
      hpFilter1.connect(hpFilter2);
      hpFilter2.connect(opts.denoise ? notch50 : antiBox);
      notch50.connect(notch60);
      notch60.connect(antiBox);
      antiBox.connect(warmthShelf);
      warmthShelf.connect(presencePeak);
      presencePeak.connect(airShelf);
      airShelf.connect(deEsser);
      deEsser.connect(compressor);
      compressor.connect(intermediateContext.destination);

      sourceNode.start(0);

      if (onProgress) onProgress(0.75, 'Equalizzazione e dinamica…');
      const renderedBuffer = await intermediateContext.startRendering();

      if(signal?.aborted)throw new DOMException('Elaborazione annullata','AbortError');
      // 3. Sample-peak normalization (not LUFS or true peak).
      if (opts.normalize) {
        if (onProgress) onProgress(0.90, 'Regolazione del picco…');
        this.normalizeBuffer(renderedBuffer, -1.0);
      }

      if (onProgress) onProgress(1.0, 'Elaborazione completata.');
      return renderedBuffer;
    }

    /**
     * Sample-peak normalization, with a maximum boost of 6 dB.
     */
    normalizeBuffer(buffer, targetPeakDb = -1.0) {
      const targetPeak = Math.pow(10, targetPeakDb / 20);
      let maxAbs = 0;

      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const data = buffer.getChannelData(ch);
        for (let i = 0; i < data.length; i++) {
          const abs = Math.abs(data[i]);
          if (abs > maxAbs) maxAbs = abs;
        }
      }

      if (maxAbs < 1e-5) return; // Silent audio

      const gain = Math.min(Math.pow(10,6/20), targetPeak / maxAbs);

      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const data = buffer.getChannelData(ch);
        for (let i = 0; i < data.length; i++) {
          let s = data[i] * gain;
          // Soft-knee limiter
          if (s > 0.98) s = 0.98 + 0.02 * Math.tanh((s - 0.98) / 0.02);
          else if (s < -0.98) s = -0.98 + 0.02 * Math.tanh((s + 0.98) / 0.02);
          data[i] = s;
        }
      }
    }

    /**
     * Encodes AudioBuffer into standard 16-bit PCM WAV Blob
     */
    static bufferToWav(buffer) {
      const numChannels = buffer.numberOfChannels;
      const sampleRate = buffer.sampleRate;
      const format = 1; // PCM
      const bitDepth = 16;
      const bytesPerSample = bitDepth / 8;
      const blockAlign = numChannels * bytesPerSample;
      const length = buffer.length;
      const dataByteLength = length * blockAlign;
      const headerByteLength = 44;
      const totalByteLength = headerByteLength + dataByteLength;

      const arrayBuffer = new ArrayBuffer(totalByteLength);
      const view = new DataView(arrayBuffer);

      function writeString(view, offset, string) {
        for (let i = 0; i < string.length; i++) {
          view.setUint8(offset + i, string.charCodeAt(i));
        }
      }

      // RIFF identifier
      writeString(view, 0, 'RIFF');
      view.setUint32(4, 36 + dataByteLength, true);
      writeString(view, 8, 'WAVE');

      // fmt subchunk
      writeString(view, 12, 'fmt ');
      view.setUint32(16, 16, true); // SubChunk1Size (16 for PCM)
      view.setUint16(20, format, true); // AudioFormat
      view.setUint16(22, numChannels, true);
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * blockAlign, true); // ByteRate
      view.setUint16(32, blockAlign, true);
      view.setUint16(34, bitDepth, true);

      // data subchunk
      writeString(view, 36, 'data');
      view.setUint32(40, dataByteLength, true);

      // Write interleaved 16-bit PCM samples
      let offset = 44;
      const channels = [];
      for (let ch = 0; ch < numChannels; ch++) {
        channels.push(buffer.getChannelData(ch));
      }

      for (let i = 0; i < length; i++) {
        for (let ch = 0; ch < numChannels; ch++) {
          let sample = channels[ch][i];
          // Clamp
          sample = Math.max(-1, Math.min(1, sample));
          // Scale to 16-bit signed int
          const intSample = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
          view.setInt16(offset, intSample, true);
          offset += 2;
        }
      }

      return new Blob([arrayBuffer], { type: 'audio/wav' });
    }

    /**
     * Synthesize a 3-second realistic noisy voice demo for instant test
     */
    static createDemoSample(ctx) {
      const sampleRate = ctx.sampleRate || 48000;
      const duration = 3.2;
      const length = Math.floor(sampleRate * duration);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);

      // Generate synthetic speech-like vowel sounds with room reverb + HVAC noise + 50Hz hum
      const speechEnvelopes = [
        { start: 0.2, end: 0.8, pitch: 130, vowel: 'a' },
        { start: 1.0, end: 1.6, pitch: 145, vowel: 'e' },
        { start: 1.8, end: 2.6, pitch: 120, vowel: 'o' }
      ];

      // Formants for vowels (Hz)
      const formants = {
        a: [730, 1090, 2440],
        e: [530, 1840, 2480],
        o: [570, 840, 2410]
      };

      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        let voiceSample = 0;

        // Speech simulation
        for (const phrase of speechEnvelopes) {
          if (t >= phrase.start && t <= phrase.end) {
            const relT = (t - phrase.start) / (phrase.end - phrase.start);
            // Window envelope
            const env = Math.sin(Math.PI * relT);
            // Glottal pulse
            const f0 = phrase.pitch;
            const phase = (t * f0) % 1.0;
            const glottal = (phase < 0.3 ? Math.sin(phase / 0.3 * Math.PI) : -0.1 * Math.exp(-(phase - 0.3) * 5));

            // Formant filters
            const fmt = formants[phrase.vowel];
            let fVal = 0;
            for (let k = 0; k < fmt.length; k++) {
              fVal += Math.sin(2 * Math.PI * fmt[k] * t) * Math.exp(-k * 0.7);
            }
            voiceSample += glottal * (0.6 + 0.4 * fVal) * env * 0.45;
          }
        }

        // Room reverb simulation (echo reflections at 35ms, 65ms, 110ms)
        const delay1 = Math.floor(i - sampleRate * 0.038);
        const delay2 = Math.floor(i - sampleRate * 0.072);
        const delay3 = Math.floor(i - sampleRate * 0.125);
        let echo = 0;
        if (delay1 > 0) echo += data[delay1] * 0.35;
        if (delay2 > 0) echo += data[delay2] * 0.22;
        if (delay3 > 0) echo += data[delay3] * 0.15;

        // Background HVAC fan hiss (white noise filtered)
        const fanNoise = (Math.random() * 2 - 1) * 0.045;

        // Electrical hum 50Hz
        const hum = Math.sin(2 * Math.PI * 50 * t) * 0.03;

        data[i] = voiceSample + echo * 0.5 + fanNoise + hum;
      }

      return buffer;
    }
  }

  return {
    FastFFT,
    StudioVoceEngine,
    spectralProcessChannel
  };
}));

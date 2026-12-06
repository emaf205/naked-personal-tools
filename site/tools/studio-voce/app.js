/**
 * STUDIO VOCE — Application Controller & A/B Audio Player
 * Designed for Emanuele BDC (EmaF205)
 * Pure Vanilla ES6 — Zero External Dependencies
 */

(function () {
  'use strict';

  // State Management
  const state = {
    originalFile: null,
    fileName: 'audio',
    originalBuffer: null,
    cleanedBuffer: null,
    cleanedBlob: null,
    cleanedUrl: null,
    isProcessing: false,
    isLoading: false,
    previewOriginal: null,
    gains: {original:1,cleaned:1},
    controller: null,
    isPlaying: false,
    currentMode: 'cleaned', // 'original' or 'cleaned'
    playbackOffset: 0,
    startTime: 0,
    duration: 0,
    sourceNode: null,
    audioCtx: null,
    animFrameId: null,
    recordingMediaRecorder: null,
    recordingChunks: [],
    isRecording: false,
    recordingTimer: null
  };

  // DSP Engine Instance
  const engine = new StudioVoceDSP.StudioVoceEngine();

  // DOM Elements
  const dropZone = document.getElementById('dropZone');
  const fileInput = document.getElementById('fileInput');
  const browseAudio=document.getElementById('browseAudio');
  browseAudio.addEventListener('click',()=>fileInput.click());
  const btnDemo = document.getElementById('btnDemo');
  const btnRecord = document.getElementById('btnRecord');
  const fileInfoCard = document.getElementById('fileInfoCard');
  const fileNameDisplay = document.getElementById('fileNameDisplay');
  const fileMetaDisplay = document.getElementById('fileMetaDisplay');
  const btnRemoveFile = document.getElementById('btnRemoveFile');

  // Sliders and Toggles
  const sliderIntensity = document.getElementById('sliderIntensity');
  const valIntensity = document.getElementById('valIntensity');
  const toggleDenoise = document.getElementById('toggleDenoise');
  const toggleDereverb = document.getElementById('toggleDereverb');
  const toggleWarmth = document.getElementById('toggleWarmth');
  const toggleDynamics = document.getElementById('toggleDynamics');
  const toggleNormalize = document.getElementById('toggleNormalize');

  // Process Controls
  const btnProcess = document.getElementById('btnProcess');
  const btnPreview = document.getElementById('btnPreview');
  const btnCancel = document.getElementById('btnCancel');
  const message = document.getElementById('appMessage');
  const setMessage = (value,error=false)=>{message.textContent=value;message.hidden=!value;message.classList.toggle('is-error',error);};
  function renderBusy(){
    const busy=state.isProcessing||state.isLoading||state.isRecording;
    btnProcess.disabled=btnPreview.disabled=busy||!state.originalBuffer;
    btnRemoveFile.disabled=btnDemo.disabled=fileInput.disabled=browseAudio.disabled=busy;
    btnRecord.disabled=state.isProcessing||state.isLoading;
    btnCancel.hidden=!state.isProcessing;
    if(!state.isProcessing)btnCancel.disabled=false;
  }
  async function fileDuration(file){
    const player=document.createElement('audio');
    const url=URL.createObjectURL(file);
    try{return await new Promise(resolve=>{
      const timer=setTimeout(()=>resolve(0),4500);
      const done=value=>{clearTimeout(timer);resolve(value);};
      player.onloadedmetadata=()=>done(player.duration);
      player.onerror=()=>done(0);
      player.preload='metadata';player.src=url;
    });}finally{player.removeAttribute('src');player.load();URL.revokeObjectURL(url);}
  }
  function previewClip(buffer){
    const frames=Math.min(buffer.length,Math.floor(buffer.sampleRate*20));
    if(frames===buffer.length)return buffer;
    const out=engine.getAudioContext().createBuffer(buffer.numberOfChannels,frames,buffer.sampleRate);
    for(let i=0;i<buffer.numberOfChannels;i++)out.copyToChannel(buffer.getChannelData(i).subarray(0,frames),i);
    return out;
  }
  const progressBox = document.getElementById('progressBox');
  const progressBar = document.getElementById('progressBar');
  const progressLabel = document.getElementById('progressLabel');
  const progressPercent = document.getElementById('progressPercent');

  // Player Controls
  const playerSection = document.getElementById('playerSection');
  const btnPlayPause = document.getElementById('btnPlayPause');
  const btnPlayIcon = document.getElementById('btnPlayIcon');
  const btnSwitchOriginal = document.getElementById('btnSwitchOriginal');
  const btnSwitchCleaned = document.getElementById('btnSwitchCleaned');
  const timeCurrent = document.getElementById('timeCurrent');
  const timeTotal = document.getElementById('timeTotal');
  const timelineBar = document.getElementById('timelineBar');
  const timelineProgress = document.getElementById('timelineProgress');
  const waveformCanvas = document.getElementById('waveformCanvas');
  const modeBadge = document.getElementById('modeBadge');
  const statsDuration = document.getElementById('statsDuration');
  const statsReduction = document.getElementById('statsReduction');
  const statsSpeed = document.getElementById('statsSpeed');
  const btnDownload = document.getElementById('btnDownload');

  // Formatting helpers
  function formatTime(seconds) {
    if (isNaN(seconds) || seconds < 0) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
  }

  function formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  // --- FILE HANDLING & DECODING ---
  async function loadAudioFile(file) {
    if(state.isProcessing||state.isLoading||state.isRecording)return;
    const longMessage='File troppo grande per la modalità browser. Per una lezione lunga usa il comando locale per Mac indicato in fondo alla pagina.';
    if(file.size>128*1024*1024){setMessage(longMessage,true);return;}
    state.isLoading=true;renderBusy();setMessage('');
    try {
      if((await fileDuration(file))>600)throw new Error(longMessage);
      resetFile();

      state.originalFile = file;
      state.fileName = file.name.replace(/\.[^/.]+$/, '');
      state.cleanedBuffer = null;
      state.cleanedBlob = null;
      if (state.cleanedUrl) {
        URL.revokeObjectURL(state.cleanedUrl);
        state.cleanedUrl = null;
      }
      stopPlayback();

      fileNameDisplay.textContent = file.name;
      fileMetaDisplay.textContent = `${formatBytes(file.size)} • Caricamento e decodifica...`;
      fileInfoCard.style.display = 'flex';
      dropZone.classList.add('has-file');

      const arrayBuffer = await file.arrayBuffer();
      const decoded=await engine.decodeAudio(arrayBuffer);
      if(decoded.duration>600||decoded.length*decoded.numberOfChannels*4>128*1024*1024||decoded.numberOfChannels>2)throw new Error(longMessage);
      state.originalBuffer=decoded;
      state.duration = state.originalBuffer.duration;

      fileMetaDisplay.textContent = `${formatBytes(file.size)} • ${state.originalBuffer.sampleRate} Hz • ${state.originalBuffer.numberOfChannels === 1 ? 'Mono' : 'Stereo'} • ${formatTime(state.duration)}`;

      btnProcess.disabled = false;
      btnProcess.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      playerSection.style.display = 'none';

      drawWaveform(state.originalBuffer, 'original');
    } catch (err) {
      console.error('Errore decodifica file:', err);
      resetFile();
      setMessage(err.message===longMessage?longMessage:'Impossibile aprire questo audio. Prova con un MP3, WAV o M4A supportato dal browser.',true);
    }finally{state.isLoading=false;renderBusy();}
  }

  function resetFile() {
    stopPlayback();
    state.originalFile = null;
    state.previewOriginal=null;state.cleanedBlob=null;state.duration=0;
    state.originalBuffer = null;
    state.cleanedBuffer = null;
    if (state.cleanedUrl) {
      URL.revokeObjectURL(state.cleanedUrl);
      state.cleanedUrl = null;
    }
    fileInput.value = '';
    fileInfoCard.style.display = 'none';
    dropZone.classList.remove('has-file');
    btnProcess.disabled = true;
    playerSection.style.display = 'none';
    progressBox.style.display = 'none';
    renderBusy();
  }

  // --- AUDIO PROCESSING ---
  async function executeEnhance(preview=false) {
    if(!state.originalBuffer || state.isProcessing || state.isLoading || state.isRecording)return;
    state.isProcessing=true;
    state.controller=new AbortController();
    const signal=state.controller.signal;
    let originalTrack=null;
    try{
      stopPlayback(true);
      renderBusy();setMessage('');
      btnProcess.textContent='Elaborazione…';
      progressBox.style.display='block';
      progressBar.style.width='0%';
      progressPercent.textContent='0%';
      progressLabel.textContent=preview?'Preparazione dei primi 20 secondi…':'Preparazione della traccia…';
      const startTime=performance.now();
      originalTrack=preview ? previewClip(state.originalBuffer) : state.originalBuffer;
      const options={
        intensity:Number(sliderIntensity.value)/100,denoise:toggleDenoise.checked,dereverb:toggleDereverb.checked,
        warmth:toggleWarmth.checked,dynamics:toggleDynamics.checked,normalize:toggleNormalize.checked,signal
      };
      const cleaned=await engine.process(originalTrack,options,(pct,msg)=>{
        if(signal.aborted)return;
        const percent=Math.round(pct*100);
        progressBar.style.width=percent+'%';progressPercent.textContent=percent+'%';progressLabel.textContent=msg;
      });
      if(signal.aborted)return;
      if(state.cleanedUrl){URL.revokeObjectURL(state.cleanedUrl);state.cleanedUrl=null;}
      state.cleanedBlob=null;
      state.cleanedBuffer=cleaned;
      state.previewOriginal=preview?originalTrack:null;
      state.duration=cleaned.duration;
      const a=calculateBufferRms(originalTrack),b=calculateBufferRms(cleaned);
      const target=Math.min(a,b);
      state.gains=target>1e-5?{original:target/a,cleaned:target/b}:{original:1,cleaned:1};
      const durationSec=Math.max(.001,(performance.now()-startTime)/1000);
      statsDuration.textContent=formatTime(cleaned.duration);
      statsReduction.textContent=peakDb(cleaned);
      statsSpeed.textContent=durationSec.toFixed(2)+' s';
      btnDownload.hidden=preview;
      btnDownload.onclick=()=>{
        if(preview)return;
        if(!state.cleanedUrl){
          state.cleanedBlob=StudioVoceDSP.StudioVoceEngine.bufferToWav(cleaned);
          state.cleanedUrl=URL.createObjectURL(state.cleanedBlob);
        }
        const link=document.createElement('a');link.href=state.cleanedUrl;link.download=state.fileName+'_studio_voce.wav';link.click();
      };
      playerSection.style.display='block';
      timeTotal.textContent=formatTime(cleaned.duration);
      setPlaybackMode('cleaned');
      setMessage(preview?'Anteprima A/B: primi 20 secondi, o l’intera clip se più breve.':'Audio pronto. Confronta A/B o scarica il WAV.');
      playerSection.scrollIntoView({block:'nearest'});
    }catch(error){
      if(error.name!=='AbortError')console.error(error);
      setMessage(error.name==='AbortError'?'Elaborazione annullata.':error.message || 'Elaborazione non riuscita.',error.name!=='AbortError');
    }finally{
      state.isProcessing=false;state.controller=null;
      btnProcess.textContent='Elabora tutto';
      progressBox.style.display='none';
      renderBusy();
    }
  }

  function peakDb(buffer){
    let peak=0;
    for(let ch=0;ch<buffer.numberOfChannels;ch++){
      const data=buffer.getChannelData(ch);
      for(let i=0;i<data.length;i++)peak=Math.max(peak,Math.abs(data[i]));
    }
    return peak ? (20*Math.log10(peak)).toFixed(1)+' dBFS' : 'Silenzio';
  }

  function originalPlayback(){return state.previewOriginal || state.originalBuffer;}

  function calculateBufferRms(buffer) {
    let sum = 0;
    let count = 0;
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const data = buffer.getChannelData(ch);
      const step = Math.max(1, Math.floor(data.length / 5000));
      for (let i = 0; i < data.length; i += step) {
        sum += data[i] * data[i];
        count++;
      }
    }
    return Math.sqrt(sum / count);
  }

  // --- SEAMLESS A/B AUDIO PLAYER ---
  function startPlayback(offset = 0) {
    const ctx = engine.getAudioContext();
    if (ctx.state === 'suspended') ctx.resume();

    stopPlayback(false); // Stop current source node without resetting offset

    const activeBuffer = state.currentMode === 'cleaned' ? state.cleanedBuffer : originalPlayback();
    if (!activeBuffer) return;

    state.playbackOffset = offset;
    state.startTime = ctx.currentTime - offset;

    const source = ctx.createBufferSource();
    source.buffer = activeBuffer;
    const level=ctx.createGain();
    level.gain.value=state.gains[state.currentMode];
    source.connect(level);level.connect(ctx.destination);
    state.levelNode=level;
    source.onended = () => {
      // Natural end of track
      if (ctx.currentTime - state.startTime >= state.duration - 0.05) {
        stopPlayback(true);
      }
    };

    source.start(0, offset);
    state.sourceNode = source;
    state.isPlaying = true;
    updatePlayPauseButtonUI();

    startTimelineTicker();
  }

  function stopPlayback(resetOffset = false) {
    if (state.sourceNode) {
      try {
        state.sourceNode.onended = null;
        state.sourceNode.stop();
        state.sourceNode.disconnect();
      } catch (e) {}
      state.sourceNode = null;
    }

    state.levelNode?.disconnect();state.levelNode=null;
    if (resetOffset) {
      state.playbackOffset = 0;
      timeCurrent.textContent = '00:00';
      timelineProgress.style.width = '0%';
    }

    state.isPlaying = false;
    updatePlayPauseButtonUI();
    if (state.animFrameId) {
      cancelAnimationFrame(state.animFrameId);
      state.animFrameId = null;
    }
  }

  function togglePlayPause() {

    if (state.isPlaying) {
      const ctx = engine.getAudioContext();
      state.playbackOffset = (ctx.currentTime - state.startTime) % state.duration;
      stopPlayback(false);
    } else {
      if (state.playbackOffset >= state.duration - 0.1) {
        state.playbackOffset = 0;
      }
      startPlayback(state.playbackOffset);
    }
  }

  function updatePlayPauseButtonUI() {
    if (state.isPlaying) {
      btnPlayPause.classList.add('playing');
      btnPlayIcon.innerHTML = `<rect x="5" y="4" width="4" height="16" fill="currentColor"/><rect x="15" y="4" width="4" height="16" fill="currentColor"/>`;
    } else {
      btnPlayPause.classList.remove('playing');
      btnPlayIcon.innerHTML = `<polygon points="6,4 20,12 6,20" fill="currentColor"/>`;
    }
  }

  function setPlaybackMode(mode) {


    state.currentMode = mode;

    if (mode === 'cleaned') {
      btnSwitchCleaned.classList.add('active');
      btnSwitchOriginal.classList.remove('active');
      modeBadge.textContent = 'PULITO STUDIO';
      modeBadge.className = 'mode-badge badge-cleaned';
      drawWaveform(state.cleanedBuffer, 'cleaned');
    } else {
      btnSwitchOriginal.classList.add('active');
      btnSwitchCleaned.classList.remove('active');
      modeBadge.textContent = 'ORIGINALE (NON TRATTATO)';
      modeBadge.className = 'mode-badge badge-original';
      drawWaveform(originalPlayback(), 'original');
    }
    btnSwitchOriginal.setAttribute('aria-pressed',String(mode==='original'));
    btnSwitchCleaned.setAttribute('aria-pressed',String(mode==='cleaned'));

    // If currently playing, seamlessly switch buffer at the exact sample position!
    if (state.isPlaying) {
      const ctx = engine.getAudioContext();
      const currentPos = (ctx.currentTime - state.startTime) % state.duration;
      startPlayback(currentPos);
    }
  }

  function startTimelineTicker() {
    const update = () => {
      if (!state.isPlaying) return;
      const ctx = engine.getAudioContext();
      const currentPos = Math.min(state.duration, (ctx.currentTime - state.startTime) % state.duration);
      timeCurrent.textContent = formatTime(currentPos);
      const pct = (currentPos / state.duration) * 100;
      timelineProgress.style.width = `${pct}%`;
      state.animFrameId = requestAnimationFrame(update);
    };
    state.animFrameId = requestAnimationFrame(update);
  }

  // Seek on timeline click
  timelineBar.addEventListener('click', (e) => {
    if (!state.duration) return;
    const rect = timelineBar.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickRatio = Math.max(0, Math.min(1, clickX / rect.width));
    const newOffset = clickRatio * state.duration;

    timeCurrent.textContent = formatTime(newOffset);
    timelineProgress.style.width = `${clickRatio * 100}%`;

    if (state.isPlaying) {
      startPlayback(Math.min(newOffset, Math.max(0,state.duration-.001)));
    } else {
      state.playbackOffset = newOffset;
    }
  });

  // --- WAVEFORM CANVAS RENDERING ---
  function drawWaveform(buffer, mode = 'cleaned') {
    if (!buffer || !waveformCanvas) return;
    const canvas = waveformCanvas;
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.parentElement.clientWidth || 800;
    const height = canvas.height = 120;

    ctx.clearRect(0, 0, width, height);

    const channelData = buffer.getChannelData(0);
    const step = Math.ceil(channelData.length / width);
    const amp = height / 2;

    // Background grid
    ctx.strokeStyle = '#e0e0d8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, amp);
    ctx.lineTo(width, amp);
    ctx.stroke();

    // Waveform bars
    const barColor = mode === 'cleaned' ? '#0b0b0b' : '#71716b';
    const accentColor = mode === 'cleaned' ? '#e8ff00' : '#d0d0c8';

    ctx.fillStyle = barColor;

    for (let i = 0; i < width; i += 3) {
      let min = 1.0;
      let max = -1.0;
      for (let j = 0; j < step; j += Math.max(1,Math.floor(step/48))) {
        const datum = channelData[(i * step) + j] || 0;
        if (datum < min) min = datum;
        if (datum > max) max = datum;
      }

      const barHeight = Math.max(2, (max - min) * amp * 0.95);
      const y = amp - barHeight / 2;

      ctx.fillStyle = (mode === 'cleaned' && i % 6 === 0) ? accentColor : barColor;
      ctx.fillRect(i, y, 2, barHeight);
    }
  }

  // --- RECORDING FROM MICROPHONE ---
  async function toggleMicrophoneRecording() {
    if (state.isRecording) {
      stopMicrophoneRecording();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });

      try{state.recordingMediaRecorder = new MediaRecorder(stream);}
      catch(error){stream.getTracks().forEach(t=>t.stop());throw error;}
      state.isRecording = true;renderBusy();
      state.recordingChunks = [];

      state.recordingMediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) state.recordingChunks.push(e.data);
      };

      state.recordingMediaRecorder.onstop = async () => {
        const mime=state.recordingMediaRecorder.mimeType;
        const ext=mime.includes('mp4')?'m4a':mime.includes('ogg')?'ogg':'webm';
        const recordedBlob = new Blob(state.recordingChunks, {type:mime});
        const recordedFile = new File([recordedBlob], 'registrazione_microfono.'+ext, {type:mime});
        state.recordingChunks=[];
        stream.getTracks().forEach(t => t.stop());
        await loadAudioFile(recordedFile);
      };

      state.recordingMediaRecorder.start();
      btnRecord.classList.add('recording');
      btnRecord.innerHTML = `<span class="rec-dot"></span> Ferma Registrazione (00:00)`;

      let seconds = 0;
      state.recordingTimer = setInterval(() => {
        seconds++;
        btnRecord.innerHTML = `<span class="rec-dot"></span> Ferma Registrazione (${formatTime(seconds)})`;
        if (seconds >= 30) {
          stopMicrophoneRecording();
        }
      }, 1000);

    } catch (err) {
      console.error('Accesso microfono negato o non supportato:', err);
      state.isRecording=false;renderBusy();setMessage('Impossibile accedere al microfono.',true);
    }
  }

  function stopMicrophoneRecording() {
    if (!state.isRecording) return;
    state.isRecording = false;
    clearInterval(state.recordingTimer);
    btnRecord.classList.remove('recording');
    btnRecord.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg> Registra Microfono`;
    if (state.recordingMediaRecorder && state.recordingMediaRecorder.state !== 'inactive') {
      state.recordingMediaRecorder.stop();
    }
  }

  // --- DEMO SAMPLE GENERATOR ---
  async function loadDemoAudio() {
    if(state.isProcessing||state.isLoading||state.isRecording)return;
    resetFile();setMessage('');
    try {

      const ctx = engine.getAudioContext();
      fileNameDisplay.textContent = 'audio_demo_voce_con_rumore_ed_eco.wav';
      fileMetaDisplay.textContent = 'Campione sintetico generato • Simulazione stanza riflettente + ventola + ronzio';
      fileInfoCard.style.display = 'flex';
      dropZone.classList.add('has-file');

      state.originalBuffer = StudioVoceDSP.StudioVoceEngine.createDemoSample(ctx);
      state.duration = state.originalBuffer.duration;
      state.fileName = 'audio_demo_voce';

      btnProcess.disabled = false;
      playerSection.style.display = 'none';

      drawWaveform(state.originalBuffer, 'original');
      btnProcess.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      console.error('Errore creazione demo audio:', err);
      setMessage('Non riesco ad aprire il campione demo.',true);
    }finally{renderBusy();}
  }

  // --- EVENT LISTENERS ---
  // Drag and Drop
  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.add('dragover');
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.remove('dragover');
    }, false);
  });

  dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files && files.length > 0) {
      loadAudioFile(files[0]);
    }
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files.length > 0) {
      loadAudioFile(e.target.files[0]);
    }
  });

  btnRemoveFile.addEventListener('click', (e) => {
    e.stopPropagation();
    resetFile();
  });

  btnDemo.addEventListener('click', () => loadDemoAudio());
  btnRecord.addEventListener('click', () => toggleMicrophoneRecording());

  // Slider Intensity
  sliderIntensity.addEventListener('input', (e) => {
    valIntensity.textContent = `${e.target.value}%`;
  });

  // Process Button
  btnProcess.addEventListener('click',()=>executeEnhance(false));
  btnPreview.addEventListener('click',()=>executeEnhance(true));
  btnCancel.addEventListener('click',()=>{state.controller?.abort();btnCancel.disabled=true;});
  progressBox.setAttribute('aria-live','off');

  // Player Buttons
  btnPlayPause.addEventListener('click', () => togglePlayPause());
  btnSwitchOriginal.addEventListener('click', () => setPlaybackMode('original'));
  btnSwitchCleaned.addEventListener('click', () => setPlaybackMode('cleaned'));

  // Keyboard Shortcuts (Space for Play/Pause, Key S or Tab for A/B switch)
  window.addEventListener('keydown', (e) => {
    if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,button,summary,a,select,[contenteditable]'))return;

    if (e.code === 'Space') {
      if (state.cleanedBuffer) {
        e.preventDefault();
        togglePlayPause();
      }
    } else if (e.code === 'KeyS' || e.code === 'KeyA') {
      if (state.cleanedBuffer) {
        e.preventDefault();
        setPlaybackMode(state.currentMode === 'cleaned' ? 'original' : 'cleaned');
      }
    }
  });

  // Window resize re-draws waveform
  window.addEventListener('resize', () => {
    const activeBuffer = state.currentMode === 'cleaned' ? state.cleanedBuffer : originalPlayback();
    if (activeBuffer) drawWaveform(activeBuffer, state.currentMode);
  });

  // Register Service Worker for PWA / Offline capability
  if ('serviceWorker' in navigator && location.protocol==='https:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('service-worker.js').catch(err => {
        console.log('SW registration note:', err);
      });
    });
  }

})();

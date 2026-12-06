/* global PDFLib */
import * as pdfjsLib from './vendor/pdf.min.mjs';
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const pdfInput = $('pdfInput');
  const imageInput = $('imageInput');
  const dropScreen = $('dropScreen');
  const dropZone = $('dropZone');
  const viewer = $('viewer');
  const pagesHost = $('pages');
  const insertLabel = $('insertLabel');
  const exportBtn = $('exportBtn');
  const newBtn = $('newBtn');
  const fileName = $('fileName');
  const toast = $('toast');
  const storageKey = 'naked.pdf-sign.saved-signature.v1';
  let internalClipboard = null;
  let saved = null;
  let textMode = false, draft = null;
  try {
    const value = JSON.parse(localStorage.getItem(storageKey));
    if (value?.dataUrl?.startsWith('data:image/png;base64,') && Number.isFinite(value.aspect) && value.aspect > 0) saved = value;
  } catch {}
  const selected = () => state.items.find(x => x.id === state.selectedId);
  function refreshTools() {
    const item = selected();
    const ready=!!state.pages.length;
    for (const id of ['duplicateBtn','cutBtn','copyBtn']) $(id).hidden = $(id).disabled = !item;
    $('editTextBtn').hidden = item?.kind !== 'text';
    $('saveBtn').hidden = $('saveBtn').disabled = !item || item.kind === 'text';
    $('cropBtn').hidden = $('cropBtn').disabled = !item || item.kind === 'text';
    $('pasteBtn').hidden = $('pasteBtn').disabled = !internalClipboard || !ready;
    $('reuseBtn').hidden = $('signatureSavedBtn').hidden = !saved || !ready;
    $('forgetBtn').hidden = !saved;
    const tools=$('itemTools');
    tools.hidden = !ready || !!draft || (!item && !internalClipboard && !saved);
    if(tools.hidden)tools.open=false;
  }
  function markSelected(id) {
    state.selectedId = id;
    pagesHost.querySelectorAll('.placed').forEach(el => el.classList.toggle('selected',el.dataset.id === id));
    refreshTools();
  }

  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;

  const state = {
    pdfBytes: null,
    pdfProxy: null,
    fileName: '',
    pages: [],
    items: [],
    selectedId: null,
    seq: 1,
  };

  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const normalizeAngle = (a) => ((a % 360) + 360) % 360;

  function notify(message, error = false) {
    toast.textContent = message;
    toast.className = `toast show${error ? ' error' : ''}`;
    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => { toast.className = 'toast'; }, 2200);
  }

  function resetAll() {
    cancelDraft();
    setTextMode(false);
    state.pdfBytes = null;
    state.pdfProxy?.destroy().catch(() => {});
    state.pdfProxy = null;
    $('editTools').hidden = true;
    state.fileName = '';
    state.pages = [];
    state.items = [];
    state.selectedId = null;
    state.seq = 1;
    pagesHost.innerHTML = '';
    fileName.textContent = '';
    viewer.hidden = true;
    dropScreen.hidden = false;
    exportBtn.disabled = true;
    newBtn.hidden = true;
    insertLabel.classList.add('disabled');
    insertLabel.disabled = true;
    refreshTools();
    pdfInput.value = '';
    imageInput.value = '';
  }

  async function loadPdf(file) {
    if (!file || (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name))) {
      notify('Seleziona un file PDF valido.', true);
      return;
    }

    try {
      const bytes = await file.arrayBuffer();
      const proxy = await pdfjsLib.getDocument({ data: bytes.slice(0), isEvalSupported: false, useWasm: false, useSystemFonts: true }).promise;
      cancelDraft();
      setTextMode(false);
      state.pdfBytes = bytes;
      state.pdfProxy?.destroy().catch(() => {});
      state.pdfProxy = proxy;
      state.fileName = file.name;
      state.items = [];
      state.selectedId = null;
      fileName.textContent = file.name;
      fileName.title = file.name;
      dropScreen.hidden = true;
      viewer.hidden = false;
      await renderPages();
      $('editTools').hidden = false;
      exportBtn.disabled = false;
      newBtn.hidden = false;
      insertLabel.disabled = false;
      insertLabel.classList.remove('disabled');
      refreshTools();
      notify(`PDF caricato: ${proxy.numPages} pagina${proxy.numPages === 1 ? '' : 'e'}.`);
    } catch (err) {
      console.error(err);
      notify('Impossibile aprire il PDF. Il file potrebbe essere danneggiato o protetto.', true);
    }
  }

  function targetCssWidth(baseWidth) {
    const available = Math.max(120, Math.min(960, window.innerWidth - 28));
    return Math.min(baseWidth * 1.32, available);
  }

  async function renderPages() {
    if (!state.pdfProxy) return;
    finishDraft();
    pagesHost.innerHTML = '';
    state.pages = [];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    for (let i = 0; i < state.pdfProxy.numPages; i++) {
      const page = await state.pdfProxy.getPage(i + 1);
      const base = page.getViewport({ scale: 1 });
      const cssWidth = targetCssWidth(base.width);
      const cssScale = cssWidth / base.width;
      const cssViewport = page.getViewport({ scale: cssScale });
      const renderViewport = page.getViewport({ scale: cssScale * dpr });

      const wrap = document.createElement('div');
      wrap.className = 'page-wrap';
      wrap.dataset.page = String(i);
      wrap.style.width = `${cssViewport.width}px`;
      wrap.style.height = `${cssViewport.height}px`;

      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(renderViewport.width);
      canvas.height = Math.ceil(renderViewport.height);
      canvas.style.width = `${cssViewport.width}px`;
      canvas.style.height = `${cssViewport.height}px`;

      const overlay = document.createElement('div');
      overlay.className = 'overlay';
      overlay.dataset.page = String(i);

      const number = document.createElement('div');
      number.className = 'page-number';
      number.textContent = `Pagina ${i + 1}`;

      wrap.append(canvas, overlay, number);
      pagesHost.appendChild(wrap);

      state.pages.push({
        page,
        wrap,
        canvas,
        overlay,
        rotation: normalizeAngle(page.rotate || 0),
      });

      const ctx = canvas.getContext('2d', { alpha: false });
      await page.render({ canvas, viewport: renderViewport }).promise;
    }
    renderItems();
  }

  function mostVisiblePageIndex() {
    if (!state.pages.length) return 0;
    const top = Math.max(0, document.querySelector('.toolbar').getBoundingClientRect().bottom);
    const bottom = window.innerHeight;
    let best = 0;
    let bestVisible = -1;
    state.pages.forEach((p, i) => {
      const r = p.wrap.getBoundingClientRect();
      const visible = Math.max(0, Math.min(r.bottom, bottom) - Math.max(r.top, top));
      if (visible > bestVisible) { bestVisible = visible; best = i; }
    });
    return best;
  }

  async function imageFileToPng(file) {
    if (!file || !/^image\/(png|jpeg|webp)$/i.test(file.type) || file.size>16*1024*1024) throw new Error('not-image');
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(file);
    });
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = dataUrl;
    });
    const maxSide = 4096;
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    return { dataUrl: canvas.toDataURL('image/png'), aspect: w / h };
  }

  async function addImages(files) {
    if (!state.pdfProxy) return;
    const list = [...files].filter(f => f.type.startsWith('image/'));
    if (!list.length) { notify('Seleziona almeno un’immagine valida.', true); return; }
    const pageIndex = mostVisiblePageIndex();
    let offset = 0;

    for (const file of list) {
      try {
        const asset = await imageFileToPng(file);
        placeAsset({...asset, name:file.name || 'Immagine', kind:'image'},pageIndex,offset);
        offset += 0.025;
      } catch (err) {
        console.error(err);
        notify(`Non riesco a leggere ${file.name}.`, true);
      }
    }
    renderItems();
    imageInput.value = '';
  }

  function placeAsset(asset, pageIndex = mostVisiblePageIndex(), offset = 0) {
    const p = state.pages[pageIndex];
    if (!p) return;
    const pageAspect = p.wrap.clientWidth / p.wrap.clientHeight;
    let w = asset.kind === 'text' ? Math.min(.72,Math.max(.09,asset.aspect*.031/pageAspect)) : .27;
    let h = w * pageAspect / asset.aspect;
    if (h > .28) { h = .28; w = h * asset.aspect / pageAspect; }
    const item = {...asset, id:'img-'+state.seq++, pageIndex, w, h, rotation:0,
      x:clamp(.5-w/2+offset,0,1-w), y:clamp(.5-h/2+offset,0,1-h)};
    state.items.push(item);
    state.selectedId = item.id;
    renderItems();
    return item;
  }
  function selectItem(id) { markSelected(id); }
  function cloneOnPage(item,pageIndex,offset=0) {
    if (!item || !state.pages[pageIndex]) return;
    if (pageIndex !== item.pageIndex || offset === 0) return placeAsset({
      dataUrl:item.dataUrl,aspect:item.aspect,name:item.name,kind:item.kind,text:item.text,layout:item.layout
    },pageIndex);
    const copy = {...item,id:'img-'+state.seq++,x:clamp(item.x+offset,0,1-item.w),y:clamp(item.y+offset,0,1-item.h)};
    state.items.push(copy); state.selectedId=copy.id; renderItems();
  }
  function copySelection(cut = false) {
    const item = selected();
    if (!item) return;
    internalClipboard = {...item};
    if (cut) removeItem(item.id);
    refreshTools();
    notify(cut ? 'Elemento tagliato. Puoi incollarlo in un’altra pagina.' : 'Copiato negli appunti dell’app.');
  }
  function pasteSelection() {
    if (!state.pages.length || !internalClipboard) return;
    cloneOnPage(internalClipboard, mostVisiblePageIndex());
    notify('Elemento incollato nella pagina visibile.');
  }
  function toImage(url){
    return new Promise((resolve,reject) => {const image = new Image(); image.onload=()=>resolve(image); image.onerror=reject; image.src=url;});
  }
  function cropped(input, allowWhite) {
    const width=input.width, height=input.height;
    const bytes=input.getContext('2d').getImageData(0,0,width,height).data;
    let x0=width,y0=height,x1=-1,y1=-1;
    for(let i=0;i<bytes.length;i+=4){
      if(bytes[i+3]<16 || (allowWhite && bytes[i]>=249 && bytes[i+1]>=249 && bytes[i+2]>=249)) continue;
      const x=(i/4)%width, y=Math.floor(i/4/width);
      x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
    }
    if(x1<0)return null;
    const pad=Math.max(2,Math.round(Math.min(width,height)*.02));
    x0=Math.max(0,x0-pad);y0=Math.max(0,y0-pad);x1=Math.min(width-1,x1+pad);y1=Math.min(height-1,y1+pad);
    const out=document.createElement('canvas');
    out.width=x1-x0+1;out.height=y1-y0+1;
    out.getContext('2d').drawImage(input,x0,y0,out.width,out.height,0,0,out.width,out.height);
    return {dataUrl:out.toDataURL('image/png'),aspect:out.width/out.height,x0,y0,width:out.width,height:out.height};
  }
  async function cropSelection() {
    const item = selected(); if(!item || item.kind==='text')return;
    try {
      const image=await toImage(item.dataUrl);
      if(!state.items.includes(item))return;
      const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
      canvas.getContext('2d').drawImage(image,0,0);
      const asset=cropped(canvas,true);
      if (!asset || (asset.width===canvas.width && asset.height===canvas.height)) return notify('Non ho trovato margini bianchi o trasparenti da ritagliare.');
      const oldW=item.w, oldH=item.h;
      item.w=oldW*asset.width/canvas.width;item.h=oldH*asset.height/canvas.height;
      const dx=((asset.x0+asset.width/2)/canvas.width-.5)*oldW;
      const dy=((asset.y0+asset.height/2)/canvas.height-.5)*oldH;
      const angle=item.rotation*Math.PI/180;
      const wrap=state.pages[item.pageIndex].wrap;
      const ratio=wrap.clientWidth/wrap.clientHeight;
      item.x=clamp(item.x+(oldW-item.w)/2+dx*Math.cos(angle)-dy*Math.sin(angle)/ratio,0,1-item.w);
      item.y=clamp(item.y+(oldH-item.h)/2+dx*Math.sin(angle)*ratio+dy*Math.cos(angle),0,1-item.h);
      item.aspect=asset.aspect;item.dataUrl=asset.dataUrl;renderItems();notify('Margini ritagliati.');
    } catch {notify('Non riesco a ritagliare questa immagine.',true);}
  }

  function removeItem(id) {
    state.items = state.items.filter(x => x.id !== id);
    if (state.selectedId === id) state.selectedId = null;
    renderItems();
  }

  function renderItems() {
    state.pages.forEach(p => p.overlay.innerHTML = '');
    for (const item of state.items) {
      const p = state.pages[item.pageIndex];
      if (!p) continue;
      const el = document.createElement('div');
      el.className = `placed${item.id === state.selectedId ? ' selected' : ''}`;
      el.dataset.id = item.id;
      el.dataset.kind = item.kind || 'image';
      el.style.left = `${item.x * 100}%`;
      el.style.top = `${item.y * 100}%`;
      el.style.width = `${item.w * 100}%`;
      el.style.height = `${item.h * 100}%`;
      el.style.transform = `rotate(${item.rotation}deg)`;
      el.innerHTML = `
        <img draggable="false" src="${item.dataUrl}" alt="">
        <span class="rotate-line"></span>
        <span class="handle resize" title="Ridimensiona"></span>
        <span class="handle rotate" title="Ruota"></span>
        <button class="delete" type="button" title="Elimina">×</button>`;
      el.querySelector('img').alt = item.kind === 'text' ? item.text : '';
      p.overlay.appendChild(el);
      bindPlaced(el, item, p);
    }
    refreshTools();
  }

  function bindPlaced(el, item, page) {
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.resize') || e.target.closest('.rotate') || e.target.closest('.delete')) return;
      e.preventDefault(); e.stopPropagation();
      markSelected(item.id);
      const startX = e.clientX, startY = e.clientY;
      const start = { x: item.x, y: item.y };
      el.setPointerCapture?.(e.pointerId);

      const move = (ev) => {
        const r = page.wrap.getBoundingClientRect();
        item.x = clamp(start.x + (ev.clientX - startX) / r.width, 0, 1 - item.w);
        item.y = clamp(start.y + (ev.clientY - startY) / r.height, 0, 1 - item.h);
        el.style.left = `${item.x * 100}%`;
        el.style.top = `${item.y * 100}%`;
      };
      const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up, { once: true });
      window.addEventListener('pointercancel', up, { once: true });
    });

    el.querySelector('.resize').addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      markSelected(item.id);
      const startX = e.clientX, startY = e.clientY;
      const startW = item.w, startH = item.h;
      const aspectNorm = startW / startH;
      const move = (ev) => {
        const r = page.wrap.getBoundingClientRect();
        const dw = (ev.clientX - startX) / r.width;
        const dh = (ev.clientY - startY) / r.height;
        const candidateW = Math.max(0.025, startW + dw);
        const candidateH = Math.max(0.025, startH + dh);
        if (Math.abs(dw) >= Math.abs(dh)) {
          item.w = Math.min(candidateW, 1 - item.x);
          item.h = Math.min(item.w / aspectNorm, 1 - item.y);
        } else {
          item.h = Math.min(candidateH, 1 - item.y);
          item.w = Math.min(item.h * aspectNorm, 1 - item.x);
        }
        el.style.width = `${item.w * 100}%`;
        el.style.height = `${item.h * 100}%`;
      };
      const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up, { once: true });
      window.addEventListener('pointercancel', up, { once: true });
    });

    el.querySelector('.rotate').addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      markSelected(item.id);
      const move = (ev) => {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        item.rotation = Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180 / Math.PI + 90;
        el.style.transform = `rotate(${item.rotation}deg)`;
      };
      const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up, { once: true });
      window.addEventListener('pointercancel', up, { once: true });
    });

    el.querySelector('.delete').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); removeItem(item.id); });
    el.addEventListener('click', (e) => { e.stopPropagation(); selectItem(item.id); });
    if(item.kind==='text') el.addEventListener('dblclick',(e)=>{e.stopPropagation();openDraft(item.pageIndex,item.x,item.y,item);});
  }

  function dataUrlToBytes(dataUrl) {
    const b64 = dataUrl.split(',')[1];
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function inverseRotatedPoint(xd, yd, W, H, rotation) {
    switch (normalizeAngle(rotation)) {
      case 90: return { x: W - yd, y: xd };
      case 180: return { x: W - xd, y: H - yd };
      case 270: return { x: yd, y: H - xd };
      default: return { x: xd, y: yd };
    }
  }

  async function exportPdf() {
    if (!state.pdfBytes) return;
    finishDraft();
    exportBtn.disabled = true;
    exportBtn.textContent = 'Esporto…';
    try {
      const pdfDoc = await PDFLib.PDFDocument.load(state.pdfBytes.slice(0));
      const pages = pdfDoc.getPages();
      const imageCache = new Map();
      let textFont;

      for (const item of state.items) {
        const page = pages[item.pageIndex];
        if (!page) continue;
        const W = page.getWidth(), H = page.getHeight();
        const rotation = normalizeAngle(page.getRotation().angle || 0);
        const dW = rotation === 90 || rotation === 270 ? H : W;
        const dH = rotation === 90 || rotation === 270 ? W : H;

        const w = item.w * dW;
        const h = item.h * dH;
        const cxD = (item.x + item.w / 2) * dW;
        const cyD = (1 - item.y - item.h / 2) * dH;
        const c = inverseRotatedPoint(cxD, cyD, W, H, rotation);

        // PDF rotation is counter-clockwise; CSS rotation is clockwise on the displayed page.
        const thetaDeg = rotation - item.rotation;
        const theta = thetaDeg * Math.PI / 180;
        const x = c.x - Math.cos(theta) * w / 2 + Math.sin(theta) * h / 2;
        const y = c.y - Math.sin(theta) * w / 2 - Math.cos(theta) * h / 2;

        // Use the PDF standard font for selectable/searchable text; render glyphs it
        // cannot encode via the same image fallback shown in the editor.
        if (item.kind === 'text' && item.layout) {
          textFont ??= await pdfDoc.embedFont(PDFLib.StandardFonts.Helvetica);
          const {lines,basisH}=item.layout;
          const size=54*h/basisH;
          let encodable=true;
          try { for(const line of lines) if(line) textFont.encodeText(line); }
          catch { encodable=false; }
          if(encodable){
            lines.forEach((line,i)=>{
              if(!line)return;
              const rise=h-(53+68*i)*h/basisH;
              page.drawText(line,{x:x-Math.sin(theta)*rise,y:y+Math.cos(theta)*rise,size,font:textFont,color:PDFLib.rgb(.08,.08,.08),rotate:PDFLib.degrees(thetaDeg)});
            });
            continue;
          }
        }
        let embedded = imageCache.get(item.dataUrl);
        if (!embedded) {
          embedded = await pdfDoc.embedPng(dataUrlToBytes(item.dataUrl));
          imageCache.set(item.dataUrl, embedded);
        }

        page.drawImage(embedded, {
          x, y, width: w, height: h,
          rotate: PDFLib.degrees(thetaDeg),
        });
      }

      const out = await pdfDoc.save();
      const blob = new Blob([out], { type: 'application/pdf' });
      const a = document.createElement('a');
      const stem = state.fileName.replace(/\.pdf$/i, '') || 'documento';
      a.href = URL.createObjectURL(blob);
      a.download = `${stem}-modificato.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      notify('PDF esportato.');
    } catch (err) {
      console.error(err);
      notify('Errore durante l’esportazione del PDF.', true);
    } finally {
      exportBtn.disabled = false;
      exportBtn.textContent = 'Scarica PDF';
    }
  }

  $('aboutBtn').addEventListener('click',()=>$('about').showModal());
  $('closeAbout').addEventListener('click',()=>$('about').close());
  $('openPdf').addEventListener('click',()=>pdfInput.click());
  $('demoBtn').addEventListener('click', async () => {
    const button=$('demoBtn'), open=$('openPdf');
    if(button.disabled)return;
    button.disabled=open.disabled=true;
    dropScreen.setAttribute('aria-busy','true');
    try {
      const pdf=await PDFLib.PDFDocument.create();
      const page=pdf.addPage([595.28,841.89]);
      const regular=await pdf.embedFont(PDFLib.StandardFonts.Helvetica);
      const bold=await pdf.embedFont(PDFLib.StandardFonts.HelveticaBold);
      const ink=PDFLib.rgb(.09,.09,.09), quiet=PDFLib.rgb(.28,.29,.30), line=PDFLib.rgb(.65,.66,.68);
      function label(value,x,y,size,font=regular,color=ink){page.drawText(value,{x,y,size,font,color});}
      function field(name,y){
        label(name,50,y,13,bold);
        page.drawLine({start:{x:50,y:y-51},end:{x:545,y:y-51},thickness:1,color:line});
      }
      pdf.setTitle('Simple PDF Sign - Documento demo');
      label('SIMPLE PDF SIGN  /  DEMO',50,773,12,bold);
      label('Documento di prova',50,720,32,bold);
      label('Esempio fittizio, senza valore legale.',50,681,14,regular,quiet);
      label('Scrivi un nome o una data. Poi aggiungi una firma di prova.',50,637,13);
      field('1. Testo',550);
      field('2. Firma',425);
      label('Scarica il PDF per vedere il risultato nel tuo lettore.',50,305,13,regular,quiet);
      const bytes=await pdf.save();
      const demo=new File([bytes],'simple-pdf-sign-demo.pdf',{type:'application/pdf'});
      await loadPdf(demo);
      if(!viewer.hidden)$('textBtn').focus({preventScroll:true});
    } catch (error) {
      console.error(error);
      notify('Impossibile aprire il PDF demo. Riprova o apri un tuo PDF.',true);
    } finally {
      button.disabled=open.disabled=false;
      dropScreen.removeAttribute('aria-busy');
    }
  });
  const addDialog=$('addDialog'), ink=$('signatureCanvas'), brush=ink.getContext('2d');
  let strokeId=null, last=null;
  function showPane(name){ $('drawPane').hidden=name!=='draw'; }
  function clearInk(){
    brush.clearRect(0,0,ink.width,ink.height);strokeId=null;last=null;$('addInk').disabled=true;
  }
  function point(e){
    const bounds=ink.getBoundingClientRect();
    return [(e.clientX-bounds.left)*ink.width/bounds.width,(e.clientY-bounds.top)*ink.height/bounds.height];
  }
  function draw(from,to){
    brush.lineWidth=7;brush.lineCap='round';brush.lineJoin='round';brush.strokeStyle='#141414';
    brush.beginPath();brush.moveTo(...from);brush.lineTo(...to);brush.stroke();
    $('addInk').disabled=false;
  }
  ink.addEventListener('pointerdown',e=>{
    if(strokeId!==null || e.button!==0)return;
    e.preventDefault();strokeId=e.pointerId;ink.setPointerCapture?.(strokeId);last=point(e);draw(last,[last[0]+.01,last[1]]);
  });
  ink.addEventListener('pointermove',e=>{if(e.pointerId===strokeId){const next=point(e);draw(last,next);last=next;}});
  for(const name of ['pointerup','pointercancel','lostpointercapture']) ink.addEventListener(name,e=>{if(e.pointerId===strokeId){strokeId=null;last=null;}});
  $('clearInk').addEventListener('click',clearInk);
  insertLabel.addEventListener('click',()=>{finishDraft();setTextMode(false);showPane(null);clearInk();addDialog.showModal();});
  $('closeAdd').addEventListener('click',()=>addDialog.close());
  $('imageBtn').addEventListener('click',()=>{addDialog.close();imageInput.click();});
  $('drawBtn').addEventListener('click',()=>showPane('draw'));
  $('addInk').addEventListener('click',()=>{
    const asset=cropped(ink,false);
    if(!asset)return;
    addDialog.close();placeAsset({...asset,name:'Firma a mano',kind:'image'});clearInk();notify('Firma aggiunta.');
  });
  const hint = $('viewerHint');
  const defaultHint = hint.textContent;
  function setTextMode(active) {
    textMode=active;
    viewer.classList.toggle('text-mode',active);
    $('textBtn').setAttribute('aria-pressed',String(active));
    hint.textContent=active ? 'Tocca un punto della pagina e scrivi. Premi Esc per uscire.' : defaultHint;
  }
  function textAsset(value) {
    const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
    const font='54px Arial, Helvetica, sans-serif';
    const lines=[];
    ctx.font=font;
    for(const paragraph of value.split('\n')){
      let line='';
      for(const token of Array.from(paragraph)){
        if(line && ctx.measureText(line+token).width>1000){lines.push(line);line='';}
        line+=token;
      }
      lines.push(line);
    }
    canvas.width=Math.ceil(Math.max(1,...lines.map(x=>ctx.measureText(x).width)))+3;
    canvas.height=lines.length*68+4;
    ctx.font=font;ctx.textBaseline='alphabetic';ctx.fillStyle='#141414';
    lines.forEach((line,i)=>ctx.fillText(line,0,53+i*68));
    return {dataUrl:canvas.toDataURL('image/png'),aspect:canvas.width/canvas.height,kind:'text',name:'Testo',
      text:value,layout:{lines,basisH:canvas.height}};
  }
  function cancelDraft() {
    if(!draft)return;
    const {box,item}=draft;draft=null;box.remove();
    if(item)renderItems();
    else refreshTools();
  }
  function finishDraft(){
    if(!draft)return;
    const {input,box,pageIndex,x,y,item}=draft;
    draft=null;
    const value=input.value.trim();
    box.remove();
    if(!value){if(item)renderItems();else refreshTools();return;}
    const asset=textAsset(value), page=state.pages[pageIndex];
    if(!page)return;
    const pxW=page.wrap.clientWidth,pxH=page.wrap.clientHeight;
    const prevFont=item?.layout ? 54*item.h*pxH/item.layout.basisH : 16;
    const textScale=prevFont/54;
    const nh=asset.layout.basisH*textScale/pxH,nw=asset.aspect*asset.layout.basisH*textScale/pxW;
    const fit=Math.min(1,.97/nw,.97/nh);
    const w=nw*fit,h=nh*fit;
    const placed={...asset,id:item?.id||'img-'+state.seq++,pageIndex,w,h,rotation:item?.rotation||0,
      x:clamp(x,0,1-w),y:clamp(y,0,1-h)};
    if(item)state.items=state.items.map(entry=>entry===item?placed:entry);
    else state.items.push(placed);
    state.selectedId=placed.id;
    renderItems();
    setTextMode(false);
  }
  function openDraft(pageIndex,x,y,item=null) {
    if(!state.pages[pageIndex])return;
    if(draft) finishDraft();
    const page=state.pages[pageIndex], overlay=page.overlay;
    const box=document.createElement('div');box.className='inline-draft';
    const input=document.createElement('textarea');
    input.rows=1;input.maxLength=180;input.placeholder='Scrivi qui…';input.setAttribute('aria-label','Testo sulla pagina '+(pageIndex+1));input.value=item?.text||'';
    const actions=document.createElement('div');actions.className='inline-actions';
    function action(label,cls,fn){const b=document.createElement('button');b.type='button';b.className='button '+cls;b.textContent=label;b.addEventListener('click',fn);actions.append(b);}
    action('Annulla','secondary',()=>{cancelDraft();setTextMode(false);$('textBtn').focus({preventScroll:true});});
    action('Fatto','primary',()=>{finishDraft();setTextMode(false);$('textBtn').focus({preventScroll:true});});
    box.append(input,actions);overlay.append(box);
    // Keep the input on-screen, but preserve the user's chosen placement.
    const inset=4, maxLeft=Math.max(inset,overlay.clientWidth-box.offsetWidth-inset);
    const dx=Math.min(maxLeft,Math.max(inset,x*overlay.clientWidth));
    const dy=Math.min(Math.max(inset,overlay.clientHeight-85),Math.max(inset,y*overlay.clientHeight));
    box.style.left=dx+'px';box.style.top=dy+'px';
    draft={box,input,pageIndex,x:item?item.x:clamp(x,0,1),y:item?item.y:clamp(y,0,1),item};
    refreshTools();
    if(item){overlay.querySelectorAll('.placed').forEach(el=>{if(el.dataset.id===item.id)el.hidden=true;});}
    box.addEventListener('click',e=>e.stopPropagation());
    input.addEventListener('keydown',e=>{
      if(e.isComposing)return;
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancelDraft();setTextMode(false);$('textBtn').focus({preventScroll:true});}
      if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();finishDraft();setTextMode(false);$('textBtn').focus({preventScroll:true});}
    });
    input.focus({preventScroll:true});
  }
  $('textBtn').addEventListener('click',()=>{
    if(draft){finishDraft();setTextMode(false);return;}
    setTextMode(!textMode);
    if(textMode)notify('Tocca la pagina per scrivere.');
  });
  $('editTextBtn').addEventListener('click',()=>{const item=selected();if(item?.kind==='text')openDraft(item.pageIndex,item.x,item.y,item);});
  $('duplicateBtn').addEventListener('click',()=>{const item=selected();if(item)cloneOnPage(item,item.pageIndex,.028);});
  $('cutBtn').addEventListener('click',()=>copySelection(true));
  $('copyBtn').addEventListener('click',()=>copySelection(false));
  $('pasteBtn').addEventListener('click',pasteSelection);
  $('cropBtn').addEventListener('click',cropSelection);
  $('saveBtn').addEventListener('click',()=>{
    const item=selected();
    if(!item || item.kind==='text')return;
    const value={dataUrl:item.dataUrl,aspect:item.aspect,name:'Firma salvata',kind:'image'};
    try {localStorage.setItem(storageKey,JSON.stringify(value));saved=value;refreshTools();notify('Firma salvata in questo browser.');}
    catch {notify('Non riesco a salvare la firma. Prova con un’immagine più piccola.',true);}
  });
  $('forgetBtn').addEventListener('click',()=>{
    try {localStorage.removeItem(storageKey);saved=null;refreshTools();notify('Firma salvata rimossa.');}
    catch {notify('Non riesco a rimuovere la firma salvata.',true);}
  });
  $('reuseBtn').addEventListener('click',()=>{if(saved)placeAsset(saved);});
  $('signatureSavedBtn').addEventListener('click',()=>{if(saved){addDialog.close();placeAsset(saved);}});
  const toolMenu=$('itemTools'), toolSummary=$('itemSummary');
  toolMenu.addEventListener('click',e=>{
    if(!e.target.closest('.item-menu button'))return;
    if(toolMenu.open){
      toolMenu.open=false;
      if(!draft && !toolMenu.hidden)toolSummary.focus({preventScroll:true});
    }
  });
  document.addEventListener('pointerdown',e=>{if(toolMenu.open && !toolMenu.contains(e.target))toolMenu.open=false;});
  toolMenu.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();toolMenu.open=false;toolSummary.focus({preventScroll:true});}});
  refreshTools();
  pdfInput.addEventListener('change', () => {if(pdfInput.files[0])loadPdf(pdfInput.files[0]);});
  imageInput.addEventListener('change', () => addImages(imageInput.files));
  exportBtn.addEventListener('click', exportPdf);
  newBtn.addEventListener('click',()=>{pdfInput.value='';pdfInput.click();});

  dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault(); dropZone.classList.remove('dragover');
    const file = [...e.dataTransfer.files].find(f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    if (file) loadPdf(file); else notify('Trascina un file PDF valido.', true);
  });

  pagesHost.addEventListener('click', (e) => {
    if(draft){return;}
    const overlay=e.target.closest('.overlay');
    if(textMode&&overlay){
      const bounds=overlay.getBoundingClientRect();
      openDraft(Number(overlay.dataset.page),(e.clientX-bounds.left)/bounds.width,(e.clientY-bounds.top)/bounds.height);
      return;
    }
    if (!e.target.closest('.placed')) markSelected(null);
  });

  window.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target.closest?.('input,textarea,[contenteditable]') || e.altKey || e.defaultPrevented) return;
    if(e.key==='Escape' && textMode){e.preventDefault();setTextMode(false);return;}
    if(e.key==='Enter' && textMode && e.target===$('textBtn') && !draft){
      e.preventDefault();openDraft(mostVisiblePageIndex(),.14,.18);return;
    }
    if(draft)return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedId) {
      e.preventDefault(); removeItem(state.selectedId); return;
    }
    if (!(e.metaKey || e.ctrlKey) || e.shiftKey) return;
    const key=e.key.toLowerCase(), item=selected();
    if ((key==='c' || key==='x') && item && !window.getSelection()?.toString()) {e.preventDefault();copySelection(key==='x');}
    if(key==='d' && item){e.preventDefault();cloneOnPage(item,item.pageIndex,.028);}
    if(key==='v' && internalClipboard && state.pages.length){e.preventDefault();pasteSelection();}
  });
  window.addEventListener('paste',(e)=>{
    if (document.querySelector('dialog[open]') || !state.pages.length || e.target.closest?.('input,textarea,[contenteditable]'))return;
    const images=Array.from(e.clipboardData?.files||[]).filter(f=>/^image\/(png|jpeg|webp)$/i.test(f.type));
    if(images.length){e.preventDefault();addImages(images);}

  });

  let resizeTimer, lastWidth=window.innerWidth;
  window.addEventListener('resize', () => {
    if (!state.pdfProxy || lastWidth===window.innerWidth) return;
    lastWidth=window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(renderPages, 180);
  });
})();

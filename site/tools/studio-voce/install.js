(() => {
  const button = document.getElementById('installBtn');
  const hint = document.getElementById('installHint');
  const local = ['127.0.0.1','localhost','[::1]'].includes(location.hostname);
  if (location.protocol==='https:' && !local) {
    document.getElementById('zipLink').hidden = false;
    button.hidden = false;
  } else if (!location.pathname.includes('/tools/studio-voce/')) {
    document.querySelector('.brand-badge').hidden = true;
  }
  let installEvent;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  function installed() {
    button.textContent = 'App installata';
    button.disabled = true;
    hint.hidden = true;
  }
  if (standalone()) installed();
  window.addEventListener('beforeinstallprompt', event => {event.preventDefault();installEvent = event;});
  window.addEventListener('appinstalled', installed);
  button.addEventListener('click', async () => {
    if (standalone()) return installed();
    if (installEvent) {
      const current = installEvent; installEvent = null;
      try {
        await current.prompt();
        if ((await current.userChoice).outcome === 'accepted') installed();
        return;
      } catch {}
    }
    hint.textContent = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      ? 'In Safari: Condividi → Aggiungi alla schermata Home.'
      : 'Usa il menu del browser: Installa app o, su Safari per Mac, File → Aggiungi al Dock. Se non è disponibile, usa lo ZIP.';
    hint.hidden = false;
  });
})();

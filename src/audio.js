const effects = (() => {
  const button = byId('sound');
  fullscreen.before(button);
  const Audio = window.AudioContext || window.webkitAudioContext;
  const clips = /* CLIPS */;
  const buffers = {};
  let context, loading, current;
  let enabled = Boolean(Audio);

  function stop() {
    current?.stop();
    current = null;
  }

  function updateButton() {
    button.setAttribute('aria-pressed',String(enabled));
    button.title = enabled ? 'Matikan efek suara' : 'Aktifkan efek suara';
  }

  function unavailable() {
    enabled = false;
    updateButton();
    button.disabled = true;
    button.title = 'Efek suara tidak tersedia di perangkat ini';
    button.setAttribute('aria-label',button.title);
  }

  // Buka audio langsung dari ketukan panitia, sebelum menunggu Google Sheets.
  async function prepare() {
    if (!enabled) return;
    try {
      context ??= new Audio();
      const resumed = context.resume();
      loading ??= Promise.all(Object.entries(clips).map(async ([name,base64]) => {
        const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
        buffers[name] = await context.decodeAudioData(bytes.buffer);
      }));
      // Perangkat yang memblokir audio tetap dapat menampilkan hasil.
      await Promise.race([Promise.all([resumed,loading]),delay(700)]);
      if (context.state !== 'running') unavailable();
    } catch {
      unavailable();
    }
  }

  function play(name) {
    if (!enabled || !buffers[name] || context.state !== 'running') return;
    try {
      stop();
      const source = context.createBufferSource();
      source.buffer = buffers[name];
      source.connect(context.destination);
      source.onended = () => { if (current === source) current = null; };
      source.start();
      current = source;
    } catch {
      unavailable();
    }
  }

  if (!Audio) unavailable();
  button.onclick = () => {
    enabled = !enabled;
    updateButton();
    if (enabled) prepare();
    else stop();
  };
  return {prepare,play,stop};
})();

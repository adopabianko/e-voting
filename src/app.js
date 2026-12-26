const review = byId('review');
const done = byId('done');
const guide = byId('guide');
const send = byId('send');
const back = byId('back');
const storageKey = 'dkm-al-abror-2027-pending';
const sheetErrors = {
  SHEET_ID: 'Panitia perlu menjalankan siapkan_ atau mengisi SHEET_ID di setelan proyek Apps Script.',
  SHEET_ACCESS: 'Panitia perlu memeriksa ID spreadsheet dan izin akses akun di Apps Script.',
  SHEET_LAYOUT: 'Panitia perlu memeriksa susunan tab Rekap dan Suara.'
};
let selected = null;
let pending = null;
let nextId = null;
let busy = false;
let timer;
let ballot = initialRound;
let pendingRound;

byId('demo').hidden = !demo;
document.querySelectorAll('.simulation').forEach(note => note.hidden = !demo);

function clearSelection() {
  clearTimeout(timer);
  selected = null;
  byId('summary').replaceChildren();
  byId('error').hidden = true;
  byId('message').hidden = false;
  byId('review-title').textContent = 'Konfirmasi pilihan';
  send.textContent = 'Kirim suara';
  send.hidden = false;
  back.hidden = false;
}

function choose(card, number) {
  if (pending || busy || review.open) return;
  clearSelection();
  selected = number;
  byId('summary').replaceChildren(
    card.querySelector('.portrait').cloneNode(true),
    card.querySelector('.name').cloneNode(true)
  );
  review.showModal();
  timer = setTimeout(() => review.close(), 90000);
}

function renderBallot(state) {
  ballot = state;
  nextId = null;
  const choices = byId('choices');
  choices.replaceChildren();
  if (state.error) {
    byId('ballotInfo').textContent = state.error === 'MOVING'
      ? 'Pergantian putaran sedang berlangsung. Mohon tunggu.'
      : sheetErrors[state.error] || 'Putaran belum tersedia. Hubungi panitia.';
    return;
  }
  byId('ballotInfo').textContent = (state.round > 1 ? 'Putaran '+state.round+' · ' : '') +
    'Ketuk salah satu calon untuk memberikan suara Anda.';
  choices.dataset.count = state.eligible.length;
  for (const number of state.eligible) {
    const i = number-1;
    const name = names[i];
    const card = byId('card').content.firstElementChild.cloneNode(true);
    card.querySelector('.name').textContent = name;
    card.querySelector('.number').textContent = '0' + (i + 1);
    card.setAttribute('aria-label', 'Pilih nomor ' + (i + 1) + ', ' + name);
    setPortrait(card, i);
    card.onclick = () => choose(card, i + 1);
    choices.append(card);
  }
}

renderBallot(initialRound);
function refreshBallot() {
  if (demo || document.hidden || pending || busy || review.open || done.open) return;
  google.script.run.withSuccessHandler(state=>{
    if (pending || busy || review.open || done.open || !state) return;
    if (state.error || !ballot.round || state.round > ballot.round) renderBallot(state);
  }).withFailureHandler(()=>{}).putaranAktif();
}

byId('help').onclick = () => guide.showModal();
document.querySelectorAll('.close').forEach(button => {
  button.onclick = () => button.closest('dialog').close();
});

function remember(id) {
  pending = id;
  pendingRound = ballot.round;
  // Simpan nomor putaran dan ID acak agar status bisa diperiksa setelah halaman dimuat ulang.
  if (!demo) {
    try {
      if (id) sessionStorage.setItem(storageKey, pendingRound+':'+id);
      else sessionStorage.removeItem(storageKey);
    } catch { /* Mode privat dapat membatasi penyimpanan dalam iframe. */ }
  }
}

function submitVote(id, number) {
  if (demo) return new Promise(resolve => setTimeout(() => resolve('OK'), 350));
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(reject, 35000);
    google.script.run
      .withSuccessHandler(result => {clearTimeout(timeout); resolve(result);})
      .withFailureHandler(() => {clearTimeout(timeout); reject();})
      .kirim(id, number, pendingRound);
  });
}

function showError(message) {
  byId('error').textContent = message;
  byId('error').hidden = false;
}

function finish() {
  review.close();
  clearSelection();
  byId('receipt').textContent = demo
    ? 'Simulasi selesai. Suara tidak disimpan.'
    : 'Suara Anda telah tercatat.';
  done.showModal();
  timer = setTimeout(() => done.close(), 5000);
}

async function transmit() {
  if (busy || (!selected && !pending)) return;
  busy = true;
  clearTimeout(timer);
  if (!pending) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    remember(Array.from(bytes, n => n.toString(16).padStart(2, '0')).join(''));
  }
  back.disabled = send.disabled = true;
  send.textContent = selected ? 'Mengirim…' : 'Memeriksa…';
  byId('error').hidden = true;
  let result;
  try {
    result = await submitVote(pending, selected);
  } catch {
    result = 'UNKNOWN';
  }
  busy = false;
  back.disabled = send.disabled = false;
  if (result === 'OK') {
    remember(null);
    finish();
  } else if (result === 'STALE') {
    remember(null);
    clearSelection();
    renderBallot({error:'MOVING'});
    byId('message').hidden = true;
    byId('review-title').textContent = 'Putaran berubah';
    send.hidden = true;
    back.focus();
    showError('Kiriman lama tidak masuk ke putaran baru. Hubungi panitia sebelum memilih kembali.');
  } else if (result === 'CLOSED') {
    remember(null);
    clearSelection();
    byId('message').hidden = true;
    byId('review-title').textContent = 'Pemilihan ditutup';
    send.hidden = true;
    back.focus();
    showError('Pemilihan masih ditutup. Silakan hubungi panitia.');
    timer = setTimeout(() => review.close(), 15000);
  } else if (result === 'MISSING') {
    // Pertahankan ID yang sama jika kiriman pertama masih tertunda di server.
    nextId = pending;
    remember(null);
    clearSelection();
    byId('review-title').textContent = 'Suara belum tercatat';
    byId('message').hidden = true;
    send.hidden = true;
    back.focus();
    showError('Kembali ke halaman pemilihan dan ulangi pilihan Anda.');
  } else {
    byId('summary').replaceChildren();
    byId('message').hidden = true;
    const setupError = sheetErrors[result];
    byId('review-title').textContent = setupError ? 'Rekap belum terhubung' : 'Status belum diketahui';
    back.hidden = true;
    send.textContent = selected ? 'Kirim ulang' : 'Periksa lagi';
    showError(setupError || 'Status kiriman belum dapat dipastikan. Periksa koneksi atau hubungi panitia, lalu coba lagi di layar ini.');
  }
}

send.onclick = () => {
  if (nextId) {remember(nextId); nextId = null;}
  transmit();
};
back.onclick = () => review.close();
review.oncancel = e => {if (busy || pending) e.preventDefault();};
review.onclose = () => {
  if (!review.open && !done.open) clearSelection();
  if (ballot.error) refreshBallot();
};
done.onclose = () => {
  clearTimeout(timer);
  document.querySelector('h1').focus({preventScroll:true});
};

if (!demo) {
  setInterval(refreshBallot,20000);
  document.addEventListener('visibilitychange',refreshBallot);
  try { pending = sessionStorage.getItem(storageKey); } catch {}
  if (pending) {
    const parts = pending.split(':');
    pendingRound = parts.length === 2 ? Number(parts[0]) : 1;
    pending = parts.pop();
    byId('review-title').textContent = 'Memeriksa kiriman terakhir';
    byId('message').hidden = true;
    back.hidden = true;
    review.showModal();
    transmit();
  }
}

document.title = 'Panel Panitia · DKM Al Abror';
byId('help').remove();
const access = byId('access');
const codeField = byId('accessCode');
const approval = byId('approval');
const change = byId('change');
const notice = byId('notice');
const panelErrors = {
  SET_CODE:'Tambahkan KODE_PANITIA di Setelan proyek → Properti skrip pada Apps Script.',
  DENIED:'Kode akses panitia salah.',
  CONFIG:'Periksa status Rekap!B4, tab Pengaturan dan arsip. Jangan menghapus tab.',
  SHEET_ID:'Periksa SHEET_ID di Properti skrip.',
  SHEET_ACCESS:'Spreadsheet tidak dapat dibuka. Periksa akses akun panitia.',
  SHEET_LAYOUT:'Periksa judul kolom Suara dan urutan nama di Rekap.',
  MISMATCH:'Jumlah suara belum cocok. Periksa rumus dan data di Rekap serta Suara.',
  CHANGED:'Data telah berubah. Perbarui data dan periksa kembali sebelum melanjutkan.',
  ARCHIVE:'Arsip tidak cocok. Periksa isi arsip bersama pengelola spreadsheet sebelum melanjutkan.',
  NO_TIE:'Putaran baru memerlukan hasil seri dan status TUTUP.',
  MOVING:'Perbarui data untuk melanjutkan pergantian putaran.',
  NETWORK:'Status belum dapat dipastikan. Perbarui data untuk memeriksa putaran aktif.'
};
let key = '';
let current;
let action;
let busy = false;
let simulate;
/* DEMO PANEL */

function request(command) {
  if (demo) return simulate(command);
  return new Promise((resolve,reject)=>{
    const timeout = setTimeout(reject,45000);
    google.script.run
      .withSuccessHandler(data=>{clearTimeout(timeout);resolve(data);})
      .withFailureHandler(()=>{clearTimeout(timeout);reject();})
      .panelPanitia(key,command,current || null);
  });
}

function row(n,score) {
  const item = document.createElement('div');
  item.className = 'contender';
  item.innerHTML = '<span class="portrait"><span class="arch"></span><span class="person"></span></span><strong><small></small></strong>';
  setPortrait(item,n-1);
  item.querySelector('small').textContent = 'CALON 0'+n;
  item.querySelector('strong').append(names[n-1]);
  if (score) {
    const value = document.createElement('b');
    value.textContent = score+' suara';
    item.append(value);
  } else if (demo && current.status === 'BUKA') {
    const vote = document.createElement('button');
    vote.textContent = '+1 suara';
    vote.onclick = ()=>run('contoh'+n);
    item.append(vote);
  }
  return item;
}

function render(data) {
  current = data;
  access.hidden = true;
  byId('dashboard').hidden = byId('panelFooter').hidden = false;
  const open = data.status === 'BUKA';
  const tie = data.leaders?.length > 1;
  const next = ['','','Kedua','Ketiga','Keempat','Kelima'][data.round+1] || 'ke-'+(data.round+1);
  byId('roundName').textContent = 'Putaran '+data.round;
  byId('roundStatus').textContent = open ? 'Dibuka' : 'Ditutup';
  byId('roundStatus').classList.toggle('open',open);
  byId('count').textContent = data.total.toLocaleString('id-ID');
  byId('history').textContent = data.round > 1 ? 'Tersimpan di Arsip Putaran '+(data.round-1)+'.' : 'Ketua DKM Al Abror · 2027–2031';
  byId('outcome').textContent = data.moving ? 'Pergantian tertunda' : open ? 'Pemilihan berlangsung' :
    tie ? 'Hasil seri' : data.total ? 'Ketua terpilih' : 'Belum ada suara';
  byId('explain').textContent = data.moving ? 'Lanjutkan untuk memeriksa ulang arsip dan menyelesaikan pergantian.' :
    open ? (demo ? 'Tambahkan suara contoh, lalu tutup pemilihan.' :
      'Pastikan nomor calon di tablet sesuai. Tunggu semua kiriman selesai sebelum menutup.') :
    tie ? 'Hanya calon dengan perolehan tertinggi berikut yang ikut putaran selanjutnya.' :
    data.total ? 'Hasil siap ditampilkan di halaman pengumuman.' : 'Periksa daftar calon sebelum membuka pemilihan.';
  const list = data.leaders?.length ? data.leaders : data.eligible;
  byId('contenders').replaceChildren(...list.map(n=>row(n,data.votes)));
  action = data.moving || tie ? 'lanjut' : open ? 'tutup' : !data.total ? 'buka' : null;
  change.textContent = data.moving ? 'Lanjutkan Pergantian' : tie ? 'Mulai Putaran '+next :
    open ? 'Tutup Pemilihan' : !data.total ? 'Buka Pemilihan' : 'Pemilihan Selesai';
}

function lockPanel() {
  key = '';
  current = action = null;
  notice.textContent = codeField.value = '';
  byId('dashboard').hidden = byId('panelFooter').hidden = true;
  access.hidden = false;
  codeField.focus();
}

async function run(command) {
  if (busy) return;
  busy = true;
  notice.textContent = command==='lihat' ? 'Memeriksa data…' : 'Memproses permintaan…';
  const buttons = document.querySelectorAll('.committee button');
  buttons.forEach(button=>button.disabled=true);
  let data;
  try { data = await request(command); }
  catch { data = {error:'NETWORK'}; }
  busy = false;
  buttons.forEach(button=>button.disabled=false);
  if (!data || data.error) {
    if (['DENIED','SET_CODE'].includes(data?.error)) lockPanel();
    notice.textContent = panelErrors[data?.error] || panelErrors.NETWORK;
    action = null;
    change.disabled = true;
    return;
  }
  notice.textContent = '';
  render(data);
  change.disabled = !action;
}

access.onsubmit = e=>{
  e.preventDefault();
  if (busy) return;
  key = codeField.value;
  codeField.value = '';
  run('lihat');
};
byId('reload').onclick = ()=>run('lihat');
change.onclick = ()=>{
  if (!action || busy) return;
  byId('approvalTitle').textContent = change.textContent+'?';
  byId('details').textContent = action === 'lanjut' ?
    'Hasil disimpan di Arsip Putaran '+current.round+'. Putaran '+(current.round+1)+' langsung dibuka dengan hitungan nol. Semua pemilih yang berhak memilih kembali.' :
    action === 'tutup' ? 'Sudah masuk '+current.total+' suara. Pastikan semua kiriman selesai.' :
    'Tablet akan menerima suara untuk putaran '+current.round+'.';
  approval.showModal();
  byId('cancelChange').focus();
};
byId('cancelChange').onclick = ()=>approval.close();
byId('confirmChange').onclick = ()=>{
  approval.close();
  if (action) run(action);
};
byId('lockPanel').onclick = ()=>demo ? location.reload() : lockPanel();
if (demo) {
  const note = document.createElement('span');
  note.id = 'panelDemo';
  note.textContent = 'SIMULASI · DATA CONTOH';
  fullscreen.before(note);
  byId('lockPanel').textContent = 'Ulangi simulasi';
  run('lihat');
} else lockPanel();

// EMAS-05 | Pemilihan Ketua DKM Al Abror 2027–2031
// Pemasangan pertama dari spreadsheet rekap: jalankan siapkan_ dari editor.
const CALON = ['M Arfan Dady', 'Ahmad Husen', 'Anis Alamsyah'];

function periksa_(ss) {
  const rekap = ss.getSheetByName('Rekap');
  const suara = ss.getSheetByName('Suara');
  if (!rekap || !suara ||
      suara.getRange('A3:C3').getValues()[0].join('|') !== 'ID surat suara|No. calon|Nama calon' ||
      rekap.getRange('B7:B9').getValues().flat().join('|') !== CALON.join('|')) {
    throw new Error('Periksa susunan tab Rekap dan Suara.');
  }
  return {ss, rekap, suara};
}

function siapkan_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Buka Apps Script dari spreadsheet rekap atau isi SHEET_ID di Setelan proyek.');
  periksa_(ss);
  PropertiesService.getScriptProperties().setProperty('SHEET_ID', ss.getId());
  cekKoneksi_();
}

function bukaRekap_() {
  const id = (PropertiesService.getScriptProperties().getProperty('SHEET_ID') || '').trim();
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) return {error: 'SHEET_ID'};
  let ss;
  try {
    ss = SpreadsheetApp.openById(id);
  } catch (error) {
    console.error(error.message);
    return {error: 'SHEET_ACCESS'};
  }
  try {
    return periksa_(ss);
  } catch (error) {
    console.error(error.message);
    return {error: 'SHEET_LAYOUT'};
  }
}

// Jalankan dari editor. Hanya membaca konfigurasi, tanpa mengirim suara.
function cekKoneksi_() {
  const {error, rekap} = bukaRekap_();
  if (error === 'SHEET_ID') throw new Error('Jalankan siapkan_ atau isi SHEET_ID dengan ID spreadsheet saja.');
  if (error === 'SHEET_ACCESS') throw new Error('Periksa SHEET_ID dan izin akses akun panitia.');
  if (error === 'SHEET_LAYOUT') throw new Error('Periksa tab Rekap dan Suara, nama calon, serta judul kolom.');
  const status = rekap.getRange('B4').getValue();
  if (!['BUKA','TUTUP'].includes(status)) throw new Error('Pilih BUKA atau TUTUP di Rekap!B4.');
  console.log('Rekap terhubung. Status pemilihan ' + status + '.');
}

const AWAL = {round:1, eligible:[1,2,3]};
const KONFIG = 'Putaran DKM Al Abror';
const ARSIP = 'Arsip Putaran ';

function terkunci_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const db = bukaRekap_();
    if (db.error) return db;
    const state = pengaturan_(db.ss);
    return state.error ? state : fn(db,state);
  } finally {
    lock.releaseLock();
  }
}

function pengaturan_(ss) {
  const sheet = ss.getSheetByName('Pengaturan');
  if (!sheet) return ss.getSheetByName(ARSIP+1) ? {error:'CONFIG'} : AWAL;
  const [key,round,list,phase] = sheet.getRange('A2:D2').getValues()[0];
  const eligible = String(list).split(' · ').map(Number);
  if (key !== KONFIG || !Number.isSafeInteger(round) || round < 1 ||
      !['AKTIF','PINDAH'].includes(phase) ||
      !['1 · 2','1 · 3','2 · 3','1 · 2 · 3'].includes(list) ||
      (round === 1 && eligible.length !== 3) ||
      (round > 1 && !ss.getSheetByName(ARSIP+(round-1)))) return {error:'CONFIG'};
  return {round,eligible,moving:phase === 'PINDAH'};
}

function putaranAktif() {
  return terkunci_((db,state) => state.moving ? {error:'MOVING'} : {
    round:state.round, eligible:state.eligible
  });
}

function doGet(e) {
  const page = e && e.parameter && e.parameter.halaman;
  const view = ['panitia','pengumuman'].includes(page) ? page : 'pilih';
  const title = view === 'panitia' ? 'Panel Panitia' : view === 'pengumuman' ? 'Pengumuman' : 'Pemilihan';
  const state = view === 'panitia' ? AWAL : putaranAktif();
  const html = halaman_().replace('data-page="pilih"', 'data-page="'+view+'"')
    .replace('/* ROUND */ null',JSON.stringify(state));
  return HtmlService.createHtmlOutput(html)
    .setTitle(title+' Ketua DKM Al Abror')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function baris_(sheet) {
  const count = sheet.getLastRow()-3;
  return count > 0 ? sheet.getRange(4,1,count,3).getValues() : [];
}

function hitung_(rows, eligible) {
  const totals = CALON.map(()=>0);
  const ids = new Set();
  for (const [id,number,name] of rows) {
    if (id === '' && number === '' && name === '') continue;
    if (!id || ids.has(id) || !eligible.includes(number) || name !== CALON[number-1]) {
      return {error:'MISMATCH'};
    }
    ids.add(id);
    totals[number-1]++;
  }
  const votes = Math.max(...totals);
  const leaders = votes ? eligible.filter(n => totals[n-1] === votes) : [];
  return {total:ids.size, totals, leaders, votes};
}

function perolehan_(db,state) {
  const rows = baris_(db.suara);
  const result = hitung_(rows,state.eligible);
  const recap = db.rekap.getRange('B4:D9').getValues();
  const status = recap[0][0];
  if (!['BUKA','TUTUP'].includes(status)) return {error:'CONFIG'};
  if (result.error || recap[0][2] !== result.total ||
      result.totals.some((n,i) => recap[i+3][1] !== n)) return {error:'MISMATCH'};
  return {...result,status,rows};
}

function hasilPemilihan() {
  return terkunci_((db,state)=>{
    if (state.moving) return {error:'MOVING'};
    if (db.rekap.getRange('B4').getValue() !== 'TUTUP') return {error:'OPEN'};
    const tally = perolehan_(db,state);
    if (tally.error) return tally;
    if (tally.status !== 'TUTUP') return {error:'OPEN'};
    if (!tally.total) return {error:'EMPTY'};
    const result = {winners:tally.leaders.map(n=>CALON[n-1]),votes:tally.votes,total:tally.total};
    if (state.round > 1) result.ballot = {round:state.round,eligible:state.eligible};
    return result;
  });
}

// Versi lama tanpa nomor putaran hanya berlaku untuk putaran pertama.
function kirim(id, nomor, round=1) {
  if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id) ||
      (nomor !== null && !AWAL.eligible.includes(nomor))) throw new Error('Surat suara tidak sah.');
  const result = terkunci_(({rekap,suara},state)=>{
    if (state.moving || round !== state.round) return 'STALE';
    if (nomor !== null && !state.eligible.includes(nomor)) return 'STALE';
    const count = suara.getLastRow()-3;
    if (count > 0 && suara.getRange(4,1,count,1).getValues().some(row=>row[0] === id)) return 'OK';
    if (nomor === null) return 'MISSING';
    if (rekap.getRange('B4').getValue() !== 'BUKA') return 'CLOSED';
    suara.appendRow([id,nomor,CALON[nomor-1]]);
    SpreadsheetApp.flush();
    return 'OK';
  });
  return result.error || result;
}

function panel_(state,tally) {
  if (tally.error) return tally;
  const {round,eligible} = state;
  const {status,total,leaders,votes} = tally;
  const data = {round,eligible,status,total};
  if (status === 'TUTUP') Object.assign(data,{leaders,votes});
  return data;
}

function simpanPengaturan_(sheet,round,eligible,phase) {
  sheet.getRange('A2:D2').setValues([[KONFIG,round,eligible.join(' · '),phase]]);
  SpreadsheetApp.flush();
}

function judul_(range) {
  range.setBackground('#084e3d').setFontColor('#ffffff').setFontWeight('bold');
}

// Simpan nilai tetap agar arsip tidak ikut berubah saat Suara dikosongkan.
function arsipkan_(ss,state,tally) {
  const name = ARSIP+state.round;
  let archive = ss.getSheetByName(name);
  if (!archive) {
    archive = ss.insertSheet(name);
    const extra = tally.rows.length+3-archive.getMaxRows();
    if (extra>0) archive.insertRowsAfter(archive.getMaxRows(),extra);
    archive.getRange('A1:C3').setValues([
      [name,'Total suara',tally.total],
      ['Nomor calon',state.eligible.join(' · '),'Seri'],
      ['ID surat suara','No. calon','Nama calon']
    ]);
    archive.getRange(4,1,tally.rows.length,1).setNumberFormat('@');
    archive.getRange(4,1,tally.rows.length,3).setValues(tally.rows);
    archive.getRange('E1:F4').setValues([['Calon','Suara'],...CALON.map((n,i)=>[n,tally.totals[i]])]);
    judul_(archive.getRange('A3:C3'));
    judul_(archive.getRange('E1:F1'));
    archive.setFrozenRows(3);
    archive.autoResizeColumns(1,6);
    SpreadsheetApp.flush();
  }
  return archive;
}

function sama_(a,b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

// Saat eksekusi terputus, PINDAH memblokir kiriman sampai arsip diverifikasi lagi.
function lanjut_(db,state,tally) {
  const {ss,suara,rekap} = db;
  const {round,eligible,moving} = state;
  if (tally.status !== 'TUTUP' || (!moving && tally.leaders.length < 2)) return {error:'NO_TIE'};
  let settings = ss.getSheetByName('Pengaturan');
  if (!settings) {
    settings = ss.insertSheet('Pengaturan');
    simpanPengaturan_(settings,round,eligible,'AKTIF');
    settings.getRange('A1:D1').setValues([['Pemilihan','Putaran','Nomor calon aktif','Tahap']]);
    judul_(settings.getRange('A1:D1'));
    settings.autoResizeColumns(1,4);
  }
  const archive = moving ? ss.getSheetByName(ARSIP+round) : arsipkan_(ss,state,tally);
  if (!archive) return {error:'ARCHIVE'};
  const original = baris_(archive);
  const saved = hitung_(original,eligible);
  if (saved.error || saved.leaders.length < 2 ||
      !sama_(archive.getRange('A1:C2').getValues(),[
        [ARSIP+round,'Total suara',saved.total],['Nomor calon',eligible.join(' · '),'Seri']]) ||
      !sama_(archive.getRange('E2:F4').getValues(),CALON.map((n,i)=>[n,saved.totals[i]])) ||
      (tally.total && !sama_(original,tally.rows))) return {error:'ARCHIVE'};
  if (!moving) simpanPengaturan_(settings,round,eligible,'PINDAH');
  if (rekap.getRange('B4').getValue() !== 'TUTUP' || !sama_(baris_(suara),tally.rows)) {
    return {error:'CHANGED'};
  }
  if (tally.total) {
    suara.getRange(4,1,tally.rows.length,3).clearContent();
    SpreadsheetApp.flush();
  }
  const next = {round:round+1,eligible:saved.leaders};
  const empty = perolehan_(db,next);
  if (empty.error || empty.total || empty.status !== 'TUTUP') return {error:'MISMATCH'};
  simpanPengaturan_(settings,next.round,next.eligible,'AKTIF');
  rekap.getRange('B4').setValue('BUKA');
  SpreadsheetApp.flush();
  return panel_(next,{...empty,status:'BUKA'});
}

function panelPanitia(kode,aksi,expected) {
  const secret = PropertiesService.getScriptProperties().getProperty('KODE_PANITIA');
  if (!secret) return {error:'SET_CODE'};
  if (typeof kode !== 'string' || kode !== secret) return {error:'DENIED'};
  return terkunci_((db,state)=>{
    const tally = perolehan_(db,state);
    if (tally.error) return tally;
    const current = panel_(state,tally);
    if (state.moving) current.moving = true;
    if (aksi === 'lihat') return current;
    if (!expected || expected.round !== state.round || expected.status !== tally.status ||
        expected.total !== tally.total || !sama_(expected.eligible,state.eligible) ||
        !sama_(expected.leaders,current.leaders) || expected.votes !== current.votes ||
        Boolean(expected.moving) !== Boolean(state.moving)) return {error:'CHANGED'};
    if (aksi === 'lanjut') return lanjut_(db,state,tally);
    if (state.moving) return {error:'MOVING'};
    if ((aksi === 'tutup' && tally.status === 'BUKA') ||
        (aksi === 'buka' && tally.status === 'TUTUP' && !tally.total)) {
      tally.status = aksi === 'tutup' ? 'TUTUP' : 'BUKA';
      db.rekap.getRange('B4').setValue(tally.status);
      SpreadsheetApp.flush();
      return panel_(state,tally);
    }
    return {error:'CHANGED'};
  });
}

function halaman_() {
  return /* HTML */;
}

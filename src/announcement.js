document.title = 'Pengumuman Ketua DKM Al Abror';
byId('help').remove();
if (demo) {
  const note = document.createElement('span');
  note.id = 'example';
  note.textContent = 'SIMULASI · DATA CONTOH';
  fullscreen.before(note);
}

const stage = document.querySelector('.stage');
const heading = byId('heading');
const initialTitle = heading.textContent;
const start = byId('start');
const warning = byId('warning');
const result = byId('result');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
/* AUDIO */
const formatNumber = new Intl.NumberFormat('id-ID');
const formatShare = new Intl.NumberFormat('id-ID',{style:'percent',maximumFractionDigits:1});
const errors = {
  MOVING:'Putaran sedang berganti. Tunggu hingga panitia selesai.',
  CONFIG:'Periksa tab Pengaturan dan arsip putaran bersama panitia.',
  OPEN:'Pemilihan masih terbuka. Panitia perlu memilih TUTUP di Rekap!B4 sebelum mengumumkan hasil.',
  EMPTY:'Belum ada suara yang masuk. Tidak ada pemenang untuk diumumkan.',
  MISMATCH:'Periksa tab Suara dan Rekap. Data belum cocok sehingga hasil belum bisa diumumkan.',
  SHEET_ID:'Spreadsheet belum terhubung. Periksa SHEET_ID di Apps Script.',
  SHEET_ACCESS:'Spreadsheet tidak dapat dibuka. Periksa izin akses akun panitia.',
  SHEET_LAYOUT:'Periksa susunan tab Rekap dan Suara serta urutan nama calon.',
  NETWORK:'Gagal mengambil hasil. Periksa koneksi internet dan coba lagi.'
};

function portrait(index) {
  const card = byId('nominee').content.firstElementChild.cloneNode(true);
  setPortrait(card,index);
  card.querySelector('figcaption').textContent = names[index];
  card.querySelector('.ordinal').textContent = '0' + (index + 1);
  return card;
}

let nominees;
function lineup(ballot) {
  nominees = ballot.eligible.map(n => portrait(n-1));
  byId('nominees').replaceChildren(...nominees);
  byId('opening').querySelector('.event').textContent =
    'Ketua DKM Al Abror · 2027–2031' + (ballot.round>1 ? ' · Putaran '+ballot.round : '');
}
if (!initialRound.error) lineup(initialRound);

function svgElement(tag,attributes) {
  const element = document.createElementNS('http://www.w3.org/2000/svg',tag);
  for (const [key,value] of Object.entries(attributes)) element.setAttribute(key,value);
  return element;
}

for (let i=0;i<12;i++) {
  byId('rosette').append(svgElement('rect',{
    x:63,y:63,width:274,height:274,rx:5,transform:'rotate(' + (i*7.5) + ' 200 200)'
  }));
}
for (let i=0;i<78;i++) {
  const star = document.createElement('i');
  const size = 3 + i % 7;
  Object.assign(star.style,{
    left:(i*37.1%99)+'%',top:(i*71.5%98)+'%',width:size+'px',height:size+'px',
    animationDelay:-(i%11)*.4+'s'
  });
  byId('stars').append(star);
}

function laurels(card) {
  const sprig = svgElement('svg',{viewBox:'0 0 100 260',class:'laurel','aria-hidden':true});
  sprig.append(svgElement('path',{d:'M96 245 Q-20 137 61 12',fill:'none',stroke:'#eec76d','stroke-width':2.5}));
  for (let i=0;i<11;i++) {
    const t=i/11;
    const x=96-232*t+197*t*t;
    const y=245-216*t-17*t*t;
    const tilt=Math.atan2(-232+394*t,216+34*t)*180/Math.PI;
    const pair=svgElement('g',{transform:'translate('+x+' '+y+') rotate('+tilt+')',fill:'url(#brass)'});
    for(const direction of [-1,1]) {
      pair.append(svgElement('path',{d:'M0 0Q-6 -17 22 -32Q23 -7 0 0',transform:'scale('+direction+' 1)'}));
    }
    sprig.append(pair);
  }
  const reflection=sprig.cloneNode(true);
  reflection.classList.add('mirror');
  card.append(sprig,reflection);
}

function fetchResult() {
  /* SAMPLE */
  return new Promise((resolve,reject)=>{
    const timeout=setTimeout(reject,30000);
    google.script.run
      .withSuccessHandler(data=>{clearTimeout(timeout);resolve(data);})
      .withFailureHandler(()=>{clearTimeout(timeout);reject();})
      .hasilPemilihan();
  });
}

async function spotlight() {
  heading.textContent='Siapakah Ketua DKM Terpilih?';
  stage.dataset.state='spotlight';
  if (reducedMotion.matches) {
    await delay(2000);
    return;
  }
  for(const duration of [820,540,360]) {
    for(const person of nominees) {
      person.classList.add('lit');
      effects.play('sorot');
      await delay(duration);
      person.classList.remove('lit');
    }
  }
  stage.dataset.state='pause';
  await delay(550);
}

async function countdown() {
  stage.dataset.state='countdown';
  byId('opening').hidden=true;
  byId('countdown').hidden=false;
  const digit=byId('digit');
  for(let n=5;n>=1;n--) {
    digit.textContent=n;
    effects.play('hitung');
    if (!reducedMotion.matches) {
      digit.animate([{opacity:0,transform:'scale(.72)'},{opacity:1,transform:'scale(1)'}],
        {duration:240,easing:'ease-out'});
      byId('second').animate([{strokeDashoffset:0},{strokeDashoffset:100}],{duration:1000});
    }
    await delay(1000);
  }
  byId('countdown').hidden=true;
  digit.textContent='';
}

let frame;
function celebrate() {
  if (reducedMotion.matches) return;
  const canvas=byId('celebration');
  const pen=canvas.getContext('2d');
  if (!pen) return;
  const width=canvas.width=innerWidth;
  const height=canvas.height=innerHeight;
  canvas.hidden=false;
  const colors=['#fff2bb','#c89a42','#ffd56f','#5cd7ad','#fffaf1'];
  // Dua semburan kertas dari bawah panggung. Gerak selalu mengikuti waktu nyata.
  const pieces=Array.from({length:190},(_,i)=>({
    side:i%2, delay:Math.random()*.72, speed:.04+Math.random()*.23,
    lift:1.02+Math.random()*.58, spin:Math.random()*9+3, phase:Math.random()*6,
    color:colors[i%colors.length],size:4+Math.random()*6
  }));
  const begin=performance.now();
  function draw(now) {
    const elapsed=(now-begin)/1000;
    pen.clearRect(0,0,width,height);
    for(const piece of pieces) {
      const t=elapsed-piece.delay;
      if (t<0) continue;
      const x=width*(piece.side+(piece.side?-1:1)*piece.speed*(1-Math.exp(-t))*
        2.1)+16*Math.sin(t*4+piece.phase);
      const y=height*(1.02-piece.lift*t+.46*t*t);
      if (y>height+20 || y < -20) continue;
      pen.save();
      pen.translate(x,y);
      pen.rotate(piece.phase+piece.spin*t);
      pen.fillStyle=piece.color;
      pen.fillRect(-piece.size/2,0,piece.size,1.7*piece.size*Math.sin(piece.spin*t));
      pen.restore();
    }
    if (elapsed<4.5) frame=requestAnimationFrame(draw);
    else canvas.hidden=true;
  }
  frame=requestAnimationFrame(draw);
}

function reveal({winners,votes,total}) {
  const tie=winners.length>1;
  const portraits=winners.map(name=>portrait(names.indexOf(name)));
  result.classList.toggle('tie',tie);
  byId('honor').textContent=tie ? 'Perolehan suara tertinggi' : 'Selamat kepada';
  byId('laureates').replaceChildren(...portraits);
  byId('winnerName').textContent=tie ? 'Hasil Seri' : winners[0];
  byId('office').textContent=tie ? 'Belum ada pemenang tunggal' : 'Ketua DKM Al Abror Terpilih · 2027–2031';
  byId('tally').querySelector('strong').textContent=(tie?'Masing-masing ':'')+formatNumber.format(votes)+' suara';
  byId('tally').querySelector('span').textContent='dari '+formatNumber.format(total)+' suara masuk · '+formatShare.format(votes/total);
  if (!tie) laurels(portraits[0]);
  stage.dataset.state='result';
  result.hidden=false;
  if (!tie) {
    effects.play('tepuk');
    celebrate();
  }
}

start.onclick=async()=>{
  if (stage.dataset.state!=='ready') return;
  stage.dataset.state='loading';
  start.disabled=true;
  start.querySelector('span').textContent='Memeriksa hasil…';
  warning.hidden=true;
  const audioReady=effects.prepare();
  let data;
  try {
    data=await fetchResult();
  } catch {
    data={error:'NETWORK'};
  }
  if (data?.error || !Array.isArray(data?.winners) || !data.winners.length ||
      !data.winners.every(name=>names.includes(name)) || !Number.isSafeInteger(data.votes) ||
      !Number.isSafeInteger(data.total) || data.votes<1 || data.total<data.winners.length*data.votes) {
    warning.textContent=errors[data?.error] || errors.NETWORK;
    warning.hidden=false;
    start.disabled=false;
    start.querySelector('span').textContent='Coba lagi';
    stage.dataset.state='ready';
    return;
  }
  start.querySelector('span').textContent='Mulai Pengumuman';
  lineup(data.ballot || {round:1,eligible:[1,2,3]});
  await audioReady;
  await spotlight();
  await countdown();
  reveal(data);
};

byId('resetStage').onclick=()=>{
  effects.stop();
  cancelAnimationFrame(frame);
  byId('celebration').hidden=true;
  result.hidden=true;
  byId('laureates').replaceChildren();
  byId('winnerName').textContent='';
  for(const node of byId('tally').children) node.textContent='';
  byId('opening').hidden=false;
  heading.textContent=initialTitle;
  start.disabled=false;
  stage.dataset.state='ready';
  start.focus({preventScroll:true});
};

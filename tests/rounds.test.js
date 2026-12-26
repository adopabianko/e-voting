import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';

const code = readFileSync('dist/Code.gs','utf8');
const names = ['M Arfan Dady','Ahmad Husen','Anis Alamsyah'];
const id = n => n.toString(16).padStart(32,'0');
const access = 'test-panel-code';
const plain = value => JSON.parse(JSON.stringify(value));

function server(numbers,status='TUTUP') {
  let locked = false;
  const props = {SHEET_ID:'test',KODE_PANITIA:access};
  class Sheet {
    rows = [];
    getLastRow() {return this.rows.length;}
    getMaxRows() {return 1000;}
    setFrozenRows(){}
    autoResizeColumns(){}
    appendRow(row) {assert(locked);this.rows.push(Array.from(row));}
    getRange(row,col,h,w) {
      if (typeof row==='string') {
        const [,a,b,c,d] = row.match(/^([A-Z])(\d+)(?::([A-Z])(\d+))?$/);
        col = a.charCodeAt(0)-64;
        row = +b;
        h = +(d || b)-row+1;
        w = (c || a).charCodeAt(0)-63-col;
      }
      const sheet = this;
      return {
        getValues() {
          return Array.from({length:h},(_,i)=>Array.from({length:w},(_,j)=>
            sheet.rows[row-1+i]?.[col-1+j] ?? ''));
        },
        setValues(values) {
          assert(locked);
          assert.equal(values.length,h);
          values.forEach((line,i)=>{
            assert.equal(line.length,w);
            const dest = sheet.rows[row-1+i] ??= [];
            line.forEach((val,j)=>dest[col-1+j]=val);
          });
          return this;
        },
        setNumberFormat(){return this;},
        setBackground(){return this;},
        setFontColor(){return this;},
        setFontWeight(){return this;},
        clearContent(){
          assert(locked && status==='TUTUP' && sheet===suara);
          assert.deepEqual([row,col,h,w],[4,1,suara.rows.length-3,3]);
          assert.equal(sheets.Pengaturan.rows[1][3],'PINDAH');
          sheet.rows.splice(3);
          if (sheet.failClear) throw Error('simulasi terputus');
        }
      };
    }
  }
  const suara = new Sheet();
  suara.rows = [[],[],['ID surat suara','No. calon','Nama calon'],
    ...numbers.map((n,i)=>[id(i),n,names[n-1]])];
  const rekap = {getRange(address) {
    if (address==='B7:B9') return {getValues:()=>names.map(n=>[n])};
    if (address==='B4') return {getValue:()=>status,setValue(val){assert(locked);status=val;}};
    assert.equal(address,'B4:D9');
    const counts = names.map((_,i)=>suara.rows.slice(3).filter(row=>row[1]===i+1).length);
    return {getValues:()=>[[status,'',counts.reduce((a,b)=>a+b,0)],[],[],
      ...names.map((n,i)=>[n,counts[i]])]};
  }};
  const sheets = {Suara:suara,Rekap:rekap};
  const ss = {
    getSheetByName:name=>sheets[name],
    insertSheet(name){assert(locked && !sheets[name]);return sheets[name]=new Sheet();}
  };
  const ctx = {
    SpreadsheetApp:{openById:()=>ss,flush(){assert(locked);}},
    LockService:{getScriptLock:()=>({waitLock(){assert(!locked);locked=true;},releaseLock(){assert(locked);locked=false;}})},
    PropertiesService:{getScriptProperties:()=>({getProperty:key=>props[key]})},
    HtmlService:{createHtmlOutput:html=>({html,setTitle(){return this;},addMetaTag(){return this;}})}
  };
  runInNewContext(code,ctx);
  const panel = (cmd='lihat',expected,key=access)=>plain(ctx.panelPanitia(key,cmd,expected));
  const page = halaman=>ctx.doGet({parameter:{halaman}}).html;
  return {ctx,props,panel,page,sheets,suara};
}

test('kontrol panitia menolak kode salah, suara kosong, hasil tunggal dan status terbuka',()=>{
  for(const [numbers,status] of [[[],'TUTUP'],[[1,2,3,3],'TUTUP'],[[1,2],'BUKA']]) {
    const {props,panel,sheets} = server(numbers,status);
    assert.equal(panel('lihat',null,'salah').error,'DENIED');
    const state = panel();
    if(status==='BUKA') assert(!('leaders' in state || 'votes' in state));
    assert.equal(panel('lanjut',state,'').error,'DENIED');
    assert.equal(panel('lanjut',state).error,'NO_TIE');
    delete props.KODE_PANITIA;
    assert.equal(panel('lihat').error,'SET_CODE');
    assert.deepEqual(Object.keys(sheets),['Suara','Rekap']);
  }
});

test('arsip lengkap, putaran berulang, penomoran tetap dan kiriman basi ditolak',()=>{
  const {panel,sheets,ctx,suara} = server([1,3,2,3,1]);
  const rows = plain(suara.rows.slice(3));
  const first = panel();
  assert.deepEqual(first.leaders,[1,3]);
  assert.equal(panel('lanjut',{...first,total:2}).error,'CHANGED');
  const second = panel('lanjut',first);
  assert.deepEqual(second,{round:2,eligible:[1,3],status:'BUKA',total:0});
  assert.deepEqual(sheets['Arsip Putaran 1'].rows.slice(3).map(r=>r.slice(0,3)),rows);
  assert.equal(suara.rows.length,3);
  assert.equal(panel('lanjut',first).error,'CHANGED');
  assert.equal(ctx.kirim(id(9),3),'STALE');
  assert.equal(ctx.kirim(id(10),2,2),'STALE');
  assert.equal(ctx.kirim(id(11),1,1),'STALE');
  assert.equal(ctx.kirim(id(12),null,1),'STALE');
  assert.equal(ctx.kirim(id(13),1,2),'OK');
  assert.equal(ctx.kirim(id(13),1,2),'OK');
  assert.equal(ctx.kirim(id(14),3,2),'OK');
  assert.equal(panel('tutup',second).error,'CHANGED');
  const closed = panel('tutup',panel());
  assert.equal(closed.total,2);
  assert.equal(ctx.hasilPemilihan().votes,1);
  const third = panel('lanjut',closed);
  assert.deepEqual(third,{round:3,eligible:[1,3],status:'BUKA',total:0});
  assert.equal(sheets['Arsip Putaran 2'].rows[0][2],2);
  assert.equal(sheets['Arsip Putaran 1'].rows[0][2],5);
  assert.equal(ctx.kirim(id(15),3,3),'OK');
  panel('tutup',panel());
  assert.deepEqual(plain(ctx.hasilPemilihan()),{winners:[names[2]],votes:1,total:1,ballot:{round:3,eligible:[1,3]}});
  assert.equal(panel('lanjut',panel()).error,'NO_TIE');
});

test('arsip berbeda tidak ditimpa, putaran terputus bisa dilanjutkan setelah verifikasi',()=>{
  const a = server([1,2]);
  a.sheets['Arsip Putaran 1']=new a.suara.constructor();
  a.sheets.Pengaturan=new a.suara.constructor();
  a.sheets.Pengaturan.rows=[[],['Putaran DKM Al Abror',1,'1 · 2 · 3','AKTIF']];
  assert.equal(a.panel('lanjut',a.panel()).error,'ARCHIVE');
  assert.equal(a.suara.rows.length,5);
  assert.equal(a.sheets['Arsip Putaran 1'].rows.length,0);
  const {panel,ctx,suara,sheets} = server([1,2,3]);
  suara.failClear=true;
  assert.throws(()=>panel('lanjut',panel()),/terputus/);
  assert.equal(ctx.kirim(id(17),1,1),'STALE');
  assert.equal(ctx.hasilPemilihan().error,'MOVING');
  assert(panel().moving);
  assert.deepEqual(panel('lanjut',panel()),{round:2,eligible:[1,2,3],status:'BUKA',total:0});
  assert.equal(sheets['Arsip Putaran 1'].rows[0][2],3);
});

let browser;
before(async()=>{browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'});});
after(async()=>browser?.close());

test('simulasi panel menampilkan konfirmasi, seri berikutnya dan pemenang tunggal',async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.goto(pathToFileURL('dist/Panitia.html').href);
  assert.equal(await page.textContent('#change'),'Mulai Putaran Kedua');
  await page.click('#change');
  await page.click('#cancelChange');
  assert.equal(await page.textContent('#count'),'45');
  const confirm=async()=>{await page.click('#change');await page.click('#confirmChange');};
  await confirm();
  assert.equal(await page.textContent('#count'),'0');
  await page.locator('.contender button').first().click();
  await page.locator('.contender button').last().click();
  await confirm();
  assert.equal(await page.textContent('#change'),'Mulai Putaran Ketiga');
  await confirm();
  await page.locator('.contender button').last().click();
  await confirm();
  assert.equal(await page.textContent('#outcome'),'Ketua terpilih');
  assert(await page.isDisabled('#change'));
  await page.close();
});

test('halaman resmi panel, tablet, dan monitor mengikuti putaran yang sama',async()=>{
  const {page:html,ctx,panel} = server([1,3,1,3,2]);
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  await context.route('https://dkm.test/*',r=>r.fulfill({contentType:'text/html',body:html(new URL(r.request().url()).pathname.slice(1))}));
  await context.exposeFunction('rpc',(name,args)=>plain(ctx[name](...args)));
  await context.addInitScript(()=>{
    window.google={script:{run:{
      withSuccessHandler(fn){this.ok=fn;return this;},
      withFailureHandler(fn){this.fail=fn;return this;},
      panelPanitia(...args){rpc('panelPanitia',args).then(this.ok,this.fail);},
      putaranAktif(){rpc('putaranAktif',[]).then(this.ok,this.fail);},
      kirim(...args){rpc('kirim',args).then(this.ok,this.fail);}
    }}};
  });
  const tablet = await context.newPage();
  await tablet.goto('https://dkm.test/pilih');
  await tablet.locator('.card').first().click();
  await page.goto('https://dkm.test/panitia');
  assert(!code.includes(access) && !code.includes('total:45,leaders'));
  assert(await page.isHidden('#dashboard'));
  await page.fill('#accessCode',access);
  await page.click('#access button');
  await page.click('#change');
  await page.click('#confirmChange');
  await page.waitForFunction(()=>document.querySelector('#roundName').textContent==='Putaran 2');
  await page.click('#lockPanel');
  assert(await page.isHidden('#dashboard'));
  await tablet.click('#send');
  await tablet.waitForSelector('#error',{timeout:3000});
  assert.equal(await tablet.textContent('#review-title'),'Putaran berubah');
  await tablet.click('#back');
  await tablet.waitForSelector('#choices[data-count="2"]',{timeout:3000});
  assert.equal(panel().total,0);
  await tablet.close();
  await page.goto('https://dkm.test/pilih');
  assert.deepEqual(await page.locator('.card .number').allTextContents(),['01','03']);
  await page.locator('.card').last().click();
  await page.click('#send');
  await page.waitForSelector('#done');
  assert.deepEqual(panel('tutup',panel()).leaders,[3]);
  await page.goto('https://dkm.test/pengumuman');
  assert.deepEqual(await page.locator('#nominees figcaption').allTextContents(),[names[0],names[2]]);
  await context.close();
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test, before, after } from 'node:test';
import { runInNewContext } from 'node:vm';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';

const code = readFileSync('dist/Code.gs','utf8');
const demo = readFileSync('dist/Index.html','utf8');
const candidates = ['M Arfan Dady','Ahmad Husen','Anis Alamsyah'];
const live = runInNewContext(code + '\nhalaman_()');

test('50 kiriman berbeda, pengulangan, penutupan, dan validasi server', () => {
  const rows = [];
  let open = false;
  let locked = false;
  const rekap = {getRange(address) {
    if (address === 'B7:B9') return {getValues:()=> candidates.map(name=>[name])};
    assert.equal(address,'B4');
    return {getValue:()=>open?'BUKA':'TUTUP'};
  }};
  const suara = {
    getLastRow:()=>3+rows.length,
    getRange(...args){
      if (args[0]==='A3:C3') return {getValues:()=>[['ID surat suara','No. calon','Nama calon']]};
      assert.deepEqual(args,[4,1,rows.length,1]);
      return {getValues:()=> rows.map(([id])=>[id])};
    },
    appendRow(row){assert(locked); rows.push(Array.from(row));}
  };
  const ss = {getSheetByName:name=>({Rekap:rekap,Suara:suara})[name],getId:()=> 'test'};
  const properties = new Map();
  const ctx = {
    PropertiesService:{getScriptProperties:()=>({setProperty:properties.set.bind(properties),getProperty:properties.get.bind(properties)})},
    SpreadsheetApp:{getActiveSpreadsheet:()=>ss,openById:id=>{assert.equal(id,'test');return ss;},flush:()=>assert(locked)},
    LockService:{getScriptLock:()=>({waitLock(){assert(!locked);locked=true;},releaseLock(){locked=false;}})}
  };
  runInNewContext(code,ctx);
  const id = i => String(i).padStart(32,'0');
  assert.equal(ctx.kirim(id(1),1),'SHEET_ID');
  assert.throws(()=>ctx.cekKoneksi_(),/SHEET_ID/);
  properties.set('SHEET_ID','https://docs.google.com/spreadsheets/d/test/edit');
  assert.equal(ctx.kirim(id(1),null),'SHEET_ID');
  properties.set('SHEET_ID','inaccessible');
  assert.equal(ctx.kirim(id(1),1),'SHEET_ACCESS');
  ctx.siapkan_();
  assert.equal(properties.get('SHEET_ID'),'test');
  candidates.push('Salah');
  try { assert.equal(ctx.kirim(id(1),1),'SHEET_LAYOUT'); }
  finally { candidates.pop(); }
  ctx.cekKoneksi_();
  assert(!locked);
  assert.equal(rows.length,0);
  assert.throws(()=>ctx.kirim('invalid',1));
  for (const invalid of [0,'1',4,-1,1.5]) assert.throws(()=>ctx.kirim(id(0),invalid));
  assert.equal(ctx.kirim(id(1),1),'CLOSED');
  assert.equal(rows.length,0);
  open = true;
  for(let i=0;i<50;i++){
    assert.equal(ctx.kirim(id(i),null),'MISSING');
    assert.equal(ctx.kirim(id(i),i%3+1),'OK');
    assert.equal(ctx.kirim(id(i),i%3+1),'OK');
    assert.deepEqual(rows[i],[id(i),i%3+1,candidates[i%3]]);
  }
  open = false;
  assert.equal(ctx.kirim(id(0),null),'OK');
  assert.equal(ctx.kirim(id(0),2),'OK');
  assert.equal(ctx.kirim(id(50),1),'CLOSED');
  assert(!locked);
  assert.equal(rows.length,50);
  assert.deepEqual(candidates.map(name=> rows.filter(r=>r[2]===name).length),[17,17,16]);
});

let browser;
before(async()=>{browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'});});
after(async()=>browser?.close());

test('tablet dan ponsel, navigasi, pembatalan, dan simulasi',async()=>{
  const page = await browser.newPage({hasTouch:true});
  await page.goto(pathToFileURL('dist/Index.html').href);
  assert.equal(await page.locator('#sound').count(),0);
  await page.evaluate(()=>document.fonts.ready);
  assert.deepEqual(await page.locator('.card .name').allTextContents(),candidates);
  for(const [width,height] of [[768,1024],[820,1180],[1024,768],[1280,800],[1366,768],[600,960],[960,600],[390,844],[375,667],[320,568]]){
    await page.setViewportSize({width,height});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
      document.querySelector('#choices').getBoundingClientRect().bottom<=innerHeight),width+'x'+height);
  }
  await page.setViewportSize({width:1024,height:768});
  const photos = JSON.parse(demo.match(/const photos = (\[.*?\]);/)[1]);
  if (photos[0]) {
    for (const [i, name] of candidates.entries()) {
      const card = page.locator('.card').nth(i);
      await card.tap();
      assert.equal(await page.textContent('#summary .name'), name);
      const matchingPhoto = await page.evaluate(async index => {
        const src = photos[index];
        const img = new Image();
        img.src = src;
        await img.decode();
        const original = document.querySelectorAll('.card .photo')[index];
        const review = document.querySelector('#summary .photo');
        return [original, review].every(el => {
          if (!getComputedStyle(el).backgroundImage.includes(src)) return false;
          if (!customFraming) return true;
          return img.naturalWidth === 590 && img.naturalHeight === 750
            && getComputedStyle(el).clipPath === 'none' && !!el.closest('.framed');
        });
      }, i);
      assert(matchingPhoto);
      await page.tap('#back');
    }
  }
  await page.tap('#help');
  assert.equal(await page.textContent('#guide .version'),'Versi EMAS-05');
  await page.tap('#guide .primary');
  await page.tap('.card');
  await page.tap('#back');
  await page.locator('.card').nth(2).tap();
  assert.equal(await page.textContent('#summary .name'),candidates[2]);
  await page.tap('#send');
  await page.waitForSelector('#done');
  assert.match(await page.textContent('#receipt'),/tidak disimpan/);
  assert.equal(await page.textContent('#summary'),'');
  await page.tap('#done button');
  assert.equal(await page.locator('dialog[open]').count(),0);
  await page.close();
});

test('mode resmi menunggu server, menolak ketuk ganda, lalu mengulang dengan ID sama',async()=>{
  const page=await browser.newPage();
  await page.route('https://dkm.test/',route=>route.fulfill({contentType:'text/html',body:live}));
  await page.addInitScript(()=>{
    window.calls=[];
    window.google={script:{run:{
      withSuccessHandler(fn){this.ok=fn;return this;},
      withFailureHandler(fn){this.fail=fn;return this;},
      kirim(id,num){window.calls.push([id,num]);}
    }}};
  });
  await page.goto('https://dkm.test/');
  assert(await page.isHidden('#demo'));
  await page.locator('.card').nth(1).click();
  await page.evaluate(()=>{document.querySelector('#send').click();document.querySelector('#send').click();});
  await page.keyboard.press('Escape');
  assert(await page.isVisible('#review'));
  assert.equal(await page.evaluate(()=>calls.length),1);
  await page.evaluate(()=>google.script.run.ok('CLOSED'));
  assert.match(await page.textContent('#error'),/ditutup/);
  await page.click('#back');
  await page.locator('.card').nth(1).click();
  await page.click('#send');
  await page.evaluate(()=>google.script.run.ok('SHEET_ID'));
  assert.match(await page.textContent('#error'),/SHEET_ID/);
  assert(await page.isHidden('#done'));
  await page.click('#send');
  await page.evaluate(()=>google.script.run.fail());
  assert(await page.isHidden('#back'));
  await page.click('#send');
  const calls = await page.evaluate(()=>window.calls);
  assert.equal(calls.length,4);
  assert.equal(calls[1][1],2);
  assert.deepEqual(calls[1],calls[2]);
  assert.deepEqual(calls[1],calls[3]);
  await page.reload();
  await page.waitForFunction(()=>window.calls.length===1);
  assert.deepEqual(await page.evaluate(()=>window.calls[0]),[calls[1][0],null]);
  await page.evaluate(()=>google.script.run.ok('OK'));
  assert.match(await page.textContent('#receipt'),/tercatat/);
  assert.equal(await page.evaluate(()=>sessionStorage.length),0);
  await page.close();
});

test('halaman pemasangan menghasilkan skrip yang sama dan menerima tiga gambar pengganti',async()=>{
  const page=await browser.newPage();
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.copied=text}}));
  await page.goto(pathToFileURL('dist/Pasang.html').href);
  if (demo.includes('const photos = ["data:image/')) {
    assert.equal(await page.locator('img:visible').count(), 3);
    assert.match(await page.textContent('#status'), /sudah terpasang/);
  }
  await page.click('#copy');
  assert.equal(await page.evaluate(()=>window.copied===undefined),false);
  assert((await page.evaluate(()=>window.copied))===code);
  const [popup] = await Promise.all([page.waitForEvent('popup'),page.click('#rehearse')]);
  await popup.waitForSelector('#start');
  assert.match(await popup.textContent('#example'),/SIMULASI/);
  assert(await popup.evaluate(()=>document.scripts[0].textContent.includes('votes:19,total:42')));
  await popup.close();
  for(const input of await page.locator('input').all()) await input.setInputFiles('assets/calon.webp');
  await page.click('#copy');
  const photoHtml=runInNewContext(await page.evaluate(()=>window.copied)+'\nhalaman_()');
  assert.match(photoHtml.slice(photoHtml.indexOf('const photos = '),photoHtml.indexOf('const photos = ')+60),/data:image\/webp/);
  assert(!photoHtml.includes('data-mode="demo"'));
  assert(photoHtml.includes('const customFraming = false;'));
  assert.equal(live,demo.replace('data-mode="demo"','data-mode="live"'));
  await page.close();
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test, before, after } from 'node:test';
import { runInNewContext } from 'node:vm';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';

const code=readFileSync('dist/Code.gs','utf8');
const names=['M Arfan Dady','Ahmad Husen','Anis Alamsyah'];
const demo=readFileSync('dist/Pengumuman.html','utf8');

function makeServer(numbers, status='TUTUP') {
  let locked=false;
  const rows=numbers.map((n,i)=>[String(i+1).padStart(32,'0'),n,names[n-1]]);
  const counts=names.map((_,i)=>numbers.filter(n=>n===i+1).length);
  const rekap={getRange(range) {
    if (range==='B7:B9') return {getValues:()=>names.map(name=>[name])};
    if (range==='B4') return {getValue:()=>status};
    assert.equal(range,'B4:D9');
    return {getValues:()=>[[status,'',numbers.length],[],[],...counts.map((n,i)=>[names[i],n])]};
  }};
  const suara={
    getLastRow:()=>rows.length+3,
    getRange(...args) {
      if (args[0]==='A3:C3') return {getValues:()=>[['ID surat suara','No. calon','Nama calon']]};
      assert(locked);
      assert.deepEqual(args,[4,1,rows.length,3]);
      return {getValues:()=>rows};
    }
  };
  const ctx={
    LockService:{getScriptLock:()=>({waitLock(){assert(!locked);locked=true;},releaseLock(){locked=false;}})},
    SpreadsheetApp:{openById:()=>({getSheetByName:key=>({Rekap:rekap,Suara:suara})[key]})},
    PropertiesService:{getScriptProperties:()=>({getProperty:()=> 'test'})},
    HtmlService:{createHtmlOutput:html=>({html,setTitle(){return this;},addMetaTag(){return this;}})}
  };
  runInNewContext(code,ctx);
  return {
    page:mode=>ctx.doGet({parameter:{halaman:mode}}).html,
    result:()=>{
      const value=ctx.hasilPemilihan();
      assert(!locked);
      return JSON.parse(JSON.stringify(value));
    },
    rows,counts
  };
}

test('pengumuman hanya membaca hasil tertutup, termasuk seri dan lebih dari 50 suara',()=>{
  assert.deepEqual(makeServer([1,1,3],'BUKA').result(),{error:'OPEN'});
  assert.deepEqual(makeServer([]).result(),{error:'EMPTY'});
  assert.deepEqual(makeServer([2,1,1,2,3]).result(),{winners:names.slice(0,2),votes:2,total:5});
  assert.deepEqual(makeServer([1,3,2]).result(),{winners:names,votes:1,total:3});
  for(const [i,name] of names.entries()) {
    const ballots=Array(60).fill(i+1).concat([1,2,3]);
    assert.deepEqual(makeServer(ballots).result(),{winners:[name],votes:61,total:63});
  }
});

test('hasil ditahan saat ada data yang tidak cocok, nomor salah, atau ID ganda',()=>{
  const server=makeServer([1,2,3]);
  server.counts[0]=5;
  assert.deepEqual(server.result(),{error:'MISMATCH'});
  server.counts[0]=1;
  server.rows[1][0]=server.rows[0][0];
  assert.deepEqual(server.result(),{error:'MISMATCH'});
  assert.deepEqual(makeServer([1,4]).result(),{error:'MISMATCH'});
  assert.deepEqual(makeServer([1,2],'').result(),{error:'OPEN'});
});

let browser;
before(async()=>{browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'});});
after(async()=>browser?.close());

test('tombol panitia, sembilan sorotan, urutan 5 sampai 1, hasil resmi dan pengulangan',async()=>{
  const server=makeServer([3,1,3,3,2]);
  assert.match(server.page(),/data-page="pilih"/);
  const live=server.page('pengumuman');
  assert.match(live,/data-mode="live" data-page="pengumuman"/);
  assert(!code.includes('votes:19,total:42'));
  assert(demo.includes('votes:19,total:42'));
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  await page.route('https://monitor.test/',r=>r.fulfill({contentType:'text/html',body:live}));
  await page.addInitScript(()=>{
    window.requests=0;
    window.cues=[];
    const play=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args) {
      const cue = this.buffer.duration < .4 ? 'sorot' : this.buffer.duration < 2 ? 'hitung' : 'tepuk';
      cues.push([cue,document.querySelector('.stage').dataset.state]);
      return play.apply(this,args);
    };
    window.google={script:{run:{
      withSuccessHandler(fn){this.ok=fn;return this;},
      withFailureHandler(fn){this.fail=fn;return this;},
      hasilPemilihan(){window.requests++;}
    }}};
  });
  await page.goto('https://monitor.test/');
  assert.equal(await page.locator('#choices,#example').count(),0);
  assert.equal(await page.evaluate(()=>requests),0);
  await page.evaluate(()=>{
    const wait=window.setTimeout;
    window.setTimeout=(fn,ms,...args)=>wait(fn,ms<2000?ms/25:ms,...args);
    window.digits=[];
    window.turns=[];
    new MutationObserver(()=>{if(digit.textContent) digits.push(digit.textContent);}).observe(digit,{childList:true});
    new MutationObserver(()=>{const lit=document.querySelector('.lit figcaption');if(lit) turns.push(lit.textContent);}).observe(nominees,{attributes:true,subtree:true});
    start.click();
    start.click();
  });
  assert.equal(await page.evaluate(()=>requests),1);
  for(const error of ['OPEN','EMPTY','MISMATCH','NETWORK']){
    await page.evaluate(error=>{
      if(error==='NETWORK') google.script.run.fail();
      else google.script.run.ok({error});
    },error);
    assert(await page.isVisible('#warning'));
    assert(await page.isHidden('#result'));
    await page.click('#start');
  }
  assert.deepEqual(await page.evaluate(()=>cues),[]);
  await page.evaluate(r=>google.script.run.ok(r),server.result());
  await page.waitForSelector('#result',{timeout:3500});
  assert.deepEqual(await page.evaluate(()=>digits),['5','4','3','2','1']);
  assert.deepEqual(await page.evaluate(()=>turns),[...names,...names,...names]);
  const sequence=[...Array(9).fill(['sorot','spotlight']),...Array(5).fill(['hitung','countdown'])];
  assert.deepEqual(await page.evaluate(()=>cues.splice(0)),[...sequence,['tepuk','result']]);
  assert.equal(await page.textContent('#winnerName'),names[2]);
  assert.equal(await page.textContent('#tally strong'),'3 suara');
  assert.match(await page.textContent('#tally span'),/5 suara masuk · 60%/);
  await page.click('#resetStage');
  await page.click('#start');
  await page.evaluate(r=>google.script.run.ok(r),makeServer([1,2,3]).result());
  await page.waitForSelector('#result',{timeout:3500});
  assert.equal(await page.textContent('#winnerName'),'Hasil Seri');
  assert.deepEqual(await page.evaluate(()=>cues),sequence);
  assert.deepEqual(await page.locator('#laureates figcaption').allTextContents(),names);
  assert(await page.isHidden('#celebration'));
  await page.close();
});

test('suara bisa dibisukan, dinyalakan lagi dan dihentikan saat kembali ke awal',async()=>{
  const page=await browser.newPage({hasTouch:true});
  await page.goto(pathToFileURL('dist/Pengumuman.html').href);
  await page.evaluate(()=>{
    const wait=window.setTimeout;
    window.setTimeout=(fn,ms)=>wait(fn,ms/15);
    window.played=0;
    window.stopped=0;
    const play=AudioBufferSourceNode.prototype.start;
    const stop=AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.start=function(){played++;return play.call(this);};
    AudioBufferSourceNode.prototype.stop=function(){stopped++;return stop.call(this);};
  });
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'true');
  await page.tap('#sound');
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'false');
  await page.tap('#start');
  await page.waitForSelector('#result');
  assert.equal(await page.evaluate(()=>played),0);
  await page.tap('#resetStage');
  await page.tap('#sound');
  for (const action of ['#resetStage','#sound']) {
    await page.tap('#start');
    await page.waitForSelector('#result');
    assert.equal(await page.evaluate(()=>played),15);
    await page.evaluate(()=>{played=stopped=0;});
    await page.tap(action);
    assert.equal(await page.evaluate(()=>stopped),1);
  }
  await page.close();
});

test('hasil tetap tampil tanpa dukungan Web Audio',async()=>{
  const page=await browser.newPage({reducedMotion:'reduce'});
  await page.addInitScript(()=>{window.AudioContext=window.webkitAudioContext=undefined;});
  await page.goto(pathToFileURL('dist/Pengumuman.html').href);
  assert(await page.isDisabled('#sound'));
  await page.evaluate(()=>{
    const wait=window.setTimeout;
    window.setTimeout=fn=>wait(fn,5);
  });
  await page.click('#start');
  await page.waitForSelector('#result');
  assert.equal(await page.textContent('#winnerName'),names[1]);
  await page.close();
});

test('simulasi terpisah, tampilan monitor, tablet dan ponsel',async()=>{
  const page=await browser.newPage({reducedMotion:'reduce'});
  await page.goto(pathToFileURL('dist/Pengumuman.html').href);
  await page.evaluate(()=>document.fonts.ready);
  assert.match(await page.textContent('#example'),/SIMULASI/);
  const dimensions=[[1920,1080],[1366,768],[1280,720],[1024,768],[960,600],[768,1024],[390,844]];
  for(const phase of ['ready','result']){
    for(const [width,height] of dimensions){
      await page.setViewportSize({width,height});
      const bounds=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
      assert.deepEqual(bounds,[width,height],phase+' '+width+'x'+height+' '+bounds);
    }
    if(phase==='ready'){
      await page.evaluate(()=>{
        const wait=window.setTimeout;
        window.setTimeout=(fn,ms)=>wait(fn,ms/50);
      });
      await page.click('#start');
      await page.waitForSelector('#result',{timeout:2000});
      assert(await page.isHidden('#celebration'));
    }
  }
  await page.close();
});

import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const data = (type, path) => 'data:' + type + ';base64,' + readFileSync(path).toString('base64');
const assets = ['lora', 'plus-jakarta-sans'].map(font => {
  const folder = 'node_modules/@fontsource-variable/' + font;
  return {font, license:read(folder+'/LICENSE'), url:data('font/woff2', folder+'/files/'+font+'-latin-wght-normal.woff2')};
});
// Foto bawaan sudah mencakup latar dan bingkai. Jangan kemas foto mentah.
const numbers = [1,2,3];
const replacements = numbers.map(i => ['jpg','jpeg','png','webp'].find(ext => existsSync('photos/'+i+'.'+ext)));
const frames = 'photos/2027-2031/framed/';
const customFraming = !replacements.some(Boolean) && numbers.every(i => existsSync(frames+i+'.webp'));
if (!customFraming && !replacements.some(Boolean) && existsSync('photos/2027-2031/1.webp')) {
  throw Error('Bingkai belum siap. Jalankan node scripts/render-portraits.js dahulu.');
}
const photos = numbers.map((i,index) => {
  if (customFraming) return data('image/webp',frames+i+'.webp');
  const type = replacements[index];
  return type ? data('image/'+(type === 'jpg' ? 'jpeg' : type), 'photos/'+i+'.'+type) : '';
});
if (photos.some(Boolean) && !photos.every(Boolean)) throw Error('Lengkapi foto 1, 2, dan 3 di folder photos.');
const style = [read('src/style.css'),read('src/announcement.css'),read('src/panel.css')].join('\n')
  .replace('PORTRAITS', () => photos[0] ? '' : data('image/webp','assets/calon.webp'))
  .replace('SKYLINE', () => data('image/svg+xml','assets/skyline.svg'))
  .replace('TILE', () => data('image/svg+xml','assets/tile.svg'))
  .replace('LORA', () => assets[0].url)
  .replace('JAKARTA', () => assets[1].url);
const effects = Object.fromEntries(['sorot','hitung','tepuk'].map(name =>
  [name,readFileSync('assets/audio/'+name+'.mp3').toString('base64')]));
const html = read('src/index.html')
  .replace('/* STYLE */', () => style + '\n/*\n' + assets.map(a=>a.license).join('\n') + '\n*/')
  .replace('/* STAGE */', () => read('src/announcement.html'))
  .replace('/* PANEL */', () => read('src/panel.html'))
  .replace('/* ADMIN */', () => read('src/panel.js'))
  .replace('/* SHOW */', () => read('src/announcement.js')
    .replace('/* AUDIO */', () => read('src/audio.js').replace('/* CLIPS */', () => JSON.stringify(effects))))
  .replace('/* APP */', () => read('src/app.js'))
  .replace('/* COMMON */', () => read('src/common.js')
    .replace('/* FRAMING */', String(customFraming))
    .replace('/* PHOTOS */', () => JSON.stringify(photos)));
const live = html.replace('data-mode="demo"','data-mode="live"');
const sample = 'return Promise.resolve({winners:[names[1]],votes:19,total:42});';
const simulation = html.replace('/* SAMPLE */', sample);
const examplePanel = read('src/panel-demo.js');
const code = read('src/server.gs').replace('/* HTML */', () => JSON.stringify(live));
mkdirSync('dist', {recursive:true});
writeFileSync('dist/Index.html', html);
writeFileSync('dist/Pengumuman.html', simulation.replace('data-page="pilih"', 'data-page="pengumuman"'));
writeFileSync('dist/Panitia.html',html.replace('data-page="pilih"', 'data-page="panitia"')
  .replace('/* DEMO PANEL */',()=>examplePanel));
writeFileSync('dist/Code.gs', code);
const encode = str => JSON.stringify(str).replaceAll('<','\\u003c');
const setup = read('src/setup.html')
  .replace('/* EXAMPLE */', () => encode(sample))
  .replace('/* PANEL EXAMPLE */', () => encode(examplePanel))
  .replace('SHEET_URL','https://docs.google.com/spreadsheets/d/1TwwNx9esIOPWibfxSe55H60Fgkvio8SagnNzKV-Wxpw/edit?usp=drivesdk')
  .replace('/* SERVER */', () => encode(read('src/server.gs')))
  .replace('/* BASE */', () => encode(html));
writeFileSync('dist/Pasang.html', setup);

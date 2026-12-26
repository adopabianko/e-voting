// Renders the same three portrait components once in Chromium, outside the Apps Script iframe.
import { chromium } from 'playwright-core';
import { readFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const webp = path => 'data:image/webp;base64,' + readFileSync(path).toString('base64');
const template = readFileSync('scripts/portrait.html','utf8')
  .replace('MIHRAB', () => webp('assets/mihrab.webp'));
const dir = 'photos/2027-2031';
mkdirSync(dir+'/framed',{recursive:true});
const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'});
try {
  const page = await browser.newPage({viewport:{width:590,height:750}});
  for (const number of [1,2,3]) {
    await page.setContent(template);
    await page.evaluate(async ({src,number}) => {
      const photo = document.querySelector('.photo');
      photo.classList.add('photo-' + number);
      photo.style.setProperty('--photo', 'url("' + src + '")');
      for (const selector of ['.mihrab','.photo']) {
        const image = new Image();
        image.src = getComputedStyle(document.querySelector(selector)).backgroundImage.match(/url\("([^"]+)"\)/)[1];
        await image.decode();
      }
    }, {src:webp(dir+'/'+number+'.webp'),number});
    const png = await page.screenshot({omitBackground:true});
    execFileSync('magick',['png:-','-quality','93',dir+'/framed/'+number+'.webp'],{input:png});
  }
} finally {
  await browser.close();
}

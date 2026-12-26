const photos = /* PHOTOS */;
const customFraming = /* FRAMING */;
const names = ['M Arfan Dady', 'Ahmad Husen', 'Anis Alamsyah'];
const byId = id => document.getElementById(id);
const demo = document.body.dataset.mode === 'demo';
const initialRound = /* ROUND */ null || {round:1,eligible:[1,2,3]};

function setPortrait(card, i) {
  const person = card.querySelector('.person');
  if (photos[i]) {
    person.classList.add('photo');
    if (customFraming) person.parentElement.classList.add('framed');
    card.querySelector('.portrait').classList.add('has-photo');
    person.style.setProperty('--photo','url("' + photos[i] + '")');
  } else {
    person.style.setProperty('--pos', i * 50 + '%');
  }
}

const fullscreen = byId('screen');
fullscreen.hidden = !document.fullscreenEnabled;
fullscreen.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    fullscreen.hidden = true;
  }
};
document.onfullscreenchange = () => {
  const full = Boolean(document.fullscreenElement);
  fullscreen.setAttribute('aria-label', full ? 'Keluar layar penuh' : 'Layar penuh');
  fullscreen.querySelector('path').setAttribute('d', full
    ? 'M3 8h5V3m8 0v5h5M8 21v-5H3m18 0h-5v5'
    : 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5');
};


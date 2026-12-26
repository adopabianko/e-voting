import './build.js';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const port = Number(process.env.PORT || 5173);
createServer((req,res) => {
  const url = new URL(req.url,'http://localhost');
  const setup = url.pathname === '/pasang';
  const show = url.pathname === '/pengumuman' || url.searchParams.get('halaman') === 'pengumuman';
  const panel = url.pathname === '/panitia' || url.searchParams.get('halaman') === 'panitia';
  if (!setup && !show && !panel && !['/', '/index.html'].includes(url.pathname)) return res.writeHead(404).end();
  res.writeHead(200, {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
  res.end(readFileSync(setup ? 'dist/Pasang.html' : panel ? 'dist/Panitia.html' : show ? 'dist/Pengumuman.html' : 'dist/Index.html'));
}).listen(port, process.env.HOST || '127.0.0.1', () => console.log('Simulasi di http://localhost:'+port));

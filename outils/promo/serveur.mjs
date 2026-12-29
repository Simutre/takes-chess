// Reçoit les images calculées par promo.html et les range dans portail/ ; assemble les vidéos avec ffmpeg.
// Usage : node outils/promo/serveur.mjs, puis ouvrir /outils/promo/promo.html sur le serveur de développement.
import http from 'node:http';
import fs from 'node:fs';
import { spawn } from 'node:child_process';

const DOSSIER = new URL('../../portail/', import.meta.url);
fs.mkdirSync(DOSSIER, { recursive: true });
let video = null;

http.createServer((q, r) => {
  r.setHeader('access-control-allow-origin', 'http://localhost:5178');
  const u = new URL(q.url, 'http://x'), nom = u.searchParams.get('nom');
  if (nom && !/^[a-z0-9-]+\.(png|jpg|mp4)$/.test(nom)) { r.writeHead(400).end(); return; }
  const lots = [];
  q.on('data', (d) => lots.push(d));
  q.on('end', async () => {
    const corps = Buffer.concat(lots);
    if (u.pathname === '/image') fs.writeFileSync(new URL(nom, DOSSIER), corps);
    if (u.pathname === '/debut') {
      video = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '30', '-i', '-',
        '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', nom],
      { cwd: DOSSIER, stdio: ['pipe', 'inherit', 'inherit'] });
    }
    if (u.pathname === '/trame' && !video.stdin.write(corps)) await new Promise((ok) => video.stdin.once('drain', ok));
    if (u.pathname === '/fin') { const v = video; v.stdin.end(); await new Promise((ok) => v.on('close', ok)); }
    r.end('ok');
  });
}).listen(5199, '127.0.0.1', () => console.log('prêt sur 5199'));

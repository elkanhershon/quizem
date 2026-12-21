const fs = require('fs');
let s = fs.readFileSync('src/icons/userIcons.ts', 'utf8');
s = s.replace(/^import.*$/m, '')
  .replace(/: string/g, '')
  .replace(/: Record<GameId, string>/g, '')
  .replace(/export /g, '');
const USER_ICONS = new Function(s + '; return USER_ICONS;')();
const ids = Object.keys(USER_ICONS);
console.log('keys:', ids.join(','));
let allOk = ids.length === 9;
for (const k of ids) {
  const v = USER_ICONS[k];
  const b64 = v.split(',')[1];
  const buf = Buffer.from(b64, 'base64');
  const ok = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  if (!ok) allOk = false;
  console.log(k, buf.length + 'bytes', ok ? 'PNG-OK' : 'BAD');
}
// cross-check against the processed PNG files on disk
for (const k of ids) {
  const disk = fs.readFileSync(`src/icons/png/${k}.png`);
  const embedded = Buffer.from(USER_ICONS[k].split(',')[1], 'base64');
  console.log(k, disk.equals(embedded) ? 'matches disk' : 'MISMATCH');
}
console.log(allOk ? 'ALL OK' : 'FAILURES PRESENT');

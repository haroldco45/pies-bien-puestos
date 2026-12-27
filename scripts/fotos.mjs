// Robot de fotos: baja fotos exactas de Wikimedia Commons (licencias libres) y guarda sus créditos
import fs from 'node:fs';
const UA = { 'User-Agent': 'VibrasPositivasHM-app/1.0 (https://github.com/haroldco45/pies-bien-puestos)' };
const FOTOS = {
  justicia: 'Palacio de Justicia de Colombia - Bogotá - Colombia 2024.jpg',
  obra: 'Construction workers examine new road surface.jpg',
  asfalto: 'Asphalt paver working.jpg',
  colegio: 'Institución Educativa Efe Gómez sede Marco Fidel Suárez - Fredonia.jpg',
  caucasia: 'Iglesia de la Sagrada Familia-Caucasia.jpg'
};
const credits = JSON.parse(fs.readFileSync('img/credits.json', 'utf8'));
const strip = s => (s || '').replace(/<[^>]+>/g, '').trim();
for (const [k, title] of Object.entries(FOTOS)) {
  if (fs.existsSync(`img/${k}.jpg`)) continue;
  try {
    const u = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', titles: 'File:' + title, prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '1280' });
    const ii = Object.values((await (await fetch(u, { headers: UA })).json()).query.pages)[0].imageinfo[0];
    const r = await fetch(ii.thumburl, { headers: UA });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    fs.writeFileSync(`img/${k}.jpg`, Buffer.from(await r.arrayBuffer()));
    credits[k] = { title, page: ii.descriptionurl, author: strip(ii.extmetadata.Artist?.value), license: strip(ii.extmetadata.LicenseShortName?.value) };
    console.log('ok', k);
  } catch (e) { console.error('fallo', k, e.message); }
}
fs.writeFileSync('img/credits.json', JSON.stringify(credits, null, 1));

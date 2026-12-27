// Robot de noticias: Google News RSS -> data/noticias.json (sin dependencias)
import fs from 'node:fs';
const QUERIES = ['corrupción Colombia', 'Contraloría hallazgos fiscales', 'Procuraduría sanciona exalcalde', 'Procuraduría destitución inhabilidad funcionario',
  'Fiscalía peculado contratos', 'cohecho Colombia funcionario', 'concusión Colombia', 'lucha contra la corrupción Colombia', 'Transparencia por Colombia',
  'veeduría ciudadana contrato Colombia', 'detrimento patrimonial Colombia', 'contratación pública irregularidades Colombia', 'Secretaría de Transparencia Colombia', 'corrupción Antioquia', 'corrupción Bajo Cauca'];
const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const has = (t, l) => l.some(w => t.includes(w));
const hasPalabra = (t, l) => l.some(w => new RegExp('\\b' + w + '\\b').test(t));
const TEMA = {
  prevencion: ['transparencia por colombia', 'veeduria', 'veedor', 'lucha contra la corrupcion', 'lucha anticorrupcion', 'anticorrupcion', 'secretaria de transparencia', 'integridad publica', 'pedagogia', 'denunciar corrupcion', 'percepcion de la corrupcion'],
  sancion: ['sancion', 'destitu', 'inhabilit', 'inhabilidad', 'condena', 'imputa', 'imputacion', 'pliego de cargos', 'carcel', 'capturad', 'captura', 'fallo', 'suspend', 'acusa'],
  control: ['contraloria', 'hallazgo', 'detrimento', 'responsabilidad fiscal', 'auditoria', 'procuraduria', 'personeria', 'investiga', 'indaga'],
  casos: ['corrupcion', 'corrupto', 'peculado', 'cohecho', 'concusion', 'soborno', 'sobrecosto', 'prevaricato', 'trafico de influencias', 'enriquecimiento ilicito', 'irregularidad']
};
const NUCLEO = ['corrup', 'contraloria', 'procuraduria', 'peculado', 'cohecho', 'concusion', 'soborno', 'sobrecosto', 'prevaricato', 'trafico de influencias', 'enriquecimiento ilicito', 'detrimento', 'responsabilidad fiscal', 'veedur', 'secretaria de transparencia', 'transparencia por colombia', 'celebracion de contratos', 'contrato'];
const COLOMBIA = ['colombia', 'contraloria', 'procuraduria', 'fiscalia', 'antioquia', 'bogota', 'medellin', 'cali', 'barranquilla', 'cartagena', 'caucasia', 'cordoba', 'monteria', 'sucre', 'sincelejo', 'santander', 'bucaramanga', 'cucuta', 'guajira', 'choco', 'tolima', 'huila', 'narino', 'cauca', 'cesar', 'magdalena', 'bolivar', 'atlantico', 'boyaca', 'cundinamarca', 'caldas', 'risaralda', 'quindio', 'meta', 'casanare', 'arauca', 'putumayo', 'caqueta', 'ungrd', 'invias', 'icbf', 'sena', 'secop'];
const FUERA = ['mexico', 'chihuahua', 'morena', 'mdp', 'serbi', 'yaracuy', 'argentina', 'espana', 'psoe', 'peru', 'peruan', 'chile', 'ecuador', 'venezuela', 'cuba', 'nicaragua', 'brasil', 'guatemala', 'honduras', 'el salvador', 'panama', 'bolivia', 'boliviano', 'costa rica', 'paraguay', 'uruguay', 'republica dominicana', 'dominicana', 'puerto rico', 'ucrania', 'israel', 'estados unidos', 'futbol', 'horoscopo', 'loteria', 'farandula', 'feminicid', 'abuso sexual', 'violacion', 'homicid', 'asesin'];
const FUENTES_FUERA = ['facebook', 'youtube', 'tiktok', 'instagram', 'x.com', '.mx', '.ar', '.pe', '.cl', '.ec', '.do', '.es', '.com.ve', 'gob.pe', 'al dia yaracuy', 'yaracuy', 'vivavoz'];
export function clasificar(titulo, fuente) {
  const t = norm(titulo), f = norm(fuente);
  if (has(t, FUERA) || FUENTES_FUERA.some(x => x[0] === '.' ? f.endsWith(x) : f.includes(x))) return null;
  if (!has(t, NUCLEO) || !(hasPalabra(t, COLOMBIA) || f.endsWith('.co') || f.includes('colombia'))) return null;
  for (const c of ['prevencion', 'sancion', 'control', 'casos']) if (has(t, TEMA[c])) return c;
  return null;
}
const dec = s => s.replace(/<!\[CDATA\[(.*?)\]\]>/gs, '$1').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
const tag = (x, t) => { const m = x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? dec(m[1]) : ''; };
const LIMITE = Date.now() - 15 * 864e5, out = [], seen = new Set();
for (const q of QUERIES) {
  try {
    const u = `https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:14d')}&hl=es-419&gl=CO&ceid=CO:es-419`;
    const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 VibrasPositivasHM-robot' }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    for (const it of (await r.text()).split('<item>').slice(1)) {
      const fuente = tag(it, 'source'); let titulo = tag(it, 'title');
      if (fuente && titulo.endsWith(' - ' + fuente)) titulo = titulo.slice(0, -(fuente.length + 3));
      const fecha = new Date(tag(it, 'pubDate')), key = norm(titulo).replace(/[^a-z0-9]/g, '').slice(0, 50);
      if (!titulo || seen.has(key) || isNaN(fecha) || fecha < LIMITE) continue;
      seen.add(key);
      const cat = clasificar(titulo, fuente), link = tag(it, 'link');
      if (cat && /^https:\/\//.test(link)) out.push({ titulo, link, fuente, fecha: fecha.toISOString(), cat });
    }
  } catch (e) { console.error('fallo', q, e.message); }
}
out.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
// Variedad: máximo 4 noticias por la misma persona o caso (nombre propio repetido)
const cuenta = {}, INST = /Contralor|Procuradur|Fiscal|General|Naci|Colombia|Transparencia|Alcald|Gobern/;
const variadas = out.filter(n => {
  const nombres = [...new Set(n.titulo.match(/\p{Lu}[\p{Ll}]+ \p{Lu}[\p{Ll}]+/gu) || [])].filter(x => !INST.test(x));
  if (nombres.some(x => (cuenta[x] || 0) >= 4)) return false;
  nombres.forEach(x => cuenta[x] = (cuenta[x] || 0) + 1); return true;
});
out.length = 0; out.push(...variadas);
console.log('noticias:', out.length); out.slice(0, 60).forEach(n => console.log(n.cat, '|', n.titulo, '|', n.fuente));
if (out.length) { fs.mkdirSync('data', { recursive: true }); fs.writeFileSync('data/noticias.json', JSON.stringify({ actualizado: new Date().toISOString(), items: out.slice(0, 60) }, null, 1)); }

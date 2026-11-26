const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('index.html é o Guia da Raquete (e não outro projeto enviado ao repositório por engano)', () => {
  const h = read('index.html');
  assert.match(h, /<title>Guia da Raquete/); assert.match(h, /id="startBtn"/); assert.match(h, /js\/mwui\.js/);
  assert.ok(!/PEP Cl[ií]nico|supabase/i.test(h), 'nada de app clínico ou de Supabase na página do showroom');
});
test('sw.js é só o service worker de desativação: sem cache nem fetch, e remove o registro', () => {
  const s = read('sw.js');
  assert.ok(!/addEventListener\(\s*['"]fetch['"]/.test(s), 'não pode interceptar requisições');
  assert.ok(!/caches\.(open|put|add)/.test(s), 'não pode guardar nada em cache');
  assert.match(s, /registration\.unregister\(\)/); assert.match(s, /caches\.delete/);
  assert.ok(!/PEP|pep-|supabase/i.test(s.replace(/\/\/.*$/gm, '')), 'sem código do outro projeto');
});
test('o site não registra service worker', () => {
  for (const f of ['index.html', ...fs.readdirSync(path.join(__dirname, '..', 'js')).map((x) => 'js/' + x)]) assert.ok(!/serviceWorker\.register/.test(read(f)), f);
});

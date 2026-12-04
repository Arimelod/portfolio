const {test} = require('node:test');
const assert = require('node:assert/strict');
const {validArticle} = require('../assets/veille.js');
const article = {id:'test', title:'Titre', summary:'Résumé', sisr:'Piste', limits:'Limites', source:'Cisco Networking', source_title:'Original', model:'test', topic:'supervision', key_points:['Un point'], url:'https://blogs.cisco.com/networking/test/', published_at:'2026-11-12T12:00:00Z', generated_at:'2026-11-13T12:00:00Z'};
test('une fiche complète est acceptée', () => assert.equal(validArticle(article), true));
test('un lien actif ou un domaine trompeur est refusé', () => {
  for(const url of ['javascript:alert(1)', 'https://blogs.cisco.com.evil.test/networking/a', 'https://blogs.cisco.com@evil.test/networking/a', 'http://blogs.cisco.com/networking/a']) assert.equal(validArticle({...article, url}), false);
});
test('une fiche incomplète ou surdimensionnée est refusée', () => {
  assert.equal(validArticle({...article, summary:'a'.repeat(1201)}), false);
  assert.equal(validArticle({...article, generated_at:'bad'}), false);
  assert.equal(validArticle({...article, key_points:[{}]}), false);
  assert.equal(validArticle(null), false);
});

const {weeklyCounts} = require('../assets/veille-observatory.js');
test('la courbe ignore les doublons, dates futures et articles hors période', () => {
 const now=Date.parse('2026-12-04T12:00:00Z');
 const bins=weeklyCounts([
  {id:'1',published_at:'2026-12-04T10:00:00Z'},
  {id:'1',published_at:'2026-12-04T10:00:00Z'},
  {id:'2',published_at:'2026-12-04T13:00:00Z'},
  {id:'3',published_at:'2026-11-01T10:00:00Z'},
  {id:'4',published_at:'invalid'},
  {id:'5',published_at:'2026-11-07T00:00:00Z'},
  {id:'6',published_at:'2026-11-14T00:00:00Z'}
 ],now);
 assert.deepEqual(bins.map(b=>b.count),[1,1,0,1]);
 assert.deepEqual(weeklyCounts([],now).map(b=>b.count),[0,0,0,0]);
});
test('les nouveaux éditeurs utilisent uniquement les chemins autorisés', () => {
 for(const url of ['https://www.microsoft.com/en-us/security/blog/test/', 'https://blog.cloudflare.com/test/']) assert.equal(validArticle({...article,url}),true);
 assert.equal(validArticle({...article,url:'https://www.microsoft.com/account/'}),false);
});

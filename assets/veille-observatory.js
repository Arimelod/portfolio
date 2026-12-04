(() => {
  'use strict';
  function weeklyCounts(articles, now = Date.now()) {
    const day = 86400000;
    const end = Math.floor(now / day) * day + day;
    const bins = Array.from({length: 4}, (_, i) => ({start: end - (4-i)*7*day, end: end - (3-i)*7*day, count: 0}));
    const seen = new Set();
    for (const a of articles) {
      if (!a || !a.id || seen.has(a.id)) continue;
      const time = Date.parse(a.published_at);
      if (!Number.isFinite(time) || time > now) continue;
      seen.add(a.id);
      const bin = bins.find(b => time >= b.start && time < b.end);
      if (bin) bin.count++;
    }
    return bins;
  }
  if (typeof module !== 'undefined') module.exports = {weeklyCounts};
  if (typeof document === 'undefined') return;
  const plot = document.getElementById('watch-chart-plot');
  if (!plot) return;
  const fmt = value => new Intl.DateTimeFormat('fr-FR', {day:'2-digit', month:'2-digit', timeZone:'UTC'}).format(new Date(value));
  const label = b => fmt(b.start) + ' – ' + fmt(b.end - 1);
  const html = (tag, text) => {const n = document.createElement(tag); n.textContent = text; return n;};
  const svg = (tag, attrs = {}, text) => {const n = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v))); if(text!==undefined)n.textContent=text; return n;};
  document.addEventListener('veille-loaded', event => {
    const data = event.detail;
    const bins = weeklyCounts(data.articles);
    const max = Math.max(1, ...bins.map(b=>b.count));
    const graph = svg('svg', {viewBox:'0 0 640 240', role:'img', 'aria-labelledby':'watch-curve-title watch-curve-desc'});
    graph.append(svg('title', {id:'watch-curve-title'}, 'Publications retenues par période de sept jours'), svg('desc',{id:'watch-curve-desc'}, bins.map(b=>label(b)+': '+b.count).join('; ')));
    for(const value of [...new Set([0, Math.ceil(max/2), max])]) {
      const y=180-value/max*130;
      graph.append(svg('line',{x1:55,y1:y,x2:590,y2:y,stroke:'#35515b'}),svg('text',{x:34,y:y+5,'text-anchor':'end'},value));
    }
    const points = bins.map((b,i)=>({x:100+i*145,y:180-b.count/max*130,b}));
    graph.append(svg('polyline',{points:points.map(p=>p.x+','+p.y).join(' '),fill:'none',stroke:'#b0e7e2','stroke-width':3}));
    points.forEach(p=>{
      const description=label(p.b)+': '+p.b.count+' publication(s)';
      const circle=svg('circle',{cx:p.x,cy:p.y,r:7,tabindex:0,'aria-label':description});
      circle.append(svg('title',{},description));
      graph.append(circle,svg('text',{x:p.x,y:p.y-16,'text-anchor':'middle'},p.b.count),svg('text',{x:p.x,y:212,'text-anchor':'middle'},label(p.b)));
    });
    plot.replaceChildren(graph);
    const table=html('table','');table.append(html('caption','Périodes en UTC · nombre de fiches retenues'));
    const head=html('tr','');head.append(html('th','Période'),html('th','Publications'));table.append(head);
    bins.forEach(b=>{const row=html('tr','');row.append(html('td',label(b)),html('td',b.count));table.append(row);});
    document.getElementById('watch-chart-table').replaceChildren(table);
    document.getElementById('watch-feed-health').textContent=Array.isArray(data.feeds) ? data.feeds.map(f=>f.source+' : '+(f.status==='ok'?'flux consulté':'indisponible')).join(' · ') : 'L’état des trois flux sera renseigné après la prochaine recherche.';
  });
})();

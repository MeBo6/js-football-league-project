// Rendering helpers. All dynamic text is escaped before placing it in HTML.
export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e = escapeHTML;
const normalizeSearch = value => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export const matchesTeam = (team, term) => [team.name, team.short, team.city, team.alias].some(value => normalizeSearch(value).includes(normalizeSearch(term)));
const months = ['იან','თებ','მარ','აპრ','მაი','ივნ','ივლ','აგვ','სექ','ოქტ','ნოე','დეკ'];
const formatDate = date => { const [,month,day] = date.split('-'); return Number(day)+' '+months[Number(month)-1]; };
const safeColor = value => /^#[0-9a-f]{6}$/i.test(value) ? value : '#267d82';
export function badge(team, size = '') {
  return `<img class="club-badge ${size}" src="assets/clubs/${e(encodeURIComponent(team.id))}.png" alt="" width="41" height="45">`;
}
const teamLabel = team => `<span class="team-label">${badge(team,'tiny')}<span>${e(team.name)}</span></span>`;
const heading = (title, subtitle) => `<div class="page-heading"><div><h1>${title}</h1><p>${subtitle}</p></div></div>`;
const empty = (message='მონაცემები ვერ მოიძებნა.') => `<div class="empty-state"><span>⌕</span><p>${message}</p></div>`;
const link = (page,label) => `<a class="text-link" href="#${page}">${label}</a>`;
const formLabels = {W:'მოგება',D:'ფრე',L:'წაგება'};
const formLetters = {W:'მ',D:'ფ',L:'წ'};
const form = row => `<div class="form-dots">${row.form.map(item=>`<span class="form-dot ${item.toLowerCase()}" title="${formLabels[item]}">${formLetters[item]}</span>`).join('') || '<span class="muted">—</span>'}</div>`;
const sign = number => number > 0 ? '+' + number : String(number);
export function standingsTable(rows, compact = false) {
  return `<div class="table-scroll"><table class="standings-table ${compact ? 'compact' : ''}">
    <thead><tr><th scope="col">#</th><th scope="col">გუნდი</th><th scope="col" title="თამაში">თ</th>${compact ? '' : '<th scope="col" title="მოგება">მ</th><th scope="col" title="ფრე">ფ</th><th scope="col" title="წაგება">წ</th><th scope="col" title="გატანილი გოლი">გატ.</th><th scope="col" title="გაშვებული გოლი">გაშ.</th>'}<th scope="col" title="გოლების სხვაობა">სხვ.</th><th scope="col">ქულა</th>${compact ? '' : '<th scope="col">ფორმა</th>'}</tr></thead>
    <tbody>${rows.map(row=>`<tr><td><span class="rank ${row.rank===1?'leader-rank':''}">${row.rank}</span></td><td><button class="team-cell team-detail" data-team="${e(row.team.id)}" type="button">${teamLabel(row.team)}</button></td><td>${row.played}</td>${compact?'':`<td>${row.won}</td><td>${row.drawn}</td><td>${row.lost}</td><td>${row.gf}</td><td>${row.ga}</td>`}<td class="${row.gd>0?'positive':row.gd<0?'negative':''}">${sign(row.gd)}</td><td class="points-cell">${row.points}</td>${compact?'':`<td>${form(row)}</td>`}</tr>`).join('')}</tbody>
  </table></div>`;
}
const metric = (label,value,foot,icon) => `<div class="metric-card"><div class="metric-top"><span>${label}</span><span class="metric-icon" aria-hidden="true">${icon}</span></div><strong>${value}</strong><span class="metric-foot">${foot}</span></div>`;
function matchRow(league,match,active = true) {
  const home = league.team(match.homeId), away = league.team(match.awayId);
  return `<article class="match-row"><div class="match-meta"><span>${match.played?'დასრულებული':'დაგეგმილი'}</span><small>${formatDate(match.date)} · ტური ${match.round}</small></div><div class="match-teams">
    <div class="match-home">${teamLabel(home)}</div><div class="match-score ${match.played?'played-score':''}">${match.played?`${match.homeScore}<span>:</span>${match.awayScore}`:'—'}</div><div class="match-away">${teamLabel(away)}</div></div>${active?`<button class="btn small ${match.played?'secondary':'outline-primary'} edit-result" data-match="${match.id}" type="button">${match.played?'რედაქტირება':'+ შედეგი'}</button>`:''}</article>`;
}
export function overview(league) {
  const rows=league.standings(), stats=league.stats(), leader=rows[0];
  const remaining=league.upcoming.length, progress=Math.round(stats.played/stats.total*100);
  const nextRound = league.upcoming[0]?.round;
  const recent = league.played.slice(-3).reverse();
  return `<section class="overview-header"><div><p class="eyebrow"><span></span> სეზონი 2024/25</p><h1>ჩემპიონატის მიმოხილვა</h1><p>8 რეალური კლუბი · გამოგონილი კალენდარი და შედეგები</p></div><span class="season-chip"><span class="status-dot"></span>${remaining?'სეზონი მიმდინარეობს':'სეზონი დასრულდა'}</span></section>
  <section class="hero"><div class="hero-pitch"><div class="pitch-lines"></div><div class="pitch-center"></div><div class="pitch-box"></div></div><div class="hero-main"><span class="hero-kicker"><span class="hero-trophy" aria-hidden="true">★</span> მიმდინარე ლიდერი</span><div class="hero-team">${badge(leader.team,'hero-badge')}<div><h2>${e(leader.team.name)}</h2><p>${e(leader.team.city)} · ${leader.won} მოგება · ${leader.drawn} ფრე</p></div></div><a class="hero-link" href="#standings">სრული სატურნირო ცხრილი</a></div><div class="hero-points"><strong>${leader.points}</strong><span>ქულა</span></div><div class="hero-season"><span>სეზონის პროგრესი</span><strong>${stats.played} <span>/ ${stats.total}</span></strong><div class="progress-track"><div style="width:${progress}%"></div></div><small>${progress}% დასრულებულია</small></div></section>
  <section class="metric-grid" aria-label="ჩემპიონატის ძირითადი სტატისტიკა">
    ${metric('გუნდები',league.teams.length,'მონაწილე კლუბი','⬡')}
    ${metric('ფეხბურთელები',league.players.length,'შერჩეული მოთამაშეები','♙')}
    ${metric('გატანილი გოლები',stats.goals,stats.avg+' საშუალოდ მატჩში','◎')}
    ${metric('დარჩენილი მატჩები',remaining,remaining?'ტური '+nextRound+' შემდეგი':'ყველა მატჩი დასრულდა','◷')}
  </section>
  <section class="dashboard-grid">
    <div class="panel"><div class="panel-title"><div><h2>სატურნირო ცხრილი</h2><p>მიმდინარე სეზონის პოზიციები</p></div>${link('standings','ყველა')}</div>${standingsTable(rows.slice(0,6),true)}</div>
    <div class="panel upcoming-panel"><div class="panel-title"><div><h2>${remaining?'შემდეგი მატჩები':'ბოლო მატჩები'}</h2><p>${remaining?'ტური '+nextRound:'დასრულებული შედეგები'}</p></div>${link('matches','ყველა')}</div><div class="upcoming-list">${(remaining?league.upcoming.slice(0,3):recent).map(match=>{
      const home=league.team(match.homeId),away=league.team(match.awayId);
      return `<div class="upcoming-item"><div class="upcoming-date"><span>${formatDate(match.date)}</span><span>ტური ${match.round}</span></div><div class="upcoming-teams">${teamLabel(home)}<span class="vs">${match.played?match.homeScore+':'+match.awayScore:'VS'}</span>${teamLabel(away)}</div><button class="text-link edit-result" type="button" data-match="${match.id}">${match.played?'რედაქტირება':'+ შეიყვანე ანგარიში'}</button></div>`;
    }).join('')||empty()}</div></div>
  </section>
  <section class="panel recent-panel"><div class="panel-title"><div><h2>ბოლო შედეგები</h2><p>მატჩების ისტორია</p></div>${link('matches','ისტორია')}</div>${recent.map(match=>matchRow(league,match)).join('')||empty('ჯერ არცერთი მატჩი არ დასრულებულა.')}</section>`;
}
export function standings(league,filters) {
  const rows=league.standings().filter(row=>matchesTeam(row.team, filters.search));
  return `${heading('სატურნირო ცხრილი','პოზიციები ავტომატურად ახლდება ყოველი შედეგის ცვლილების შემდეგ.')}<section class="panel"><div class="toolbar"><span class="subheading">სიმულაცია 2024/25</span>${searchInput(filters.search,'გუნდის ძიება…')}</div><div id="filtered-content">${rows.length?standingsTable(rows):empty()}</div><div class="table-legend"><span><b>თ</b> თამაში</span><span><b>მ</b> მოგება</span><span><b>ფ</b> ფრე</span><span><b>წ</b> წაგება</span><span><b>სხვ.</b> გოლების სხვაობა</span><span><b>ფორმა</b> ბოლო 5 მატჩი</span></div></section><div class="info-banner"><strong>ქულების სისტემა</strong><span>მოგება 3 ქულა · ფრე 1 ქულა · წაგება 0 ქულა. თანაბარი ქულებისას: გოლების სხვაობა, შემდეგ გატანილი გოლები და გუნდის სახელი.</span></div>`;
}
function searchInput(value,placeholder) {
  return `<label class="search-box"><span aria-hidden="true">⌕</span><input id="search-input" type="search" value="${e(value)}" placeholder="${placeholder}" aria-label="${placeholder}"></label>`;
}
const options = (items,value) => items.map(([id,name])=>`<option value="${e(id)}" ${String(value)===String(id)?'selected':''}>${e(name)}</option>`).join('');
const select = (id,label,items,value) => `<label class="filter-select"><span>${label}</span><select id="${id}">${options(items,value)}</select></label>`;
export function matches(league,filters) {
  return `${heading('მატჩები და ისტორია','დაამატე ანგარიში, გადახედე დასრულებულ მატჩებს ან შეცვალე ძველი შედეგი.')}
  <section class="panel"><div class="toolbar wrap"><div class="segmented" role="group" aria-label="მატჩის სტატუსი">${[['all','ყველა'],['upcoming','დაგეგმილი'],['played','დასრულებული']].map(([id,label])=>`<button class="match-filter ${filters.status===id?'active':''}" data-status="${id}" type="button" aria-pressed="${filters.status===id}">${label}</button>`).join('')}</div><div class="filter-group">${select('round-filter','ტური',[['all','ყველა ტური'],...Array.from(new Set(league.matches.map(m=>m.round))).map(r=>[r,'ტური '+r])],filters.round)}${searchInput(filters.search,'გუნდის ძიება…')}</div></div><div id="filtered-content">${matchList(league,filters)}</div></section>`;
}
export function matchList(league,filters) {
  const term=filters.search.toLowerCase();
  const result=league.matches.filter(match=>(filters.status==='all'||(filters.status==='played'?match.played:!match.played)) &&
    (filters.round==='all'||match.round===Number(filters.round)) &&
    [league.team(match.homeId),league.team(match.awayId)].some(team=>matchesTeam(team,term)));
  const rounds=Array.from(new Set(result.map(match=>match.round)));
  return result.length?rounds.map(round=>`<div class="round-header">ტური ${round}<span>${result.filter(m=>m.round===round).length} მატჩი</span></div>${result.filter(m=>m.round===round).map(match=>matchRow(league,match)).join('')}`).join(''):empty('ამ ფილტრებით მატჩები არ მოიძებნა.');
}
export function teams(league,filters) {
  return `${heading('გუნდები','გაეცანი 8 რეალურ კლუბს, შერჩეულ მოთამაშეებს და სიმულირებულ შედეგებს.')}<div class="catalog-toolbar"><span class="subheading">${league.teams.length} კლუბი</span>${searchInput(filters.search,'გუნდის ძიება…')}</div><div id="filtered-content">${teamCards(league,filters)}</div>`;
}
export function teamCards(league,filters) {
  const term=filters.search.toLowerCase();
  const rows=league.standings().filter(({team})=>matchesTeam(team,term));
  return rows.length?`<div class="team-grid">${rows.map(({team,rank,points,played,gf,ga})=>`<article class="team-card"><div class="team-card-top" style="--club-color:${safeColor(team.color)};--club-tint:${safeColor(team.tint)}"><span class="team-position">#${rank}</span>${badge(team,'large')}</div><div class="team-card-content"><h2>${e(team.name)}</h2><p>${e(team.city)} · ${e(team.stadium)}</p><div class="team-mini-stats"><div><strong>${points}</strong><span>ქულა</span></div><div><strong>${played}</strong><span>მატჩი</span></div><div><strong>${gf}:${ga}</strong><span>გოლები</span></div></div><button type="button" class="btn secondary team-detail" data-team="${e(team.id)}">გუნდის ნახვა</button></div></article>`).join('')}</div>`:empty('გუნდი ვერ მოიძებნა.');
}
export function players(league,filters) {
  const teamOptions=[['all','ყველა გუნდი'],...league.teams.map(team=>[team.id,team.name])];
  const positionOptions=[['all','ყველა პოზიცია'],...Array.from(new Set(league.players.map(player=>player.position))).map(p=>[p,p])];
  return `${heading('ფეხბურთელები','2024/25 სეზონის შერჩეული რეალური ფეხბურთელები; ასაკი 2024 წლის 5 დეკემბრისთვის.')}<section class="panel"><div class="toolbar wrap"><span class="subheading">ფეხბურთელების კატალოგი</span><div class="filter-group">${select('player-team','გუნდი',teamOptions,filters.team)}${select('position-filter','პოზიცია',positionOptions,filters.position)}${searchInput(filters.search,'ფეხბურთელის ძიება…')}</div></div><div id="filtered-content">${playerList(league,filters)}</div></section>`;
}
export function playerList(league,filters) {
  const rows=league.players.filter(player=>(filters.team==='all'||player.teamId===filters.team)&&(filters.position==='all'||player.position===filters.position)&&normalizeSearch(player.name).includes(normalizeSearch(filters.search)));
  return rows.length?`<div class="table-scroll"><table class="player-table"><thead><tr><th scope="col">№</th><th scope="col">ფეხბურთელი</th><th scope="col">გუნდი</th><th scope="col">პოზიცია</th><th scope="col">ასაკი</th></tr></thead><tbody>${rows.map(player=>`<tr><td><span class="shirt-number">${player.number}</span></td><td class="player-name"><strong>${e(player.displayName)}</strong></td><td>${teamLabel(league.team(player.teamId))}</td><td>${e(player.position)}</td><td>${player.age}</td></tr>`).join('')}</tbody></table></div><p class="count-label">ნაჩვენებია ${rows.length} ფეხბურთელი</p>`:empty('ფეხბურთელი ვერ მოიძებნა.');
}
export function teamDetail(league,id) {
  const row=league.standings().find(record=>record.team.id===id), team=row.team;
  return `<div class="team-dialog-hero" style="--club-tint:${safeColor(team.tint)}">${badge(team,'large')}<div><h2>${e(team.name)}</h2><p>${e(team.stadium)} · დაარსდა ${team.founded}</p></div></div><div class="team-mini-stats"><div><strong>${row.rank}</strong><span>პოზიცია</span></div><div><strong>${row.points}</strong><span>ქულა</span></div><div><strong>${row.gf}:${row.ga}</strong><span>გოლები</span></div></div><h3>შერჩეული ფეხბურთელები · 2024/25</h3><div class="roster">${league.playersFor(id).map(p=>`<div><span class="shirt-number">${p.number}</span><strong>${e(p.name)}</strong><span>${e(p.position)}</span></div>`).join('')}</div><div class="dialog-actions"><button class="btn primary close-team" type="button">დახურვა</button></div>`;
}
function comparison(league,filters) {
  const rows=league.standings(), a=rows.find(row=>row.team.id===filters.first), b=rows.find(row=>row.team.id===filters.second);
  if (!a||!b||a===b) return empty('შედარებისთვის აირჩიე ორი სხვადასხვა გუნდი.');
  const metrics=[['ქულა','points'],['მატჩი','played'],['მოგება','won'],['ფრე','drawn'],['წაგება','lost'],['გატანილი გოლები','gf'],['გაშვებული გოლები','ga'],['გოლების სხვაობა','gd']];
  return `<div class="compare-heading"><div>${badge(a.team,'large')}<h2>${e(a.team.name)}</h2><p>#${a.rank} · ${a.points} ქულა</p></div><span>VS</span><div>${badge(b.team,'large')}<h2>${e(b.team.name)}</h2><p>#${b.rank} · ${b.points} ქულა</p></div></div><div class="compare-metrics">${metrics.map(([label,key])=>{
    const max=Math.max(Math.abs(a[key]),Math.abs(b[key]),1);
    return `<div class="compare-metric"><strong>${a[key]}</strong><div><span>${label}</span><div class="compare-bars"><div><i style="width:${Math.abs(a[key])/max*100}%;background:${safeColor(a.team.color)}"></i></div><div><i style="width:${Math.abs(b[key])/max*100}%;background:${safeColor(b.team.color)}"></i></div></div></div><strong>${b[key]}</strong></div>`;
  }).join('')}</div><p class="count-label">გოლების სხვაობის ზოლები ასახავს აბსოლუტურ სიდიდეს; ნიშნები ნაჩვენებია რიცხვებზე.</p>`;
}
export function compare(league,filters) {
  const list=league.teams.map(team=>[team.id,team.name]);
  return `${heading('გუნდების შედარება','აირჩიე ორი გუნდი და ერთმანეთს შეადარე მათი შედეგები.')}<section class="panel compare-panel"><div class="compare-controls">${select('compare-first','პირველი გუნდი',list,filters.first)}<span>⇄</span>${select('compare-second','მეორე გუნდი',list,filters.second)}</div><div id="filtered-content">${comparison(league,filters)}</div></section>`;
}
export { comparison };
export function stats(league) {
  const s=league.stats(),rows=league.standings();
  const maxGoal=Math.max(...rows.map(r=>Math.max(r.gf,r.ga)),1);
  const percent=n=>s.played?Math.round(n/s.played*100):0;
  const outcome=[['მასპინძლის მოგება',s.homeWins,'home'],['ფრე',s.draws,'draw'],['სტუმრის მოგება',s.awayWins,'away']];
  return `${heading('ჩემპიონატის სტატისტიკა','ყველა მაჩვენებელი ავტომატურად გამოითვლება დასრულებული მატჩებიდან.')}<div class="metric-grid">${metric('დასრულებული მატჩები',s.played,'სულ '+s.total+' მატჩი','◷')}${metric('გატანილი გოლები',s.goals,'სეზონის ჯამი','◎')}${metric('საშუალო გოლები',s.avg,'ერთ მატჩში','▥')}${metric('მშრალი მატჩები',s.cleanSheets,'გუნდის უგოლო დაცვის შემთხვევა','⬡')}</div><div class="stats-grid"><section class="panel"><div class="panel-title"><div><h2>გატანილი და გაშვებული გოლები</h2><p>გუნდების მიხედვით</p></div></div><div class="bar-legend"><span><i></i> გატანილი</span><span><i></i> გაშვებული</span></div><div class="goals-chart">${[...rows].sort((a,b)=>b.gf-a.gf).map(row=>`<div class="goal-row"><div class="goal-name">${teamLabel(row.team)}</div><div class="goal-bars"><div><span style="width:${row.gf/maxGoal*100}%"></span><b>${row.gf}</b></div><div><span style="width:${row.ga/maxGoal*100}%"></span><b>${row.ga}</b></div></div></div>`).join('')}</div></section><section class="panel"><div class="panel-title"><div><h2>მატჩების შედეგები</h2><p>მოგება და ფრე</p></div></div><div class="outcome"><div class="outcome-number"><strong>${s.played}</strong><span>მატჩი</span></div><div class="outcome-bar">${outcome.map(([,n,cls])=>`<span class="${cls}" style="flex:${n}"></span>`).join('')}</div>${outcome.map(([label,n,cls])=>`<div class="outcome-line"><span><i class="${cls}"></i>${label}</span><strong>${n} <small>(${percent(n)}%)</small></strong></div>`).join('')}</div></section></div>`;
}

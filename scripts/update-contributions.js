const fs = require('node:fs');
const path = require('node:path');

const target = path.join(__dirname, '..', 'assets/dev-dashboard/contributions.svg');
const dayMs = 86400000;
const safeDate = day => new Date(day + 'T00:00:00Z');
const nice = n => n.toLocaleString('en-US');

function parseCalendar(html) {
  const tags = [...html.matchAll(/<td\b[^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*\bid="([^"]+)"[^>]*\bdata-level="([0-4])"[^>]*>/g)];
  const counts = new Map([...html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions? on [^<]+<\/tool-tip>/gi)].map(m => [m[1], /^no$/i.test(m[2]) ? 0 : Number(m[2].replace(/,/g, ''))]));
  const records = tags.map(([, date, id, level]) => ({ date, level: Number(level), count: counts.get(id) })).sort((a, b) => a.date.localeCompare(b.date));
  const sortedDates = new Set(records.map(d => d.date));
  if (records.length < 350 || sortedDates.size !== records.length || records.some((d,i) =>
    !Number.isSafeInteger(d.count) || d.count < 0 || (i && safeDate(d.date) - safeDate(records[i-1].date) !== dayMs))) {
    throw new Error('GitHub calendar was missing dates or counts; retaining last valid snapshot.');
  }
  return records.slice(-365);
}
function draw(records, now) {
  const points = ['', '', '', '', ''];
  const first = safeDate(records[0].date);
  const x0 = 39, y0 = 173, step = 14.7;
  let count=0, longest=0, streak=0;
  records.forEach((day,i) => {
    const j=i+first.getUTCDay();
    const x=x0+step*Math.floor(j/7), y=y0+step*(j%7);
    points[day.level]+='M'+x.toFixed(1)+' '+y.toFixed(1)+'h11v11h-11z';
    count+=day.count;
    streak=day.count ? streak+1 : 0;
    longest=Math.max(longest,streak);
  });
  const latest = records.at(-1).date;
  const today = now.toISOString().slice(0,10);
  if (!streak && latest === today) {
    for (let i=records.length-2; i>=0 && records[i].count; i--) streak++;
  }
  const nums = [
    [35,nice(count),'Contributions / 365 days'],
    [307,nice(streak),'Current streak / days'],
    [579,nice(longest),'Longest streak / days']
  ].map(([x,n,label],i) => '<rect x="'+x+'" y="59" width="245" height="73" rx="12" fill="#161e31" stroke="#3b4661"/><text x="'+(x+14)+'" y="92" fill="'+(i===1?'#ffcb70':'#eff4ff')+'" font-size="30" font-weight="700">'+n+'</text><text x="'+(x+15)+'" y="115" fill="#b5c1db" font-size="16">'+label+'</text>').join('');
  const month = new Intl.DateTimeFormat('en', {month:'short', timeZone:'UTC'});
  const ticks = records.map((d,i) => d.date.endsWith('-01') ? '<text x="'+(x0+step*Math.floor((i+first.getUTCDay())/7)).toFixed(1)+'" y="161" fill="#c1cae2" font-size="12">'+month.format(safeDate(d.date))+'</text>' : '').join('');
  const colors = ['#26334d','#584035','#947044','#dc9c4d','#ffda81'];
  return '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="860" height="330" viewBox="0 0 860 330" role="img" aria-labelledby="title desc">\n<title id="title">GitHub contribution dashboard</title><desc id="desc">'+nice(count)+' contributions over 365 days. Current streak '+streak+' days; longest streak '+longest+' days. Snapshot through '+latest+'.</desc><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#080b16"/><stop offset="1" stop-color="#1a2240"/></linearGradient><linearGradient id="beam"><stop stop-color="#ffce7c" stop-opacity="0"/><stop offset=".5" stop-color="#ffce7c" stop-opacity=".32"/><stop offset="1" stop-color="#ffce7c" stop-opacity="0"/></linearGradient><clipPath id="chart"><rect x="35" y="173" width="790" height="103" rx="3"/></clipPath></defs><style>@keyframes drift{0%{transform:translateX(-160px)}100%{transform:translateX(900px)}}.beam{animation:drift 8s linear infinite}@media(prefers-reduced-motion:reduce){.beam{display:none}}</style><g font-family="Arial,sans-serif"><rect x="2" y="2" width="856" height="326" rx="24" fill="url(#bg)" stroke="#3b4661"/><text x="34" y="39" fill="#ffcb70" font-size="20" font-family="monospace" font-weight="700">05  /  GITHUB CONTRIBUTIONS</text>'+nums+ticks+points.map((p,i)=>'<path d="'+p+'" fill="'+colors[i]+'"/>').join('')+'<g clip-path="url(#chart)"><rect class="beam" width="125" y="169" height="110" fill="url(#beam)"/></g><text x="35" y="306" fill="#c1cae2" font-size="15">Public GitHub calendar · '+records[0].date+' to '+latest+' · refreshed daily</text></g></svg>\n';
}

async function updateContributions(username) {
  const response = await fetch('https://github.com/users/'+encodeURIComponent(username)+'/contributions', { headers: {'User-Agent':'github-profile-dashboard/1.0'}, signal:AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error('GitHub contributions responded with '+response.status);
  fs.writeFileSync(target, draw(parseCalendar(await response.text()), new Date()));
}
if (require.main === module) {
  const source = process.argv[2];
  if (!source) throw new Error('Provide the calendar HTML path for an offline build.');
  const records=parseCalendar(fs.readFileSync(source,'utf8'));
  fs.writeFileSync(target,draw(records,new Date()));
  console.log(records.length +' consecutive days; '+records.reduce((sum, i)=>sum+i.count,0)+' contributions');
}
module.exports={updateContributions,parseCalendar,draw};

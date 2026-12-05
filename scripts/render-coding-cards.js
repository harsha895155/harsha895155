'use strict';
const fs = require('node:fs');
const path = require('node:path');

const themes = {
  LEETCODE: {name:'LeetCode', tone:'#ffbb83', light:'#ffe5c7', dark:'#341b10', glyph:'LC', station:'01', file:'leetcode'},
  HACKERRANK: {name:'HackerRank', tone:'#a2efc9', light:'#d7fae9', dark:'#112e28', glyph:'HR', station:'02', file:'hackerrank'},
  CODEFORCES: {name:'Codeforces', tone:'#bacbff', light:'#e3e9ff', dark:'#20284b', glyph:'CF', station:'03', file:'codeforces'}
};
const xml = s => String(s).replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const text = (x,y,s,size,color,weight=600,mode='ui') => '<text x="'+x+'" y="'+y+'" fill="'+color+'" font-family="'+(mode==='mono'?'monospace':'Arial,sans-serif')+'" font-size="'+size+'" font-weight="'+weight+'">'+xml(s)+'</text>';
const plural = (n,label) => n+' '+label+(String(n)==='1'?'':'s');

function readHighlights(readme,key) {
  const start='<!-- CODING-'+key+':START -->';
  const end='<!-- CODING-'+key+':END -->';
  const i=readme.indexOf(start), j=readme.indexOf(end,i+start.length);
  const record=i>=0 && j>i ? readme.slice(i+start.length,j) : '';
  let m;
  if (key==='LEETCODE' && (m=record.match(/\*\*([\d,]+) problems solved\*\* · ([\d,]+) easy · ([\d,]+) medium · ([\d,]+) hard/))) {
    const [,all,easy,medium,hard]=m;
    return {headline:plural(all,'problem')+' solved', badges:[easy+' easy',medium+' medium',hard+' hard']};
  }
  if (key==='HACKERRANK') {
    const rows=[...record.matchAll(/^\- \*\*([^*\n]{1,30}): (\d+) stars?\*\*/gm)];
    if (rows.length) return {headline:plural(rows.length,'earned badge'), badges:rows.slice(0,3).map(a=>a[1]+' '+plural(a[2],'star'))};
    if (record.includes('no earned public badges')) return {headline:'No public badges yet',badges:[]};
  }
  if (key==='CODEFORCES') {
    if (record.includes('could not find the saved handle')) return {headline:'Handle not found',badges:[]};
    m=record.match(/\*\*Current rating:\*\* ([\d,]+)/);
    const peak=record.match(/\*\*Peak rating:\*\* ([\d,]+)/);
    if(m || peak) return {headline:m?'Rating '+m[1]:'Peak rating '+peak[1],badges:m && peak?['Peak '+peak[1]]:[]};
    if(record.includes('No public contest rating is listed'))return {headline:'No public contest rating',badges:[]};
  }
  return {headline:'No verified stats yet',badges:[]};
}

function drawCard(theme, info) {
  const {name,tone,light,dark,glyph,station}=theme;
  let pos=34;
  const badgeText=info.badges.map(b=>{
    const v=b.length>24?b.slice(0,22)+'…':b;
    const w=24+v.length*8;
    const x=pos;pos+=w+8;
    return pos<610 ? '<rect x="'+x+'" y="121" width="'+w+'" height="31" rx="8" fill="'+dark+'"/>'+text(x+12,142,v,15,light,700) : '';
  }).join('');
  const pill = info.badges.length ? badgeText : text(34,142,'PUBLIC PLATFORM DATA',15,dark,700,'mono');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="178" viewBox="0 0 640 178" role="img" aria-labelledby="title desc"><title id="title">'+xml(name)+'</title><desc id="desc">'+xml([info.headline,...info.badges].join('. '))+'</desc>'+
    '<defs><linearGradient id="bg"><stop stop-color="'+light+'"/><stop offset="1" stop-color="'+tone+'"/></linearGradient><linearGradient id="sweep"><stop stop-color="white" stop-opacity="0"/><stop offset=".6" stop-color="white" stop-opacity=".33"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient><pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0v22" fill="none" stroke="'+dark+'" stroke-opacity=".13"/></pattern><clipPath id="box"><rect x="8" y="8" width="624" height="162" rx="19"/></clipPath></defs>'+
    '<style>.sweep{animation:move 7s ease-in-out infinite}.ring{transform-origin:558px 76px;animation:spin 13s linear infinite}.dot{animation:pulse 3s ease-in-out infinite}@keyframes move{0%,8%{transform:translateX(-155px)}56%,100%{transform:translateX(680px)}}@keyframes spin{to{transform:rotate(360deg)}}@keyframes pulse{50%{opacity:.45}}@media(prefers-reduced-motion:reduce){.sweep,.ring,.dot{animation:none}.sweep{display:none}}</style>'+
    '<rect x="1" y="1" width="638" height="176" rx="24" fill="#101629" stroke="#495470"/><g clip-path="url(#box)"><rect x="8" y="8" width="624" height="162" rx="19" fill="url(#bg)"/><rect x="8" y="8" width="624" height="162" fill="url(#grid)"/><path class="sweep" d="M0 0h92l90 178H90Z" fill="url(#sweep)"/></g>'+
    '<rect x="34" y="27" width="35" height="26" rx="7" fill="'+dark+'"/>'+text(42,45,station,15,light,700,'mono')+text(80,47,name,24,dark,800)+text(34,103,info.headline,39,'#111829',800)+pill+
    '<circle cx="558" cy="76" r="44" fill="'+dark+'"/><circle class="ring" cx="558" cy="76" r="34" fill="none" stroke="'+tone+'" stroke-width="2" stroke-dasharray="27 9 6 8"/><circle class="dot" cx="590" cy="53" r="4" fill="'+light+'"/>'+text(540,83,glyph,22,light,800,'mono')+'</svg>\n';
}

function writeCodingCards(readme, dir=path.join(__dirname,'..','assets','dev-dashboard')) {
  for(const [key,theme] of Object.entries(themes)){
    const out=path.join(dir,'coding-'+theme.file+'.svg');
    const fresh=drawCard(theme,readHighlights(readme,key));
    if(!fs.existsSync(out)||fs.readFileSync(out,'utf8')!==fresh)fs.writeFileSync(out,fresh,'utf8');
  }
}
if(require.main===module)writeCodingCards(fs.readFileSync(process.argv[2]||'README.md','utf8'));
module.exports={writeCodingCards,readHighlights,drawCard,themes};

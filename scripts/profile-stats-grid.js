'use strict';

function statsCell(slug,title,body,span=false) {
  const attrs=span?'colspan="2"':'width="50%"';
  return '<td '+attrs+' valign="top">\n<h3>'+title+'</h3>\n<p><picture><img src="./assets/dev-dashboard/section-stats-'+slug+'.svg" alt="" width="100%"></picture></p>\n\n'+body.trim()+'\n\n</td>';
}

function renderProfileStatsGrid(markdown) {
  const headings=['### Public project milestones','### Primary languages by repository','### Recent repository pushes (UTC)'];
  const [a,b,c]=headings.map(h=>markdown.indexOf(h));
  if(a<0||b<=a||c<=b) throw new Error('Expected milestones, languages, and pushes in the GitHub snapshot.');
  const take=(i,h,end)=>markdown.slice(i+h.length,end).trim();
  const milestones=take(a,headings[0],b), languages=take(b,headings[1],c), pushes=take(c,headings[2]);
  return ['<table>','<tr>',statsCell('milestones',headings[0].slice(4),milestones),statsCell('languages',headings[1].slice(4),languages),'</tr>','<tr>',statsCell('pushes',headings[2].slice(4),pushes,true),'</tr>','</table>'].join('\n');
}

module.exports={renderProfileStatsGrid};

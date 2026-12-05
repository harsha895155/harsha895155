'use strict';
const fs = require('node:fs');

const profiles = {
  LEETCODE: 'harsha10003',
  HACKERRANK: 'harsha936_',
  CODEFORCES: 'harsha895155'
};
const allowedBadge = /^[A-Za-z0-9][A-Za-z0-9 .+#/-]{0,59}$/;
const safeHandle = /^[A-Za-z0-9_-]{1,32}$/;
const natural = n => Number.isSafeInteger(n) && n >= 0;
const num = n => n.toLocaleString('en-US');
const foot = (day, source) => '_Last verified: ' + day + ' UTC · ' + source + '._';
const leetQuery = 'query Profile($u:String!){matchedUser(username:$u){username submitStatsGlobal{acSubmissionNum{difficulty count}}} userContestRanking(username:$u){attendedContestsCount rating}}';

function leetcode(json, day) {
  const user = json?.data?.matchedUser;
  const values = user?.submitStatsGlobal?.acSubmissionNum;
  if (user?.username?.toLowerCase() !== profiles.LEETCODE.toLowerCase() || !Array.isArray(values)) throw Error('No matching public profile returned');
  const c = Object.fromEntries(values.map(v => [v.difficulty, v.count]));
  const keys = ['All', 'Easy', 'Medium', 'Hard'];
  if (keys.some(k => !natural(c[k])) || c.All !== c.Easy + c.Medium + c.Hard) throw Error('Missing or inconsistent solved counts');
  const ranking = json.data.userContestRanking;
  const notes = ['**' + num(c.All) + ' problems solved** · ' + num(c.Easy) + ' easy · ' + num(c.Medium) + ' medium · ' + num(c.Hard) + ' hard'];
  if (natural(ranking?.attendedContestsCount) && ranking.attendedContestsCount > 0 && Number.isFinite(ranking.rating) && ranking.rating > 0) {
    notes.push('**Contest rating:** ' + num(Math.round(ranking.rating)) + ' · ' + num(ranking.attendedContestsCount) + ' contests');
  }
  return notes.join('\n\n') + '\n\n' + foot(day, '[LeetCode profile](https://leetcode.com/u/'+profiles.LEETCODE+'/)');
}

function hackerrank(json, day) {
  if (!Array.isArray(json?.models)) throw Error('No badge data returned');
  const badges = json.models
    .filter(b => allowedBadge.test(b?.badge_name || '') && natural(b.stars) && b.stars > 0 && b.stars <= 10)
    .sort((a,b) => b.stars - a.stars || a.badge_name.localeCompare(b.badge_name));
  const lines = badges.map(b => '- **' + b.badge_name + ': ' + b.stars + ' ' + (b.stars === 1 ? 'star' : 'stars') + '**' +
    (natural(b.solved) ? ' · ' + num(b.solved) + ' solved in this track' : ''));
  return (lines.join('\n') || 'HackerRank currently lists no earned public badges.') +
    '\n\n' + foot(day, '[HackerRank profile](https://www.hackerrank.com/profile/'+profiles.HACKERRANK+')');
}

function codeforces(json, day) {
  if (json?.status === 'FAILED' && typeof json.comment === 'string' &&
      json.comment.toLowerCase().includes('user with handle '+profiles.CODEFORCES.toLowerCase()+' not found')) {
    return 'Codeforces could not find the saved handle `'+profiles.CODEFORCES+'`. No rating or rank is shown.\n\n' +
      foot(day, '[Codeforces](https://codeforces.com/api/user.info?handles='+profiles.CODEFORCES+')');
  }
  const entry = json?.result?.[0];
  if (json?.status !== 'OK' || !safeHandle.test(entry?.handle || '')) throw Error('No matching public profile returned');
  const profile = '[Codeforces profile](https://codeforces.com/profile/'+entry.handle+')';
  const data = [];
  if (natural(entry.rating)) data.push('**Current rating:** '+num(entry.rating));
  if (natural(entry.maxRating)) data.push('**Peak rating:** '+num(entry.maxRating));
  if (typeof entry.rank === 'string' && /^[a-z -]{1,35}$/i.test(entry.rank)) data.push('**Rank:** '+entry.rank);
  return (data.join(' · ') || 'No public contest rating is listed.') + '\n\n' + foot(day, profile);
}

const format = {LEETCODE:leetcode, HACKERRANK:hackerrank, CODEFORCES:codeforces};

function renderBlocks(readme, payloads, day) {
  for (const [name, body] of Object.entries(payloads)) {
    try {
      const marker = new RegExp('<!-- CODING-' + name + ':START -->[\\s\\S]*?<!-- CODING-' + name + ':END -->');
      if (!marker.test(readme)) throw Error('README markers missing');
      const output = format[name](body, day);
      readme = readme.replace(marker, () => '<!-- CODING-' + name + ':START -->\n\n' + output + '\n\n<!-- CODING-' + name + ':END -->');
    } catch (error) {
      console.warn(name + ': keeping last verified data (' + error.message + ')');
    }
  }
  return readme;
}
async function updateCodingHighlights(readme, fetchFn = fetch) {
  const configs = [
    ['LEETCODE', 'https://leetcode.com/graphql', {method: 'POST',body: JSON.stringify({query: leetQuery, variables: {u: profiles.LEETCODE}})}],
    ['HACKERRANK','https://www.hackerrank.com/rest/hackers/'+profiles.HACKERRANK+'/badges',{}],
    ['CODEFORCES','https://codeforces.com/api/user.info?handles='+profiles.CODEFORCES,{}]
  ];
  const payloads = {};
  await Promise.all(configs.map(async ([name,url,options]) => {
    try {
      const response=await fetchFn(url,{...options, headers:{'User-Agent':'GitHub profile highlights/1.0','Accept':'application/json',...(name==='LEETCODE'?{'Content-Type':'application/json'}:{})},signal:AbortSignal.timeout(12000)});
      if (!response.ok && !(name === 'CODEFORCES' && response.status === 400)) throw Error('HTTP '+response.status);
      payloads[name]=await response.json();
    } catch (error) {
      console.warn(name + ': keeping last verified data (' + error.message + ')');
    }
  }));
  return renderBlocks(readme,payloads,new Date().toISOString().slice(0,10));
}

if (require.main === module) {
  const [source, readmePath] = process.argv.slice(2);
  if (!source || !readmePath) throw Error('Usage: node scripts/update-coding-highlights.js <response directory> <README path>');
  const files = {LEETCODE:'lc',HACKERRANK:'hr_badges',CODEFORCES:'cf'};
  const payloads = Object.fromEntries(Object.entries(files).map(([k,f]) => [k,JSON.parse(fs.readFileSync(require('node:path').join(source,f),'utf8'))]));
  const readme=fs.readFileSync(readmePath,'utf8');
  fs.writeFileSync(readmePath,renderBlocks(readme,payloads,new Date().toISOString().slice(0,10)));
}

module.exports = { renderBlocks, updateCodingHighlights };

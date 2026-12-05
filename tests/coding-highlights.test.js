const assert = require('node:assert/strict');
const test = require('node:test');
const { renderBlocks, updateCodingHighlights } = require('../scripts/update-coding-highlights');
const markers = ['LEETCODE','HACKERRANK','CODEFORCES'].map(name => '<!-- CODING-'+name+':START -->\n\nOld '+name+'\n\n<!-- CODING-'+name+':END -->').join('\n');
const leet = { data: { matchedUser:{username:'harsha10003',submitStatsGlobal:{acSubmissionNum:[{difficulty:'All',count:6},{difficulty:'Easy',count:3},{difficulty:'Medium',count:2},{difficulty:'Hard',count:1}]}},userContestRanking:null } };
test('reads first-party counts, stars and not-found signals without inventing a rating',()=>{
 const s=renderBlocks(markers,{LEETCODE:leet,HACKERRANK:{models:[{badge_name:'Java',stars:2,solved:8}]},CODEFORCES:{status:'FAILED',comment:'handles: User with handle harsha895155 not found'}},'2026-12-05');
 assert.match(s,/6 problems solved/);assert.match(s,/Java: 2 stars/);assert.match(s,/No rating or rank is shown/);
 assert.doesNotMatch(s,/Contest rating:\*/);
});
test('failed platform stays unchanged while the other platforms refresh',async()=>{
 const s=await updateCodingHighlights(markers,async (url)=>{
   if(url.startsWith('https://leetcode.com/')) return {ok:true,json:async()=>leet};
   if(url.startsWith('https://www.hackerrank.com/')) return {ok:false,status:503};
   return {ok:true,json:async()=>({status:'OK',result:[{handle:'Example',rating:900,maxRating:930,rank:'newbie'}]})};
 });
 assert.match(s,/Old HACKERRANK/);assert.match(s,/6 problems solved/);assert.match(s,/Peak rating:\*\* 930/);
});

/* 商機雷達列表：純前端篩選。資料來自 data/radar/opportunities.json（白名單版），不送出任何資料。 */
(function(){
'use strict';
var box=document.getElementById('opp');if(!box)return;
var src=box.getAttribute('data-src'),fixed=box.getAttribute('data-cat')||'';
var list=document.getElementById('opp-list'),more=document.getElementById('opp-more'),cnt=document.getElementById('opp-count'),hid=document.getElementById('opp-hidden');
var F={county:q('f-county'),stage:q('f-stage'),cat:q('f-cat'),conf:q('f-conf'),kw:q('f-kw'),sort:q('f-sort')};
var STAGE_CLS={'編列':'purple','審定':'magenta','招標':'orange','決標':'coral','流標／無法決標':'off'},PAGE=40,shown=0,rows=[],view=[];
function q(id){return document.getElementById(id)}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function norm(s){return String(s==null?'':s).toLowerCase().replace(/台/g,'臺')}
function okUrl(u){return /^https?:\/\/[^\s]+$/.test(u||'')}
function fmt(v){return v===''||v==null?'金額未取得':Number(v).toLocaleString('en-US')+' 元'}
function opts(sel,vals){if(!sel)return;vals.forEach(function(v){var o=el('option',null,v);o.value=v;sel.appendChild(o)})}
function uniq(k){var m={};rows.forEach(function(r){String(r[k]).split('、').forEach(function(x){if(x)m[x]=1})});return Object.keys(m)}
function card(r){
 var a=el('article','opp st-'+r['階段']),tags=el('div','tags');
 tags.appendChild(el('span','badge off',r['縣市']));
 tags.appendChild(el('span','badge '+(STAGE_CLS[r['階段']]||''),'階段：'+r['階段']));
 tags.appendChild(el('span','badge conf-'+r['信心度'],'信心度：'+r['信心度']));
 String(r['類別']).split('、').forEach(function(c){if(c)tags.appendChild(el('span','badge',c))});
 a.appendChild(tags);a.appendChild(el('h3',null,r['計畫名稱']));
 var dl=el('dl');
 [['金額（元）',fmt(r['金額']),'amt'],['機關',r['機關']],['預算科目',r['預算科目']||'—'],['案號',r['案號']||'—'],['首次發布日',r['首次發布日']||'—']].forEach(function(x){
  var d=el('div');d.appendChild(el('dt',null,x[0]));d.appendChild(el('dd',x[2]||'',x[1]));dl.appendChild(d)});
 a.appendChild(dl);
 var p=el('p');p.appendChild(el('b',null,'信心度依據：'));p.appendChild(document.createTextNode(r['信心度依據']));a.appendChild(p);
 var ds=String(r['可能下游採購']||'').replace(/^（[^）]*）/,'');
 if(ds){var d=el('p','down');d.appendChild(el('b',null,'可能下游採購（規則推論，非官方資料）：'));d.appendChild(document.createTextNode(ds));a.appendChild(d)}
 var l=el('a','src','政府原始連結（公告原文）');l.href=r['政府原始連結'];l.target='_blank';l.rel='noopener';a.appendChild(l);
 return a}
function text(r){return norm([r['縣市'],r['機關'],r['計畫名稱'],r['預算科目'],r['案號'],r['類別'],r['階段'],r['可能下游採購'],r['信心度依據']].join(' '))}
function apply(){
 var ws=norm(F.kw.value).split(/[\s,，、]+/).filter(Boolean),cat=fixed||(F.cat?F.cat.value:'');
 view=rows.filter(function(r){
  if(F.county.value&&r['縣市']!==F.county.value)return false;
  if(F.stage.value&&r['階段']!==F.stage.value)return false;
  if(F.conf.value&&r['信心度']!==F.conf.value)return false;
  if(cat&&String(r['類別']).split('、').indexOf(cat)<0)return false;
  var t=r._t;return ws.every(function(w){return t.indexOf(w)>=0})});
 var s=F.sort.value;
 view.sort(function(a,b){
  if(s==='pub'){var x=a['首次發布日']||'',y=b['首次發布日']||'';if(x!==y)return x<y?1:-1}
  else if(s==='agency'){if(a['機關']!==b['機關'])return a['機關']<b['機關']?-1:1}
  var m=(b['金額']===''?-1:Number(b['金額']))-(a['金額']===''?-1:Number(a['金額']));return m||(a['商機ID']<b['商機ID']?-1:1)});
 cnt.textContent=view.length;list.textContent='';shown=0;draw()}
function draw(){
 view.slice(shown,shown+PAGE).forEach(function(r){list.appendChild(card(r))});shown+=PAGE;more.hidden=shown>=view.length;
 if(!view.length)list.appendChild(el('div','opp-empty','沒有符合的商機。可放寬縣市、階段或關鍵字。'))}
function init(d){
 var all=d.rows||[];rows=all.filter(function(r){return okUrl(r['政府原始連結'])});   // 缺政府原始連結的列不顯示成可信商機
 var cut=all.length-rows.length;if(cut>0){hid.hidden=false;hid.textContent='另有 '+cut+' 筆因缺少政府原始連結，未列入顯示。'}
 rows.forEach(function(r){r._t=text(r)});
 opts(F.county,(d.counties||[]).concat(uniq('縣市').filter(function(c){return(d.counties||[]).indexOf(c)<0})));
 opts(F.stage,['編列','審定','招標','決標','流標／無法決標']);opts(F.cat,uniq('類別'));opts(F.conf,['高','中','低']);
 Object.keys(F).forEach(function(k){var e=F[k];if(e)e.addEventListener(k==='kw'?'input':'change',apply)});
 more.addEventListener('click',draw);apply()}
fetch(src,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(init).catch(function(){
 list.textContent='';list.appendChild(el('div','opp-empty','資料載入失敗，請稍後重新整理，或下載下方的 CSV。'))});
})();

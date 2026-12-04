/* 政府金流網：身分配對、商機雷達、名單篩選、諮詢點擊事件。資料只在瀏覽器內比對，不上傳。 */
(function(){
'use strict';
function $(s){return document.querySelector(s)}
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function link(href,text){var a=el('a',null,text);a.href=href;if(/^https?:/.test(href)){a.target='_blank';a.rel='noopener'}return a}
function norm(s){return String(s||'').toLowerCase().replace(/台/g,'臺')}
function words(s){return norm(s).split(/[\s,，、]+/).filter(Boolean)}
function hasAll(t,ws){t=norm(t);return ws.every(function(w){return t.indexOf(w)>=0})}
function money(k){ /* 千元 */ if(k>=1e5)return (k/1e5).toLocaleString('zh-TW',{maximumFractionDigits:k<1e6?2:1})+' 億元';if(k>=10)return Math.round(k/10).toLocaleString('zh-TW')+' 萬元';return k.toLocaleString('zh-TW')+' 千元'}
function yuan(v){return v?money(v/1000):'未載明'}
function ymd(d){d=String(d||'');return d.length===8?d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6):d}
var TODAY=(function(){var d=new Date(Date.now()+8*3600e3);return d.toISOString().slice(0,10)})();
function item(title,href,meta,badges){var li=el('li');(badges||[]).forEach(function(b){li.appendChild(el('span','badge '+(b[1]||''),b[0]))});var t=el('div');t.appendChild(href?link(href,title):el('b',null,title));li.appendChild(t);li.appendChild(el('div','m',meta));return li}
function fill(box,rows,render,limit,empty){box.textContent='';if(!rows.length){box.appendChild(el('p','note',empty||'目前沒有符合的資料。'));return}
 var ul=el('ul','list'),shown=0;function more(){rows.slice(shown,shown+limit).forEach(function(r){ul.appendChild(render(r))});shown+=limit;btn.hidden=shown>=rows.length}
 var btn=el('button','btn','顯示更多');btn.type='button';btn.onclick=more;box.appendChild(ul);box.appendChild(btn);more()}

/* 諮詢點擊：只記「從哪一頁、用哪個管道」，不含任何個人資料 */
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-lead]');if(a&&window.gtag)gtag('event','lead_click',{channel:a.getAttribute('data-lead'),page_ref:a.getAttribute('data-ref')||location.pathname})});

/* ── 身分配對 ── */
var M=window.GF_MATCH;
if(M&&$('#match')){
 var sel=$('#id'),kw=$('#kw'),rg=$('#rg');
 var groups={};M.ids.forEach(function(i){if(!groups[i.group]){groups[i.group]=el('optgroup');groups[i.group].label=i.group;sel.appendChild(groups[i.group])}var o=el('option',null,i.label);o.value=i.id;groups[i.group].appendChild(o)});
 M.regions.forEach(function(r){var o=el('option',null,r);o.value=r;rg.appendChild(o)});
 var q=new URLSearchParams(location.search);if(q.get('id'))sel.value=q.get('id');if(q.get('kw'))kw.value=q.get('kw');if(q.get('rg'))rg.value=q.get('rg');
 function run(){
  var idx=M.ids.findIndex(function(i){return i.id===sel.value}),I=M.ids[idx],ws=words(kw.value),region=rg.value,re=new RegExp(I.re);
  var paths=$('#paths');paths.textContent='';M.funds.forEach(function(f,n){var lv=I.f[n];paths.appendChild(el('span','badge '+(lv===2?'':lv===1?'warn':'off'),f+'：'+(lv===2?'常見':lv===1?'視計畫':'較少')))});
  var subs=M.subs.filter(function(s){return re.test(s.name+' '+s.who)&&(!region||!s.region||s.region.indexOf('全國')===0||s.region.indexOf(region)>=0)&&hasAll(s.name+s.who+s.summary+s.org,ws)&&!(s.status!=='常態性/依公告'&&/^\d{4}-/.test(s.deadline)&&s.deadline<TODAY)});
  var live=subs.filter(function(s){return s.status!=='常態性/依公告'}),std=subs.filter(function(s){return s.status==='常態性/依公告'});
  function subRow(s){return item(s.name,s.url,s.org+'｜'+(s.region||'地區未標')+(s.deadline?'｜截止 '+s.deadline:'')+'｜對象：'+s.who+(s.checked?'｜核實日 '+s.checked:''),[[s.status,s.status==='開放中'?'new':'']].concat(/待確認|失敗/.test(s.link)?[['連結或日期待確認','warn']]:[]))}
  $('#n-live').textContent=live.length;fill($('#r-live'),live,subRow,15,'沒有符合的開放中或即將開放項目。可放寬關鍵字或地區。');
  $('#n-std').textContent=std.length;fill($('#r-std'),std,subRow,10);
  var progs=M.progs.filter(function(p){return (p.ids.indexOf(idx)>=0||(ws.length&&hasAll(p.text,ws)))&&hasAll(p.text,ws)});
  $('#n-prog').textContent=progs.length;fill($('#r-prog'),progs,function(p){return item(p.name,'p/'+p.id+'.html',p.agency+'｜116 年度預算案 '+money(p.y)+'｜業務費＋設備投資 '+money(p.c)+'｜獎補助費 '+money(p.g),p.nw?[['有新增項目','new']]:[])},10);
  var tb=$('#r-tender');
  if(I.f[3]===0){tb.textContent='';tb.appendChild(el('p','note','這個身分較少直接投標；仍可看上面的補助與計畫。'));$('#n-tender').textContent='—';return}
  var tws=ws.length?ws:words(I.kw);$('#tender-note').textContent=(ws.length?'':'未輸入關鍵字，先用「'+I.kw+'」示範。')+(I.f[3]===1?'此身分能否投標要看各案招標資格。':'');
  loadTenders(function(T){var rows=T.filter(function(t){return t[6]>=Number(TODAY.replace(/-/g,''))&&hasAll(t[0]+t[1],tws)&&(!region||t[2]===region)});$('#n-tender').textContent=rows.length;
   fill(tb,rows,function(t){return item(t[0],t[7],t[1]+'｜截止投標 '+ymd(t[6])+'｜預算 '+yuan(t[4]))},10,'目前沒有符合的招標中案件。')})
 }
 var Tq=null;function loadTenders(cb){if(window.GF_OPEN)return cb(window.GF_OPEN);if(Tq){Tq.push(cb);return}Tq=[cb];$('#r-tender').textContent='載入招標中案件…';var s=document.createElement('script');s.src='data/open.js';s.onload=function(){Tq.forEach(function(f){f(window.GF_OPEN)});Tq=null};s.onerror=function(){$('#r-tender').textContent='招標資料載入失敗，請重新整理。';Tq=null};document.body.appendChild(s)}
 var tm;function later(){clearTimeout(tm);tm=setTimeout(run,250)}
 sel.onchange=run;rg.onchange=run;kw.oninput=later;run();
}

/* ── 商機雷達 ── */
var R=window.GF_RADAR;
if(R&&$('#radar')){
 var th=$('#th'),sc=$('#sc'),ty=$('#ty'),rk=$('#rk');
 R.themes.forEach(function(t){var o=el('option',null,t.name);o.value=t.id;th.appendChild(o)});
 R.scopes.forEach(function(s){var o=el('option',null,s);o.value=s;sc.appendChild(o)});
 var saved='';try{saved=localStorage.getItem('gf_kw')||''}catch(e){}rk.value=saved;
 function go(){
  var t=R.themes.find(function(x){return x.id===th.value}),re=t?new RegExp(t.re,'i'):null,ws=words(rk.value),type=ty.value,scope=sc.value;
  var rows=R.rows.filter(function(r){var s=r.n+' '+r.p+' '+r.a;if(re&&!re.test(r.n+' '+r.p))return false;if(t&&t.ex&&new RegExp(t.ex).test(r.n))return false;if(scope&&r.m!==scope)return false;if(type==='new'&&r.k!=='new')return false;if(type==='up'&&!(r.k==='cont'&&r.c>0))return false;if(type==='multi'&&!r.t)return false;return hasAll(s,ws)});
  rows.sort(function(a,b){return type==='up'?b.c-a.c:b.v-a.v});$('#n-radar').textContent=rows.length;
  fill($('#r-radar'),rows,function(r){var b=[];if(r.k==='new')b.push(['116 年度新增','new']);if(r.t)b.push(['總經費 '+money(r.t),'']);if(r.x)b.push(['含撥補或移轉','warn']);
   return item(r.n,r.u,r.m+'｜'+r.a+'｜'+r.p+'｜本年度 '+money(r.v)+(r.c?'｜較上年度'+(r.c>0?'增 ':'減 ')+money(Math.abs(r.c)):''),b)},20);
  var subj='【政府金流網】請協助追蹤：'+(rk.value||(t?t.name:'我的關鍵字'));
  $('#track').href='mailto:'+R.email+'?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent('想追蹤的關鍵字或產業：'+(rk.value||(t?t.name:''))+'\n我的身分（企業／顧問／協會／其他）：\n服務地區：\n');
 }
 var tm2;rk.oninput=function(){try{localStorage.setItem('gf_kw',rk.value)}catch(e){}clearTimeout(tm2);tm2=setTimeout(go,250)};th.onchange=go;sc.onchange=go;ty.onchange=go;go();
}

/* ── 一般名單即時篩選 ── */
var f=$('[data-filter]');
if(f){f.oninput=function(){var ws=words(f.value);document.querySelectorAll(f.getAttribute('data-filter')).forEach(function(r){r.hidden=!hasAll(r.textContent,ws)})}}

/* 過期的招標中案件自動隱藏（頁面是靜態的，資料日之後可能已截止） */
document.querySelectorAll('[data-dl]').forEach(function(r){if(r.getAttribute('data-dl')<TODAY)r.hidden=true});
})();

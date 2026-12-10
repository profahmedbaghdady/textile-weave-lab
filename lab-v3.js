/* Textile Weave Digital Lab v3: educational models, not machine settings. */
(() => {
'use strict';
const models = window.BOOK_MODELS;
const byId = Object.fromEntries((models || []).map(m => [m.id,m]));
const el = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mod = (n,m) => ((n%m)+m)%m;
let currentId = 'honeycomb', quizCount=0, quizCorrect=0, quizQuestion=null;
let loomAt=0, loomPhase=0, loomTimer=null, angleYaw=-.54, anglePitch=.82, drag3d=null, compareLast='';
const site='https://profahmedbaghdady.github.io/textile-weave-lab/';
function grid(m){return m.rows.map(row=>[...row].map(Number))}
function draftAndLifts(M){const g=grid(M),draft=M.draft, l=M.lift;return {g,draft,l}}
function matrixCheck(m){if(m.rows.length!==m.picks||m.draft.length!==m.ends||m.lift.length!==m.picks)return false;const G=grid(m);for(let j=0;j<m.picks;j++)for(let i=0;i<m.ends;i++){const s=m.draft[i]-1;if(s<0||s>=m.lift[j].length||G[j][i]!==m.lift[j][s])return false}return true}
const goodModelIds=models.filter(matrixCheck).map(m=>m.id);
function uniqueCols(g){const seen=new Set();for(let i=0;i<g[0].length;i++)seen.add(g.map(row=>row[i]).join(''));return seen.size}
function period(g,axis){const len=axis==='x'?g[0].length:g.length;for(let p=1;p<=len;p++) {if(len%p)continue;let ok=true;for(let j=0;j<g.length&&ok;j++)for(let i=0;i<g[j].length;i++)if(g[j][i]!== (axis==='x'?g[j][(i+p)%len]:g[(j+p)%len][i])){ok=false;break}if(ok)return p}return len}
function cyclicMax(bits,val){let best=0,run=0;for(let k=0;k<bits.length*2;k++){run=bits[k%bits.length]===val?run+1:0;best=Math.max(best,Math.min(run,bits.length))}return best}
function floats(g){const a=[];for(let i=0;i<g[0].length;i++){const seq=g.map(row=>row[i]);a.push(cyclicMax(seq,0),cyclicMax(seq,1))}for(let row of g)a.push(cyclicMax(row,0),cyclicMax(row,1));return Math.max(...a)}
function stats(m){const G=grid(m),w=G.flat().reduce((a,b)=>a+b,0);return {cols:m.ends,rows:m.picks,shafts:uniqueCols(G),rp:period(G,'y'),cp:period(G,'x'),maxFloat:floats(G),raised:w,pct:100*w/(m.picks*m.ends)}}
function setOptions(sel,selected){sel.innerHTML=models.map(m=>`<option value="${esc(m.id)}"${m.id===selected?' selected':''}>${esc(m.title)} (${esc(m.section)})</option>`).join('')}
function takeModel(){return byId[currentId] || models[0]}
function updateModelId(id){if(!byId[id])return;currentId=id;el('lab25-search').value='';el('lab25-group').value='all';showModelList();showCurrent();for(let name of ['lab25-loom-model','lab25-3d-model','lab25-quiz-model'])el(name).value=id}
function go(id){const b=document.querySelector(`[data-tab="${id}"]`);if(b)b.click();if(id==='loom')drawLoom();if(id==='view3d')draw3D();if(id==='quiz')newQuestion()}
function renderGrid(holder,m,focus=null){const G=grid(m);holder.style.setProperty('--cols',m.ends);holder.innerHTML='';for(let j=m.picks-1;j>=0;j--)for(let i=0;i<m.ends;i++){let c=document.createElement('div');c.className='lab25-bit'+(G[j][i]?' up':'')+(focus&&focus.i===i&&focus.j===j?' focus':'');c.textContent=m.ends<11?'':(G[j][i]?'1':'0');c.title=`فتلة ${i+1}، لحمة ${j+1}: ${G[j][i]?'السداء أعلى':'اللحمة أعلى'}`;holder.append(c)}}
function showModelList(){let text=el('lab25-search').value.trim().toLowerCase(), grp=el('lab25-group').value;let filtered=models.filter(m=>(grp==='all'||m.section===grp)&&(!text||[m.title,m.id,m.section,m.tags].some(v=>String(v).toLowerCase().includes(text))));el('lab25-model-list').innerHTML=filtered.map(m=>`<button class="lab25-model-item${m.id===currentId?' selected':''}" type="button" data-model="${m.id}"><strong>${esc(m.title)}</strong><small>المبحث ${m.section} · ص ${m.page} · ${m.ends} فتلة × ${m.picks} لحمة</small></button>`).join('')||'<p class="lab25-small">لا توجد مطابقة للبحث.</p>';el('lab25-model-list').querySelectorAll('[data-model]').forEach(b=>b.onclick=()=>{currentId=b.dataset.model;showModelList();showCurrent()})}
function htmlTable(headers,rows){return `<div class="lab25-scroll"><table class="lab25-table"><thead><tr>${headers.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function showCurrent(){const m=takeModel(),s=stats(m);el('lab25-model-detail').innerHTML=`<div class="lab25-title">${esc(m.title)}</div><span class="lab25-badge">فحص مصفوفي ناجح</span><span class="lab25-badge amber">المبحث ${m.section}، ص ${m.page}</span><p class="lab25-small">${esc(m.tags)}<br>${esc(m.provenance)}</p><p class="lab25-small">${esc(m.caution)}</p>`;el('lab25-model-stats').innerHTML=[['تكرار السداء',s.cp+' فتلة'],['تكرار اللحمة',s.rp+' لحمة'],['عدد الدرق النظري',s.shafts],['أطول تشفٍّ دوري',s.maxFloat],['خلايا سداء أعلى',s.pct.toFixed(1)+'%']].map(r=>`<div class="lab25-stat">${r[0]}<strong>${r[1]}</strong></div>`).join('');renderGrid(el('lab25-model-grid'),m);el('lab25-model-draft').innerHTML=htmlTable(['فتلة',...Array.from({length:m.ends},(_,i)=>i+1)],[['درقة',...m.draft]]);el('lab25-model-lift').innerHTML=htmlTable(['لحمة',...Array.from({length:m.lift[0].length},(_,i)=>'درقة '+(i+1))],m.lift.map((row,j)=>[j+1,...row.map(x=>x?'↑':'·')]))}
function toCSV(m){return grid(m).slice().reverse().map(row=>row.join(',')).join('\r\n')}
function makeGridSVG(m,dimension=620){const a=grid(m),cell=Math.min(56,Math.max(22,(dimension-82)/Math.max(m.ends,m.picks))),w=m.ends*cell+95,h=m.picks*cell+95,parts=[`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#fff"/><text x="${w-12}" y="24" font-size="12" font-family="Arial" text-anchor="end" direction="rtl" fill="#17455e">${esc(m.title)}</text>`];for(let j=0;j<m.picks;j++)for(let i=0;i<m.ends;i++){const x=45+i*cell,y=34+(m.picks-j-1)*cell;parts.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${a[j][i]?'#1d6487':'#ecf4f7'}" stroke="#9ab3c0" stroke-width="1"/>`)}for(let i=0;i<m.ends;i++)parts.push(`<text x="${45+(i+.5)*cell}" y="${40+m.picks*cell+12}" font-size="12" text-anchor="middle" fill="#345">${i+1}</text>`);for(let j=0;j<m.picks;j++)parts.push(`<text x="${35}" y="${34+(m.picks-j-.5)*cell}" font-size="12" text-anchor="end" fill="#345">${j+1}</text>`);parts.push('</svg>');return parts.join('')}
function downloadBlob(name,blob){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000)}
function downloadText(name,text,type){downloadBlob(name,new Blob([text],{type:type+';charset=utf-8'}))}
function savePNG(m){const svg=makeGridSVG(m,820),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'})),img=new Image();img.onload=()=>{let c=document.createElement('canvas');c.width=img.naturalWidth*2;c.height=img.naturalHeight*2;let ctx=c.getContext('2d');ctx.scale(2,2);ctx.drawImage(img,0,0);c.toBlob(blob=>{downloadBlob('weave-'+m.id+'.png',blob);URL.revokeObjectURL(url)},'image/png')};img.onerror=()=>{URL.revokeObjectURL(url);alert('تعذر إنشاء ملف PNG؛ استخدم SVG.')};img.src=url}
function wireDownloads(){el('lab25-csv').onclick=()=>downloadText('weave-'+currentId+'.csv',toCSV(takeModel()),'text/csv');el('lab25-svg').onclick=()=>downloadText('weave-'+currentId+'.svg',makeGridSVG(takeModel()),'image/svg+xml');el('lab25-png').onclick=()=>savePNG(takeModel());el('lab25-json').onclick=()=>downloadText('weave-'+currentId+'.json',JSON.stringify(takeModel(),null,2),'application/json')}
// Conceptual loom cycle with four distinct teaching states, not machine timing.
const loomStages=[
  {title:'١. تكوين النفس',key:'shed',note:'تُرفع أو تُخفض مجموعات السداء وفق صف الرفع المرتبط بخطة اللقي. يتكوّن ممر اللحمة.'},
  {title:'٢. إدخال اللحمة',key:'pick',note:'تتحرك اللحمة خلال النفس المفتوح بين مجموعة السداء المرتفعة والمجموعة المنخفضة. نوع وسيلة الإدخال غير ممثل.'},
  {title:'٣. الضرب بالمشط',key:'beat',note:'بعد إدخال اللحمة يدفع المشط اللحمة الجديدة في اتجاه حدّ القماش المنسوج. المسافات هنا رمزية.'},
  {title:'٤. العودة والتغذية والسحب',key:'reset',note:'تعود عناصر التمثيل لوضع الاستعداد للدورة التالية. التغذية وسحب القماش حركتان ثانويتان مبسّطتان، ولا تُحسب سرعة أو شد أو توقيت فعلي.'}
];
function buildLoomSVG(m,pick,phase){
 const raise=m.lift[pick],G=grid(m),n=m.ends,stage=loomStages[phase],beating=phase===2,resetting=phase===3;
 const gap=Math.min(61,580/n),startX=390-(n-1)*gap/2;
 let upper=[],lower=[],pins=[],labels=[];
 for(let i=0;i<n;i++){
   const x=startX+i*gap,shaft=m.draft[i]-1,isUp=Boolean(raise[shaft]);
   const tension=isUp?138:241;
   let path=`M ${x} 75 Q ${x} 118 ${x} ${tension} L ${x} 315`;
   const line=`<path d="${path}" stroke="${isUp?'#1b769a':'#b47d2d'}" stroke-width="5" stroke-linecap="round" fill="none"/>`;
   (isUp?upper:lower).push(line);
   labels.push(`<text x="${x}" y="347" font-size="12" fill="#204355" text-anchor="middle">${i+1}</text>`);
   pins.push(`<circle cx="${x}" cy="${tension}" r="5" fill="${isUp?'#1b769a':'#b47d2d'}" stroke="white" stroke-width="1"/>`);
 }
 const clothY=270, reedY=beating?256:220;
 let parts=[`<rect x="0" y="0" width="780" height="390" rx="10" fill="#f8fbfd"/>`,
 `<text x="22" y="30" font-size="18" fill="#12445d">${stage.title} • اللحمة ${pick+1} من ${m.picks}</text>`,
 `<rect x="78" y="276" width="620" height="33" fill="#e4e9ed" stroke="#b7c8d1"/>`,
 `<path d="M 78 ${clothY} H 699" stroke="#647d8a" stroke-width="3" stroke-dasharray="8 5"/>`,
 `<text x="699" y="264" font-size="13" text-anchor="end" fill="#536b77">حد القماش</text>`,
 ...lower
 ];
 // Draw the weft between the lower and upper warp overlays. The overlap ordering
 // visually illustrates which threads pass over the inserted pick.
 if(phase===1||phase===2||phase===3){
   const y=beating||resetting?267:193;
   const to=phase===1?682:690;
   parts.push(`<path d="M 78 ${y} H ${to}" stroke="#bc475d" stroke-width="8" stroke-linecap="round"/>`);
   parts.push(`<text x="695" y="${y-12}" font-size="13" text-anchor="end" fill="#a2384c">اللحمة ${pick+1}</text>`);
 }
 parts.push(...upper,...pins,...labels);
 // Reed spans the cloth width, and its schematic advance is represented along
 // the warp direction (down the page), not sideways across the fabric width.
 parts.push(`<rect x="79" y="${reedY}" width="620" height="10" rx="3" fill="#4d6674" opacity=".92"/>`);
 parts.push(`<text x="692" y="${reedY-10}" font-size="13" text-anchor="end" fill="#3b5361">المشط${beating?' ← ضربة':' (راجع)'}</text>`);
 if(phase===0){parts.push(`<text x="390" y="190" font-size="14" text-anchor="middle" fill="#486572">فتحة النفس جاهزة لمرور اللحمة</text>`)}
 if(phase===3){parts.push(`<path d="M 110 310 l 0 28 m -7 -9 l 7 9 7 -9" stroke="#647d8a" stroke-width="2" fill="none"/>`,
 `<text x="125" y="325" font-size="12" fill="#526c78">سحب القماش (رمزي)</text>`,
 `<path d="M 670 117 l 0 -25 m -7 9 l 7 -9 7 9" stroke="#647d8a" stroke-width="2" fill="none"/>`,
 `<text x="655" y="84" font-size="12" text-anchor="end" fill="#526c78">تغذية السداء (رمزية)</text>`)}
 // Conceptual side-view inset of shed separation: not a mechanical cross-section.
 parts.push(`<rect x="18" y="90" width="100" height="92" rx="6" fill="white" stroke="#d0dee5"/>`,
 `<text x="67" y="106" text-anchor="middle" font-size="11" fill="#536b77">مقطع النفس</text>`,
 `<path d="M 25 120 Q 55 118 105 132" stroke="#1b769a" stroke-width="3" fill="none"/>`,
 `<path d="M 25 169 Q 55 164 105 153" stroke="#b47d2d" stroke-width="3" fill="none"/>`,
 `<path d="M 29 143 H 100" stroke="#bc475d" stroke-width="3" stroke-dasharray="6 3"/>`);
 parts.push(`<text x="23" y="375" font-size="12" fill="#465e6a">الأزرق: السداء المرفوع | البرتقالي: السداء المنخفض | الأحمر: اللحمة | الرسم غير مرسوم بمقياس</text>`);
 return parts.join('');
}
function drawLoom(){
 const m=byId[el('lab25-loom-model').value]||takeModel();loomAt=mod(loomAt,m.picks);loomPhase=mod(loomPhase,4);
 const lift=m.lift[loomAt],g=grid(m),bad=[];
 for(let i=0;i<m.ends;i++)if(g[loomAt][i]!==lift[m.draft[i]-1])bad.push(i+1);
 const svg=el('lab25-loom-svg');svg.innerHTML=buildLoomSVG(m,loomAt,loomPhase);
 const raised=lift.map((x,i)=>x?i+1:0).filter(Boolean),phase=loomStages[loomPhase];
 el('lab25-loom-info').innerHTML=`<strong>${phase.title} • اللحمة ${loomAt+1} من ${m.picks}.</strong><p>${phase.note}</p><p>الدرق المرفوعة: <b>${raised.length?raised.join('، '):'لا توجد'}</b>، وبقية الدرق منخفضة.</p><p>صف التعاشق: <code dir="ltr">${m.rows[loomAt]}</code></p><p class="lab25-small">${bad.length?'تحذير: تعارض عند الفتل '+bad.join('، '):'التحقق الحسابي ناجح: صف التعاشق مطابق لخطة اللقي والرفع لهذه اللحمة.'} المبحث ${m.section}، ص ${m.page}. النموذج يشرح ترتيب الحركة فقط دون زاوية عمود المرفق أو سرعة الآلة أو شد السداء.</p>`;
 el('lab25-loom-lift').innerHTML=htmlTable(['درقة',...lift.map((_,i)=>i+1)],[['الحالة',...lift.map(x=>x?'مرفوعة':'منخفضة')]]);
 const status=el('lab25-loom-progress');if(status){status.textContent=`المرحلة ${loomPhase+1} من 4 • اللحمة ${loomAt+1} من ${m.picks}`;status.setAttribute('aria-live','polite')}
 for(let b of document.querySelectorAll('[data-loom-phase]'))b.classList.toggle('active',Number(b.dataset.loomPhase)===loomPhase);
 if(bad.length)stopLoom();
}
function loomAdvance(delta){
 const m=byId[el('lab25-loom-model').value]||takeModel();const count=m.picks*4;
 const linear=mod(loomAt*4+loomPhase+delta,count);loomAt=Math.floor(linear/4);loomPhase=linear%4;drawLoom();
}
function stopLoom(){if(loomTimer!==null){clearInterval(loomTimer);loomTimer=null}el('lab25-loom-play').textContent='تشغيل المراحل'}
function startLoom(){
 if(loomTimer!==null){stopLoom();return}
 const ms=Number(el('lab25-loom-speed').value);
 loomTimer=setInterval(()=>loomAdvance(1),Number.isFinite(ms)&&ms>=200?ms:900);
 el('lab25-loom-play').textContent='إيقاف';
}
function threeProjection(x,y,z,width,height,scale){let cosy=Math.cos(angleYaw),siny=Math.sin(angleYaw),coxp=Math.cos(anglePitch),sinp=Math.sin(anglePitch),rx=x*cosy-y*siny,ry=x*siny+y*cosy,rz=z,yy=ry*coxp-rz*sinp,zz=ry*sinp+rz*coxp;return {x:width/2+rx*scale,y:height/2+yy*scale-z*.2*scale,depth:zz}}
function draw3D(){const c=el('lab25-3d-canvas'),ctx=c.getContext('2d');const m=byId[el('lab25-3d-model').value]||takeModel(),g=grid(m),W=c.width,H=c.height;
ctx.clearRect(0,0,W,H);const maxN=Math.max(m.ends,m.picks);const scale= (Math.min(W,H)*.65/maxN) *Number(el('lab25-3d-zoom').value)/100;const segments=[];const sW=el('lab25-3d-warp').checked,sF=el('lab25-3d-weft').checked;
function shapePoint(x,y,z){const a=threeProjection((x-(m.ends-1)/2),(y-(m.picks-1)/2),z,W,H,scale);return a}
function add(kind,color,index,fixed){let count=kind==='warp'?m.picks:m.ends;let pts=[];for(let k=0;k<(count-1)*7+1;k++){let t=k/7;let x=kind==='warp'?fixed:t,y=kind==='warp'?t:fixed;let near=Math.round(t),nearC=Math.min(count-1,Math.max(0,near));let isWarpUp=kind==='warp'?g[nearC][fixed]:g[fixed][nearC];let z= (kind==='warp'?(isWarpUp?.35:-.35):(isWarpUp?-.35:.35));let smoothZ=z*.85+.15*z*Math.cos(Math.PI*(t-near));pts.push(shapePoint(x,y,smoothZ))}for(let i=1;i<pts.length;i++)segments.push({a:pts[i-1],b:pts[i],depth:(pts[i-1].depth+pts[i].depth)/2,color,kind})}
if(sW)for(let i=0;i<m.ends;i++)add('warp','#216f98',i,i);if(sF)for(let j=0;j<m.picks;j++)add('weft','#d58b32',j,j);
segments.sort((a,b)=>a.depth-b.depth);ctx.lineCap='round';for(const s of segments){ctx.lineWidth=10;ctx.strokeStyle='rgba(10,36,49,.16)';ctx.beginPath();ctx.moveTo(s.a.x+1.2,s.a.y+1.2);ctx.lineTo(s.b.x+1.2,s.b.y+1.2);ctx.stroke();ctx.lineWidth=7.2;ctx.strokeStyle=s.color;ctx.beginPath();ctx.moveTo(s.a.x,s.a.y);ctx.lineTo(s.b.x,s.b.y);ctx.stroke()}
ctx.fillStyle='#23485e';ctx.font='20px Arial';ctx.fillText(m.title,16,28);ctx.font='15px Arial';ctx.fillText('نموذج هندسي تخطيطي · ليس بمقياس حقيقي',16,H-18);
el('lab25-3d-info').textContent=`التركيب: ${m.title} (المبحث ${m.section}، صفحة ${m.page}). يقتصر العرض هنا على رسم مسارات خيوط مثالية متقاربة، دون تشوهات الشد أو الضغط أو المعالجة. استخدمه لقراءة اتجاه التعاشق ولا تستنتج منه خواصًا مقاسة.`}
function quizPick(){const m=byId[el('lab25-quiz-model').value]||takeModel(),g=grid(m),pick=Math.floor(Math.random()*m.picks),end=Math.floor(Math.random()*m.ends),kind=Math.floor(Math.random()*4);let prompt,choices,correct,expl;
if(kind===0){prompt=`في نموذج «${m.title}»، عند الفتلة ${end+1} واللحمة ${pick+1}، أي خيط يظهر أعلى؟`;choices=['السداء أعلى','اللحمة أعلى'];correct=g[pick][end]?'السداء أعلى':'اللحمة أعلى';expl=`من صف اللحمة ${pick+1} وعمود الفتلة ${end+1}، الخلية تساوي ${g[pick][end]}؛ القيمة 1 تعني السداء أعلى.`}
else if(kind===1){prompt=`في نموذج «${m.title}»، على أي درقة يقع خيط السداء رقم ${end+1}؟`;correct=String(m.draft[end]);let n=m.lift[0].length;choices=[...new Set([correct,String(mod(m.draft[end],n)+1),String(mod(m.draft[end]+1,n)+1),String(mod(m.draft[end]+2,n)+1)])];expl=`الخيط رقم ${end+1} مرتبط بالدرقة ${correct} بحسب خطة اللقي، ولا يصح جمع أعمدة مختلفة على درقة واحدة.`}
else if(kind===2){prompt=`في نموذج «${m.title}»، كم درقة مرفوعة أثناء إدخال اللحمة رقم ${pick+1}؟`;let c=m.lift[pick].reduce((a,b)=>a+b,0);correct=String(c);choices=[...new Set([correct,String(Math.max(0,c-1)),String(Math.min(m.lift[pick].length,c+1)),String(Math.max(0,c+2))])];expl=`نتيجة صف الرفع للحمة ${pick+1} هي ${m.lift[pick].join(' ')}، وعدد القيم 1 يساوي ${correct}.`}
else {prompt=`في نموذج «${m.title}»، ما أطول تشفٍّ دوري على أي وجه أو اتجاه في المصفوفة؟`;let n=floats(g);correct=String(n);choices=[...new Set([correct,String(Math.max(1,n-1)),String(n+1),String(n+2)])];expl=`أطول تشفٍّ محسوب عبر حدود تكرار الشبكة = ${correct} خيوط. هذه قيمة هندسية وليست مقياس طول في القماش.`}
choices=choices.sort(()=>Math.random()-.5);return {prompt,choices,correct,expl,m}}
function newQuestion(){quizQuestion=quizPick();el('lab25-quiz-question').innerHTML=`<strong>${esc(quizQuestion.prompt)}</strong><p class="lab25-small">المبحث ${quizQuestion.m.section}، صفحة ${quizQuestion.m.page}.</p>`;el('lab25-quiz-options').innerHTML=quizQuestion.choices.map(x=>`<button class="lab25-answer" data-qchoice="${esc(x)}" type="button">${esc(x)}</button>`).join('');el('lab25-quiz-options').querySelectorAll('button').forEach(b=>b.onclick=()=>answerQuiz(b));el('lab25-quiz-feedback').textContent='اختر إجابة لعرض التفسير.'}
function answerQuiz(button){if(!quizQuestion||quizQuestion.answered)return;const x=button.dataset.qchoice,ok=x===quizQuestion.correct;quizQuestion.answered=true;quizCount++;quizCorrect+=ok?1:0;el('lab25-quiz-correct').textContent=quizCorrect;el('lab25-quiz-count').textContent=quizCount;el('lab25-quiz-options').querySelectorAll('button').forEach(b=>{b.disabled=true;if(b.dataset.qchoice===quizQuestion.correct)b.classList.add('correct');else if(b===button)b.classList.add('incorrect')});el('lab25-quiz-feedback').innerHTML=`<div class="note ${ok?'good':'error'}">${ok?'إجابة صحيحة.':'الإجابة غير صحيحة.'} ${esc(quizQuestion.expl)}</div>`}
function compareModel(){const a=byId[el('lab25-compare-a').value],b=byId[el('lab25-compare-b').value];let keys=[['أصغر فترة سداء','cp'],['أصغر فترة لحمة','rp'],['عدد مجموعات السداء النظرية','shafts'],['أطول تشفٍّ دوري','maxFloat'],['نسبة الخلايا المرفوعة %','pct']];let sa=stats(a),sb=stats(b);const rows=keys.map(([label,k])=>[label,k==='pct'?sa[k].toFixed(1):sa[k],k==='pct'?sb[k].toFixed(1):sb[k]]);compareLast=[['المؤشر','أ','ب'].join(','),...rows.map(r=>r.join(','))].join('\r\n');el('lab25-compare-result').innerHTML=`<div class="lab25-stat-grid"><div class="lab25-stat">النموذج أ<strong>${esc(a.title)}</strong></div><div class="lab25-stat">النموذج ب<strong>${esc(b.title)}</strong></div></div>`+htmlTable(['المؤشر','أ','ب'],rows)+`<div class="note">المقارنة بنائية في بيانات التكرار فقط. لا يمكن استنتاج تفوق أحدهما في المتانة أو النفاذية أو الانسدال دون عينات واختبارات موحدة.</div>`}
function colorMatrix(){const family=el('lab25-color-family').value,wseq=Number(el('lab25-warp-seq').value),fseq=Number(el('lab25-weft-seq').value),c1=el('lab25-c1').value,c2=el('lab25-c2').value;const box=el('lab25-color-grid');let rows=[],numWarp=0,numWeft=0;box.innerHTML='';for(let j=15;j>=0;j--){let row=[];for(let i=0;i<16;i++){let raised=family==='plain'?(i+j)%2===0:family==='twill'?mod(i-j,4)<2:((Math.floor(i/2)+Math.floor(j/2))%2===0);let threadIndex=raised?i:j;let span=raised?wseq:fseq;let visible=(Math.floor(threadIndex/span)%2===0)?c1:c2;let cell=document.createElement('div');cell.className='lab25-pixel';cell.style.background=visible;cell.title=`فتلة ${i+1}، لحمة ${j+1}، ${raised?'السداء':'اللحمة'} أعلى`;box.append(cell);row.push(visible);numWarp+=Number(raised);numWeft+=Number(!raised)}rows.push(row)}window.__lab25ColorRows=rows;el('lab25-color-info').innerHTML=`<strong>نتيجة توزيع لوني 16×16</strong><p>الخلايا التي يظهر فيها السداء: ${numWarp}، والتي تظهر فيها اللحمة: ${numWeft}. تغيير تتابع اللون دون تغيير التركيب يغيّر النمط المرئي.</p><p>هذا تصوير نقطي تعليمي، وليس إعادة إنتاج فوتوغرافية لـ Houndstooth أو تسمية تجارية محددة.</p>`}
function saveColorPNG(){const colors=window.__lab25ColorRows;if(!colors)return;const c=document.createElement('canvas');c.width=c.height=640;const g=c.getContext('2d');for(let j=0;j<16;j++)for(let i=0;i<16;i++){g.fillStyle=colors[j][i];g.fillRect(i*40,j*40,40,40)}c.toBlob(b=>downloadBlob('color-and-weave.png',b),'image/png')}
const photos=[
{title:'سادة بخيوط مصبوغة',filename:'Plain_Weave_Using_Dyed_Yarns.jpg',src:'https://commons.wikimedia.org/wiki/File:Plain_Weave_Using_Dyed_Yarns.jpg',author:'Deepika Govindaraj',license:'CC BY 4.0',section:'2.1، النسيج السادة',note:'صورة قماش منسوج فعلي، وليست لقطة مجهرية ذات مقياس.'},
{title:'تارتان مبرد 2/2',filename:'Tartan_cloth_closeup.jpg',src:'https://commons.wikimedia.org/wiki/File:Tartan_cloth_closeup.jpg',author:'SMcCandlish',license:'CC0 1.0',section:'2.3، المبرد',note:'أضلاع مبرد قطرية في قماش حقيقي.'},
{title:'الكوردروي الوبري',filename:'Corduroy_fabric.jpg',src:'https://commons.wikimedia.org/wiki/File:Corduroy_fabric.jpg',author:'ArielGlenn',license:'CC BY-SA 3.0',section:'5.12، الوبر اللحمي',note:'عينة قماش تُظهر ملمس الأضلاع الوبرية؛ لا تمثل مقطعًا مجهريًا.'},
{title:'قماش شارموز حريري بوجه أطلسي',filename:'Charmeuse.jpg',src:'https://commons.wikimedia.org/wiki/File:Charmeuse.jpg',author:'Enby',license:'CC BY-SA 4.0',section:'2.4، الأطلس',note:'الوجه اللامع مقارنة بالوجه الأقل لمعانًا؛ المصدر يحدد الخامة.'}
];
function showPhotos(){el('lab25-photo-gallery').innerHTML=photos.map(p=>`<article class="lab25-photo"><img loading="lazy" src="https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.filename)}?width=640" alt="${esc(p.title)}" onerror="this.style.display='none';this.parentElement.querySelector('.fallback').hidden=false"><div class="fallback body" hidden>صورة المصدر لا تُحمّل في هذا المتصفح؛ افتح صفحة الصورة الأصلية من الرابط أدناه.</div><div class="body"><strong>${esc(p.title)}</strong><div class="lab25-small">${esc(p.section)}</div><p>${esc(p.note)}</p><p class="credit">© ${esc(p.author)} · ${esc(p.license)}</p><a href="${esc(p.src)}" target="_blank" rel="noopener noreferrer">مصدر الصورة وبيانات حقوقها</a></div></article>`).join('')}
function updateTerryCorrected(){const step=Number(el('terryStep').value),h=Number(el('terryLoop').value);const svg=el('terrySvg');if(!svg)return;let out=[`<rect x="0" y="0" width="700" height="320" fill="#fcfdfe"/>`,`<line x1="55" y1="215" x2="640" y2="215" stroke="#285d7a" stroke-width="4"/><text x="60" y="243" font-size="14" fill="#285d7a">سداء الأرضية (شد أعلى)</text>`];const positions=[100,215,330],base=step===4?205:280;for(let i=0;i<3;i++){if(step>i){let x=positions[i]+(step===4?130:0);out.push(`<ellipse cx="${x}" cy="${135-i*7}" rx="8" ry="32" fill="#d6a24d" opacity=".9"/><text x="${x-40}" y="${90-i*6}" font-size="13" fill="#7e5812">لحمة ${i+1}</text>`)}}
let k=Math.max(0,h-14);out.push(`<path d="M 55 215 Q 130 ${215-k*(step===4?1:.15)} 185 215 Q 260 ${215+k*(step===4?1:.15)} 315 215 Q 390 ${215-k*(step===4?1:.15)} 445 215 Q 520 215 640 215" fill="none" stroke="#b84d1d" stroke-width="7"/>`,`<text x="410" y="265" font-size="14" fill="#b84d1d">سداء الوبر (شد أقل)</text>`);out.push(`<rect x="${step===4?515:610}" y="105" width="13" height="133" rx="3" fill="#43545c"/><text x="${step===4?470:550}" y="100" font-size="13" fill="#43545c">المشط</text>`);svg.innerHTML=out.join('');const labels={1:'اللحمة الأولى: ضربة غير كاملة، تبقى المجموعة على مسافة من خط القماش.',2:'اللحمة الثانية: ضربة غير كاملة، وتتجمع مع الأولى بعيدًا عن خط القماش.',3:'اللحمة الثالثة: تُدخل في نفس نظام اللحمة، ولا توجد «لحمة وبر» منفصلة في التيري السدائي.',4:'الضربة الكاملة للّحمة الثالثة تدفع مجموعة اللحمات الثلاث إلى خط القماش. تسمح الزيادة في طول سداء الوبر بتكون الحلقة.'};el('terryText').textContent=labels[step]+ ' رسم هندسي مبسط لا يحدد شدًا أو مسافة فعلية.'}
function fixOldPresets(){const preset=el('preset'),n=el('gridn');if(preset&&n){const oldReset=el('reset');const orig=oldReset.onclick;oldReset.onclick=()=>{let size=Number(n.value)||8;if(preset.value==='twill'){if(size%4!==0){size=8;n.value=8}matrix=Array.from({length:size},(_,j)=>Array.from({length:size},(_,i)=>Number(mod(i-j,4)<2)));refresh();return}if(preset.value==='satin'){size=5;n.value=5;matrix=Array.from({length:5},(_,j)=>Array.from({length:5},(_,i)=>Number(i===mod(j*2,5))));refresh();return}orig()};preset.onchange=()=>{if(preset.value==='satin')n.value=5;else if(preset.value==='twill')n.value=8}}
const banner=document.createElement('p');banner.className='lab25-small';banner.textContent='تنبيه: مبرد 2/2 يتكرر في دورات من 4 فتل ولحمات. الأطلس هنا يُعرض بتكرار خماسي صالح، ولا يُعمّم على قياسات أخرى دون اختبار القاسم المشترك.';el('editor').append(banner)}
function init(){if(!Array.isArray(models)||models.length===0){alert('تعذر تحميل بيانات نماذج الكتاب');return}if(goodModelIds.length!==models.length){console.error('Failed matrix verification',models.filter(m=>!matrixCheck(m)));el('lab25-model-detail').textContent='خطأ في بيانات المصفوفة. لم يتم اعتماد الأطلس.';return}setOptions(el('lab25-loom-model'),currentId);setOptions(el('lab25-3d-model'),currentId);setOptions(el('lab25-quiz-model'),currentId);setOptions(el('lab25-compare-a'),'honeycomb');setOptions(el('lab25-compare-b'),'bedford');el('lab25-search').oninput=showModelList;el('lab25-group').onchange=showModelList;document.querySelectorAll('[data-lab25-open]').forEach(b=>b.onclick=()=>go(b.dataset.lab25Open));document.querySelectorAll('.lab25-dynamic-card').forEach(b=>b.onclick=()=>go(b.dataset.go));showModelList();showCurrent();wireDownloads();
 document.querySelectorAll('[data-loom-phase]').forEach(b=>b.onclick=()=>{loomPhase=Number(b.dataset.loomPhase);stopLoom();drawLoom()});el('lab25-loom-prev').onclick=()=>loomAdvance(-1);el('lab25-loom-next').onclick=()=>loomAdvance(1);el('lab25-loom-play').onclick=startLoom;el('lab25-loom-model').onchange=()=>{loomAt=0;loomPhase=0;stopLoom();drawLoom()};el('lab25-loom-speed').onchange=()=>{if(loomTimer!==null){stopLoom();startLoom()}};drawLoom();
const c=el('lab25-3d-canvas');c.addEventListener('pointerdown',e=>{drag3d={x:e.clientX,y:e.clientY};c.setPointerCapture(e.pointerId)});c.addEventListener('pointermove',e=>{if(!drag3d)return;angleYaw+=(e.clientX-drag3d.x)/160;anglePitch=Math.min(1.55,Math.max(-1.55,anglePitch+(e.clientY-drag3d.y)/170));drag3d={x:e.clientX,y:e.clientY};draw3D()});c.addEventListener('pointerup',()=>drag3d=null);c.addEventListener('pointercancel',()=>drag3d=null);el('lab25-3d-zoom').oninput=draw3D;el('lab25-3d-warp').onchange=draw3D;el('lab25-3d-weft').onchange=draw3D;el('lab25-3d-model').onchange=draw3D;el('lab25-3d-reset').onclick=()=>{angleYaw=-.54;anglePitch=.82;el('lab25-3d-zoom').value=105;draw3D()};draw3D();
el('lab25-quiz-new').onclick=newQuestion;el('lab25-quiz-model').onchange=newQuestion;el('lab25-quiz-reset').onclick=()=>{quizCount=quizCorrect=0;el('lab25-quiz-count').textContent='0';el('lab25-quiz-correct').textContent='0';newQuestion()};newQuestion();el('lab25-compare-run').onclick=compareModel;el('lab25-compare-csv').onclick=()=>downloadText('weave-comparison.csv',compareLast,'text/csv');compareModel();for(let id of ['lab25-color-family','lab25-warp-seq','lab25-weft-seq','lab25-c1','lab25-c2'])el(id).oninput=colorMatrix;el('lab25-color-png').onclick=saveColorPNG;colorMatrix();showPhotos();fixOldPresets();
if(el('terryStep')){el('terryStep').oninput=updateTerryCorrected;el('terryLoop').oninput=updateTerryCorrected;el('terryPrev').onclick=()=>{el('terryStep').value=Math.max(1,Number(el('terryStep').value)-1);updateTerryCorrected()};el('terryNext').onclick=()=>{el('terryStep').value=Math.min(4,Number(el('terryStep').value)+1);updateTerryCorrected()};updateTerryCorrected();}
console.info('Textile lab v3 ready:',models.length,'models, all W=PD verified');}
init();
})();
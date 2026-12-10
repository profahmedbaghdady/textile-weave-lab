/* Colour-and-weave engineering worksheet v4.
 * Geometry: x = warp end from left, y = weft pick counted from bottom.
 * W[y][x] = 1 if warp appears on face, 0 if weft appears on face.
 * This models idealized color at intersections, not physical reflectance.
 */
(function(root, factory){
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root && typeof root.document !== 'undefined') { root.ColorWeaveV4 = api; api.init(root.document); }
})(typeof window !== 'undefined' ? window : null, function(){
 'use strict';
 const structures={
  plain:{label:'سادة 1/1',rx:2,ry:2},
  twill:{label:'مبرد 2/2',rx:4,ry:4},
  hopsack:{label:'سلة 2×2',rx:4,ry:4},
  'satin5-warp':{label:'أطلس سدائي 5 (M=2)',rx:5,ry:5},
  'satin5-weft':{label:'أطلس لحمي 5 (M=2)',rx:5,ry:5},
  'satin8-warp':{label:'أطلس سدائي 8 (M=3)',rx:8,ry:8},
  'satin8-weft':{label:'أطلس لحمي 8 (M=3)',rx:8,ry:8},
  'satin5-check':{label:'مربعات بتبادل الوجه الأطلسي (مركب)',rx:20,ry:20},
 };
 const presets={
  houndstooth:{name:'رجل الغراب التقليدي',family:'twill',warp:'AAAABBBB',weft:'AAAABBBB',explain:'مبرد 2/2 مع أربع فتل داكنة وأربع فاتحة، والتتابع ذاته في اللحمة. دورة مركبة 8×8.'},
  hairlineVertical:{name:'الخطوط الشعرية الطولية',family:'plain',warp:'AB',weft:'BA',explain:'سادة 1/1، تعاقب اللونين في السداء واللحمة مع اختلاف الطور: خطوط دقيقة طولية.'},
  hairlineHorizontal:{name:'الخطوط الشعرية العرضية',family:'plain',warp:'AB',weft:'AB',explain:'سادة 1/1 وتعاقب اللونين بالطور نفسه: خطوط دقيقة عرضية.'},
  warpStripe:{name:'تقليمة طولية سميكة',family:'plain',warp:'AAAAAABB',weft:'A',explain:'تغيير ألوان السداء فقط، واللحمة بلون أساس. الخطوط طولية ومتقطعة بدقة التعاشق.'},
  weftStripe:{name:'تقليمة عرضية سميكة',family:'plain',warp:'A',weft:'AAAAAABB',explain:'تغيير ألوان اللحمة فقط، والسداء بلون أساس. الخطوط عرضية ومتقطعة بدقة التعاشق.'},
  pinstripe:{name:'تقليمة رفيعة (Pinstripe)',family:'plain',warp:'AAAAAAAB',weft:'A',explain:'خيط مختلف اللون بين سبع فتل من لون الأرضية، على سداء سادة.'},
  gingham:{name:'كاروه جنجهام',family:'plain',warp:'AAAABBBB',weft:'AAAABBBB',explain:'خطوط لونية متقاطعة بنسيج سادة. عرض الكتل أربعة خيوط لكل لون.'},
  windowpane:{name:'كاروه شبكي رفيع',family:'plain',warp:'AAAAAAAAB',weft:'AAAAAAAAB',explain:'خيط متباين واحد كل تسعة خيوط في السداء واللحمة لإنشاء شبكة رفيعة.'},
  plaid:{name:'كاروه متعدد الألوان',family:'twill',warp:'AAAAAABBC',weft:'AAAAAABBC',explain:'مبرد 2/2 مع ثلاثة ألوان في السداء واللحمة؛ نموذج زخرفي تعليمي وليس تعريفًا لترتان مسجل.'},
  'satin-warp-stripe':{name:'تقليمات أطلس سدائي',family:'satin5-warp',warp:'AAAAAABB',weft:'B',explain:'أطلس سدائي 5؛ السداء يغطي معظم وجه القماش، لذا يبرز تتابع ألوان السداء.'},
  'sateen-weft-stripe':{name:'تقليمات أطلس لحمي',family:'satin5-weft',warp:'B',weft:'AAAAAABB',explain:'أطلس لحمي 5؛ اللحمة تغطي معظم وجه القماش، لذا يبرز تتابع ألوان اللحمة.'},
  'satin-surface-check':{name:'كاروه بتبادل الوجه الأطلسي',family:'satin5-check',warp:'A',weft:'B',explain:'انتقال موضعي بين سيادة السداء وسيادة اللحمة كل عشرة خيوط في الاتجاهين. هذا تركيب مركب، لا أطلس منتظم واحد.'},
  custom:{name:'تصميم مخصص',family:'plain',warp:'AAAABBBB',weft:'AAAABBBB',explain:'حدد التركيب والتتابعات اللونية يدويًا. كل رمز A/B/C يمثل لون خيط.'},
 };
 const mod=(x,n)=>((x%n)+n)%n;
 const gcd=(a,b)=>{while(b){const t=a%b;a=b;b=t}return a};
 const lcm=(a,b)=>a/gcd(a,b)*b;
 const parseSequence=(value)=>{
   const s=String(value||'').replace(/[\s,;|/\\-]/g,'').toUpperCase();
   if(s.length<1||s.length>64||!/^[ABC]+$/.test(s))throw new Error('تتابع اللون يجب أن يكون من A وB وC فقط، بطول 1 إلى 64 خيطًا.');
   return s;
 };
 function warpAbove(f,x,y){
   if(!structures[f])throw Error('نوع التركيب غير معروف');
   if(f==='plain')return mod(x+y,2)===0;
   if(f==='twill')return mod(x-y,4)<2;
   if(f==='hopsack')return mod(Math.floor(x/2)+Math.floor(y/2),2)===0;
   if(f==='satin5-warp'||f==='satin5-weft'||f==='satin8-warp'||f==='satin8-weft'){
     const R=f.includes('5')?5:8,M=R===5?2:3,point=mod(x,R)===mod(M*y,R);
     return f.endsWith('warp')?!point:point;
   }
   if(f==='satin5-check'){
     const point=x%5===mod(2*(y%5),5);
     const warpFace=mod(Math.floor(x/10)+Math.floor(y/10),2)===0;
     return warpFace?!point:point;
   }
   throw Error('unsupported structure');
 }
 function produce(options){
   const {family='plain',n=24,colors={A:'#183e64',B:'#f2ead9',C:'#bd6c39'}}=options||{};
   const warp=parseSequence(options.warp),weft=parseSequence(options.weft);
   if(!Number.isInteger(n)||n<8||n>48)throw Error('العدد المعروض يجب أن يكون بين 8 و48');
   const structure=structures[family];if(!structure)throw Error('تركيب غير موجود');
   const rows=[],upRows=[],visibleSymbols=[];let warpVisible=0;
   for(let y=0;y<n;y++){
     const row=[],upRow=[],symRow=[];
     for(let x=0;x<n;x++){
       const up=warpAbove(family,x,y),symbol=up?warp[x%warp.length]:weft[y%weft.length];
       row.push(colors[symbol]);upRow.push(up?1:0);symRow.push(symbol);warpVisible+=up?1:0;
     }
     rows.push(row);upRows.push(upRow);visibleSymbols.push(symRow);
   }
   return {family,warp,weft,n,colors,rows,upRows,visibleSymbols,warpVisible,weftVisible:n*n-warpVisible,
      combinedRepeatX:lcm(structure.rx,warp.length),combinedRepeatY:lcm(structure.ry,weft.length),
      structureRepeatX:structure.rx,structureRepeatY:structure.ry,
      explanation:'مظهر لوني متوقع عند التقاطعات فقط، مع افتراض خيوط متساوية السمك وكثافة مستقرة. ولا يقيس اللمعان أو الانسدال أو خواص القماش.'};
 }
 function init(doc){
   const target=doc.getElementById('lab25-color-grid');if(!target)return;
   const $=id=>doc.getElementById(id);
   const preset=$('cw-preset'),family=$('lab25-color-family'),warpin=$('cw-warp-pattern'),weftin=$('cw-weft-pattern'),size=$('cw-size');
   const results=$('lab25-color-info'),structureGrid=$('cw-structure-grid'),warpStrip=$('cw-warp-strip'),weftStrip=$('cw-weft-strip');
   const status=$('cw-status'),cellReadout=$('cw-cell-readout');
   let result=null;
   function setSelected(name){const p=presets[name];if(!p)return;family.value=p.family;warpin.value=p.warp;weftin.value=p.weft;draw()}
   function colors(){return {A:$('lab25-c1').value,B:$('lab25-c2').value,C:$('cw-c3').value}}
   function strip(node,sequence){node.innerHTML='';node.style.gridTemplateColumns=`repeat(${Math.min(sequence.length,24)},minmax(0,1fr))`;
     const palette=colors();for(let i=0;i<sequence.length;i++){const c=doc.createElement('span');c.style.backgroundColor=palette[sequence[i]];c.title=`${i+1}: ${sequence[i]}`;c.textContent='';node.appendChild(c)} }
   function cellInfo(x,y){if(!result)return;const val=result.upRows[y][x],src=val?'السداء':'اللحمة',sym=val?result.warp[x%result.warp.length]:result.weft[y%result.weft.length];cellReadout.textContent=`فتلة ${x+1}، لحمة ${y+1}: ${src} أعلى، اللون ${sym}، W=${val}.`;}
   function draw(){try{
     result=produce({family:family.value,warp:warpin.value,weft:weftin.value,n:Number(size.value),colors:colors()});
     target.innerHTML='';structureGrid.innerHTML='';const n=result.n;
     target.style.gridTemplateColumns=`repeat(${n}, minmax(0,1fr))`;
     structureGrid.style.gridTemplateColumns=`repeat(${n}, minmax(0,1fr))`;
     const fragment=doc.createDocumentFragment(),structureFragment=doc.createDocumentFragment();
     for(let y=n-1;y>=0;y--)for(let x=0;x<n;x++){
       const cell=doc.createElement('button');cell.type='button';cell.className='cw-cell';cell.style.backgroundColor=result.rows[y][x];cell.title=`فتلة ${x+1}، لحمة ${y+1}`;cell.setAttribute('aria-label',cell.title);cell.onclick=()=>cellInfo(x,y);fragment.appendChild(cell);
       const frame=doc.createElement('span');frame.className='cw-cell cw-structure-bit';frame.style.backgroundColor=result.upRows[y][x]?'#1e5975':'#edf1f4';frame.title=result.upRows[y][x]?'سداء أعلى':'لحمة أعلى';structureFragment.appendChild(frame);
     }
     target.appendChild(fragment);structureGrid.appendChild(structureFragment);
     strip(warpStrip,result.warp);strip(weftStrip,result.weft);
     const p=presets[preset.value],info=p?`<p>${p.explain}</p>`:'';
     const formatPercent=v=>(100*v/(n*n)).toFixed(1);
     results.innerHTML=`<strong>دورة تصميم صالحة: ${result.combinedRepeatX} فتلة × ${result.combinedRepeatY} لحمة</strong><p class="mini">المضاعف المشترك الأصغر للتكرار البنائي واللوني؛ وقد تكون أصغر دورة مرئية أقصر بسبب تطابق الألوان.</p>${n<Math.max(result.combinedRepeatX,result.combinedRepeatY)?'<p class="note">تنبيه: مساحة العرض أصغر من دورة التصميم الكاملة، فاختر شبكة أكبر لرؤية جميع عناصرها.</p>':''}<p>السداء ظاهر في ${formatPercent(result.warpVisible)}٪ من الخلايا المعروضة، واللحمة في ${formatPercent(result.weftVisible)}٪.</p>${info}<p>${result.explanation}</p>`;
     status.className='note good';status.textContent='نتيجة مصفوفية جاهزة. اقرأ خلية معينة بالنقر عليها.';
     window.__lab25ColorRows=result.rows.slice().reverse();cellInfo(0,0);
   }catch(e){result=null;target.innerHTML='';structureGrid.innerHTML='';status.className='note error';status.textContent=e.message;results.textContent='عدّل التتابعات اللونية ثم أعد الحساب.'}}
   function download(name,blob){const u=URL.createObjectURL(blob),a=doc.createElement('a');a.href=u;a.download=name;doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
   function exportPNG(){if(!result)return;const n=result.n,scale=24,c=doc.createElement('canvas');c.width=c.height=n*scale;const g=c.getContext('2d');for(let y=0;y<n;y++)for(let x=0;x<n;x++){g.fillStyle=result.rows[y][x];g.fillRect(x*scale,(n-y-1)*scale,scale,scale)}c.toBlob(b=>{if(b)download('color-and-weave-v4.png',b)},'image/png')}
   function exportSVG(){if(!result)return;const n=result.n,wh=n*24;let rects=[];for(let y=0;y<n;y++)for(let x=0;x<n;x++)rects.push(`<rect x="${x*24}" y="${(n-1-y)*24}" width="24" height="24" fill="${result.rows[y][x]}"/>`);const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wh} ${wh}">${rects.join('')}</svg>`;download('color-and-weave-v4.svg',new Blob([svg],{type:'image/svg+xml;charset=utf-8'}))}
   function exportCSV(){if(!result)return;const head='weft/warp,'+Array.from({length:result.n},(_,i)=>i+1).join(',');const data=result.visibleSymbols.map((row,y)=>[y+1,...row].join(','));const csv='\ufeff'+[head,...data].join('\r\n');download('color-and-weave-v4.csv',new Blob([csv],{type:'text/csv;charset=utf-8'}))}
   if(!preset||!warpin||!weftin||!structureGrid){return}
   preset.onchange=()=>{if(preset.value!=='custom')setSelected(preset.value);else draw()};
   family.onchange=()=>{preset.value='custom';draw()};
   for(const input of [warpin,weftin])input.oninput=()=>{preset.value='custom';draw()};
   for(const input of [size,$('lab25-c1'),$('lab25-c2'),$('cw-c3')])input.oninput=draw;
   $('lab25-color-png').onclick=exportPNG;$('cw-svg').onclick=exportSVG;$('cw-csv').onclick=exportCSV;
   $('cw-restore').onclick=()=>{preset.value='houndstooth';setSelected('houndstooth')};
   setSelected('houndstooth');
 }
 return {structures,presets,parseSequence,warpAbove,produce,init};
});
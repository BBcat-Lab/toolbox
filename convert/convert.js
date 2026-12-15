const $=s=>document.querySelector(s)
function add(parent,tag,text='',cls=''){
 const e=document.createElement(tag);e.textContent=text;e.className=cls;parent.append(e);return e
}
function btn(parent,text,fn,cls){let b=add(parent,'button',text,cls);b.onclick=fn;return b}
let state={stars:['公釐 mm','公尺 m','平方公尺 m²','坪','公斤 kg','磅 lb','攝氏 °C','華氏 °F','大卡 kcal','千焦耳 kJ'],history:[],digits:4}
let offline=false
try{Object.assign(state,JSON.parse(localStorage.getItem('bbcat.convert.v1')))}catch{offline=true}
function save(){try{localStorage.setItem('bbcat.convert.v1',JSON.stringify(state))}catch{offline=true}statusText()}
function statusText(){$('#storage').textContent=offline?'暫時無法儲存，請先複製重要紀錄。':'本機最近 50 筆 · 收藏另外保留'}
let toastTimer
function notify(msg){$('#toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',1800)}
async function copy(text){
 if(!text)return notify('請先輸入數值')
 try{await navigator.clipboard.writeText(text);notify('已複製')}catch{prompt('請手動複製',text)}
}
function fmt(v){
 if(!Number.isFinite(v))throw Error()
 if(v===0)return '0'
 const n=Number(v.toFixed(state.digits))
 return n===0&&Math.abs(v)<.0001?v.toExponential(state.digits):String(n)
}
const common='★ 常用', groups=[common,...Object.keys(units),'建築']
let page=common,only=false,drafts={},timers={},serial=0
function record(g,d,text){
 clearTimeout(timers[g])
 if(!text)return
 let entry={g,d:{...d},text,time:Date.now()}
 timers[g]=setTimeout(()=>{
  let h=state.history
  if(h[0]?.text===text&&h[0].g===g)return
  h.unshift(entry);let count=0
  state.history=h.filter(x=>x.name||++count<=50);save();logs()
 },2000)
}
function logs(){
 let box=$('#log');box.replaceChildren()
 for(const x of state.history){
  if(only&&!x.name)continue
  const a=add(box,'article')
  add(a,'small',(x.name?'★ '+x.name+' · ':'')+x.g+' · '+new Date(x.time).toLocaleString('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))
  add(a,'div',x.text)
  btn(a,'帶回',()=>{clearTimeout(timers[x.g]);drafts[x.g]={...x.d};page=units[x.g]?x.g:x.g==='實際攝取熱量'?'熱量':x.g==='英呎＋英吋'?'長度':'建築';render();document.getElementById(x.g).scrollIntoView({block:'center'})})
  btn(a,'複製',()=>copy(x.text))
  btn(a,x.name?'取消收藏':'收藏',()=>{if(x.name)delete x.name;else{let n=prompt('替算式取個名字',x.g);if(!n?.trim())return;x.name=n.trim()}let k=0;state.history=state.history.filter(y=>y.name||++k<=50);save();logs()})
  btn(a,'刪除',()=>{if(confirm('刪除這筆紀錄？')){state.history=state.history.filter(y=>y!==x);save();logs()}})
 }
 if(!box.children.length)add(box,'p',only?'還沒有收藏的算式。':'試試在公釐欄輸入 3500+1200+850，兩秒後就會出現在這裡。')
}
const keys=document.createElement('div');keys.className='keys'
let current
for(let key of ['+','−','×','÷','(',')','%','⌫']){
 let b=btn(keys,key,()=>{
  let e=current,a=e.selectionStart,z=e.selectionEnd
  if(key==='⌫'&&a===z)a=Math.max(0,a-1)
  e.setRangeText(key==='⌫'?'':key,a,z,'end');e.focus();e.oninput()
 })
 b.onmousedown=e=>e.preventDefault()
}
function draw(g){
 const normal=units[g],all=normal?Object.keys(normal):extra[g]
 let names=page===common?all.filter(n=>state.stars.includes(n)):all
 if(!names.length)return
 const box=add($('#fields'),'div');box.id=g
 add(box,'h2',g)
 const d=drafts[g]??={},inputs={}
 if(g==='實際攝取熱量'){
  let s=add(box,'select');s.setAttribute('aria-label','食品標示單位')
  for(let t of ['kJ','kcal'])add(s,'option',t)
  s.value=d.unit||'kJ';s.onchange=()=>{d.unit=s.value;update(true)}
  d['標示基準 g']??='100'
 }
 if(g==='比例尺')d[all[0]]??='100'
 if(g==='長度')add(box,'small','公分欄也可輸入 5\'3"。')
 if(g==='坡度')add(box,'small','輸入正坡度，例如 10 代表 10%。')
 for(let n of names){
  let row=add(box,'div','','row'),label=add(row,'label',n)
  const e=inputs[n]=add(row,'input');e.id='n'+serial++;e.inputMode='decimal';label.htmlFor=e.id;e.placeholder='—'
  e.onfocus=()=>{current=e;row.after(keys)};e.onkeydown=ev=>{if(ev.key==="Enter"){e.blur();keys.remove()}}
  e.oninput=()=>{
   if(normal){d.src=n;d.raw=e.value}
   else{d[n]=e.value;if(g==='坡度'||g==='比例尺'&&n!==all[0])d.src=n}
   update(true)
  }
  let c=btn(row,'複製',()=>copy(e.dataset.result));c.title='複製'+n+'的數值'
  if(normal){
   let b=btn(row,state.stars.includes(n)?'★':'☆',()=>{
    state.stars=state.stars.includes(n)?state.stars.filter(v=>v!==n):[...state.stars,n];save();render()
   },'star');b.setAttribute('aria-label','切換收藏 '+n)
  }
 }
 let out=add(box,'output')
 function update(changed){
  if(changed)clearTimeout(timers[g])
  out.textContent=''
  const linked=g==='坡度'||g==='比例尺'
  for(let n of names){
   let e=inputs[n];e.dataset.result=''
   let v=normal?(d.src===n?d.raw:''):linked&&d.src!==n&&!(g==='比例尺'&&n===all[0])?'':d[n]
   if(e.value!==(v||''))e.value=v||''
  }
  function fill(n,num){let e=inputs[n];if(e){e.dataset.result=fmt(num);if(n!==d.src)e.value=fmt(num)}}
  let text=''
  try{
   if(normal){
    if(!d.raw?.trim())return
    let mixed=g==='長度'&&d.raw.match(/^\s*(\d+)['′]\s*([\d.]+)["″]?\s*$/)
    let v=mixed?convert(g,'英吋 in',+mixed[1]*12+Number(mixed[2]),d.src):calc(d.raw)
    if(g==='溫度'&&convert(g,d.src,v,'克耳文 K')< -1e-10)throw Error()
    for(let n of names)fill(n,convert(g,d.src,v,n))
    const preferred={'公釐 mm':'公尺 m','公分 cm':'公尺 m','磅 lb':'公斤 kg','公斤 kg':'磅 lb','公尺 m':'公釐 mm','公升 L':'毫升 mL'}
    const target=preferred[d.src]||names.find(n=>n!==d.src)||all.find(n=>n!==d.src)
    text=(mixed?d.raw:d.raw+' '+d.src)+' = '+fmt(convert(g,d.src,v,target))+' '+target
    out.textContent='輸入值合計　'+fmt(v)+' '+d.src
   }else{
    const [a,b,c]=all
    function read(n){let v=calc(d[n]);if(v<0)throw Error();inputs[n].dataset.result=fmt(v);return v}
    if(linked){
     if(!d[d.src])return
     let v=read(d.src)
     if(g==='坡度'){
      if(!v||d.src===b&&v>=90)throw Error()
      let r=d.src===a?v/100:d.src===b?Math.tan(v*Math.PI/180):1/v
      fill(a,r*100);fill(b,Math.atan(r)*180/Math.PI);fill(c,1/r)
     }else{
      let scale=read(a);if(!scale)throw Error()
      if(d.src===b)fill(c,v*scale/1000);else fill(b,v*1000/scale)
     }
     text=all.map(n=>n+' '+inputs[n].value).join(' · ')
    }else{
     if(g==='英呎＋英吋'){if(!d[a]&&!d[b])return}
     else if(all.some(n=>!d[n]))return
     let x=d[a]?read(a):0,y=d[b]?read(b):0
     if(g==='英呎＋英吋')text=(d[a]||0)+' ft + '+(d[b]||0)+' in = '+fmt((12*x+y)*2.54)+' cm'
     if(g==='矩形面積')text='('+d[a]+') × ('+d[b]+') = '+fmt(x*y)+' m² = '+fmt(x*y*.3025)+' 坪'
     if(g==='直角三角形')text='底 '+d[a]+' m、高 '+d[b]+' m → 斜邊 '+fmt(Math.hypot(x,y))+' m'
     if(c){let z=read(c);if(!y)throw Error();text='('+d[a]+') '+(d.unit||'kJ')+' × ('+d[c]+') ÷ ('+d[b]+') = '+fmt(x*z/y/(d.unit==='kcal'?1:4.184))+' kcal'}
    }
    out.textContent=text
    btn(out,'複製',()=>copy(text))
   }
   if(changed)record(g,d,text)
  }catch{out.textContent='請確認算式是否完整、數值是否在範圍內，除數不能為 0。'}
 }
 update(false)
}
function render(){
 $('nav').replaceChildren();$('#fields').replaceChildren()
 for(let g of groups)btn($('nav'),g,()=>{page=g;render()},page===g?'active':'')
 let list=page===common?Object.keys(units):page==='建築'?Object.keys(extra).slice(2):[page]
 if(page==='熱量')list.unshift('實際攝取熱量')
 if(page==='長度')list.push('英呎＋英吋')
 list.forEach(draw)
 if(!$('#fields').children.length)add($('#fields'),'p','到分類中點選 ☆ 加入常用單位。')
}
for(let i=0;i<=8;i++)add($('#digits'),'option',String(i))
$('#digits').value=state.digits
$('#digits').onchange=e=>{state.digits=+e.target.value;save();render()}
$('#clear').onclick=()=>{Object.values(timers).forEach(clearTimeout);drafts={};render();notify('已清空所有分類的輸入')}
$('#saved').onclick=e=>{only=!only;e.target.textContent=only?'顯示全部':'☆ 只看收藏';logs()}
statusText();render();logs()

import { ATLAS,CLIPS,REST,idlePose,walkPose,sampleClip,blendPose,paintFighter,WALK_SPEED } from './animation-rig.js';
const $=s=>document.querySelector(s);
const canvas=$('#preview'),ctx=canvas.getContext('2d'),image=new Image(),bg=new Image();
const buttons=[...document.querySelectorAll('[data-action]')];
const sequence=['idle','walk','punch','kick','guard','dodge','hit'];
const demoDurations={idle:1.05,walk:1.8,punch:.98,kick:1.45,guard:1.1,dodge:1.05,hit:1.05};
const labels={idle:'대기',walk:'이동',demo:'연속 시범',...Object.fromEntries(Object.entries(CLIPS).map(([k,v])=>[k,v.name]))};
let mode='idle',action='idle',elapsed=0,previous=REST,last=0,position=0,facing=1,paused=false,demoIndex=0,ready=false,displayPose=REST;
let width=800,height=450,dpr=1;const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(reduce)$('#speed').value='.5';
function size(){
  const r=canvas.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);
  dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
}
new ResizeObserver(size).observe(canvas);size();
const change=(next,dir)=>{
  if(dir)facing=dir;
  mode=next;action=next==='demo'?sequence[0]:next;demoIndex=0;elapsed=0;previous={...displayPose};
  for(const btn of buttons){const active=btn.dataset.action===mode;btn.classList.toggle('selected',active);btn.setAttribute('aria-pressed',String(active));}
  $('#current').textContent=labels[next];paused=false;updatePause();
};
function updatePause(){$('#pause').textContent=paused?'▶':'Ⅱ';$('#pause').setAttribute('aria-label',paused?'애니메이션 재생':'애니메이션 일시 정지');}
for(const btn of buttons)btn.addEventListener('click',()=>change(btn.dataset.action));
$('#pause').onclick=()=>{paused=!paused;updatePause();};
$('#reset').onclick=()=>{position=0;facing=1;change('idle');};
window.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||['INPUT','SELECT','BUTTON'].includes(e.target.tagName))return;
  const map={Digit1:'idle',ArrowLeft:'walk',ArrowRight:'walk',KeyS:'punch',KeyD:'kick',KeyW:'guard',KeyA:'dodge',KeyH:'hit',KeyV:'demo'};
  if(map[e.code]){e.preventDefault();change(map[e.code],e.code==='ArrowLeft'?-1:e.code==='ArrowRight'?1:undefined);}
  if(e.code==='Space'){e.preventDefault();paused=!paused;updatePause();}
});
function transition(next){previous={...displayPose};action=next;elapsed=0;$('#current').textContent=mode==='demo'?('연속 시범 · '+labels[next]):labels[next];}
function tick(dt){
  elapsed+=dt;
  if(action==='walk'){
    const scale=Math.min(height/455,width/520);
    const limit=Math.max(0,width/(2*scale)-190);
    position+=facing*WALK_SPEED*dt;
    if(Math.abs(position)>limit){position=Math.sign(position)*limit;facing=position>0?-1:1;}
  }
  if(mode==='demo' && elapsed>=demoDurations[action]){
    demoIndex++;
    if(demoIndex>=sequence.length&&!$('#repeat').checked){change('idle');return;}
    if(demoIndex>=sequence.length)demoIndex=0;
    transition(sequence[demoIndex]);
  }else if(mode!=='demo'&&CLIPS[action]&&!CLIPS[action].hold&&elapsed>=CLIPS[action].duration+.24){
    if($('#repeat').checked)transition(action);else change('idle');
  }
  let target;
  if(action==='idle')target=idlePose(elapsed);
  else if(action==='walk')target=walkPose(elapsed);
  else target=sampleClip(action,elapsed);
  if(action==='guard'&&elapsed>.64){
    const b=Math.sin(elapsed*2.6);target={...target,hipY:target.hipY+b,head:target.head+.6*b,hair:target.hair+1.5*b};
  }
  // Blend from the current pose into the next clip. Rapid interactions do
  // not cause the limbs to jump abruptly back to the rest state.
  const t=Math.min(1,elapsed/.10);displayPose=blendPose(previous,target,t*t*(3-2*t));
}
function backdrop(){
  ctx.fillStyle='#131e34';ctx.fillRect(0,0,width,height);
  if(bg.complete&&bg.naturalWidth){
    const k=Math.max(width/bg.naturalWidth,height*.75/bg.naturalHeight);
    const w=bg.naturalWidth*k,h=bg.naturalHeight*k;
    ctx.drawImage(bg,(width-w)/2,Math.min(0,(height*.74-h)/2),w,h);
  }
  const floor=height*.62,ground=ctx.createLinearGradient(0,floor,0,height);
  ground.addColorStop(0,'#344761');ground.addColorStop(1,'#142037');
  ctx.fillStyle=ground;ctx.fillRect(0,floor,width,height-floor);
  ctx.strokeStyle='#68809a55';ctx.lineWidth=1;
  for(let i=-6;i<=6;i++){
    ctx.beginPath();ctx.moveTo(width/2+i*width*.065,floor);ctx.lineTo(width/2+i*width*.23,height);ctx.stroke();
  }
  for(let i=0;i<4;i++){const y=floor+(height-floor)*(i/3)**1.7;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(width,y);ctx.stroke();}
  const line=height*.845;ctx.strokeStyle='#acb9d22c';ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(width/2,line,width*.32,height*.073,0,0,Math.PI*2);ctx.stroke();
}
function render(){
  ctx.setTransform(dpr,0,0,dpr,0,0);
  backdrop();
  if(!ready)return;
  const scale=Math.min(height/455,width/520),ground=height*.845;
  paintFighter(ctx,image,displayPose,{x:width/2+position*scale,y:ground},scale,facing,$('#bones').checked);
}
function frame(now){
  const dt=last?Math.min(.05,(now-last)/1000):0;last=now;
  if(ready&&!paused)tick(dt*Number($('#speed').value));
  render();requestAnimationFrame(frame);
}
image.onload=()=>{ready=true;$('#loading').hidden=true;};image.onerror=()=>{$('#loading').textContent='캐릭터를 불러오지 못했습니다. 새로고침해 주세요.';};
bg.src='assets/seoul.webp';image.src=ATLAS;requestAnimationFrame(frame);

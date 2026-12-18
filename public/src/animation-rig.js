// Original 2D comic-art puppet: fixed-length joints, planted feet, continuous
// pose interpolation. The image atlas is painted art, never a 3D model.
export const ATLAS = 'assets/fighters/seoyun-rig.webp';
const RAD = Math.PI/180, TAU = Math.PI*2;
const clamp = (v,l,h)=>Math.max(l,Math.min(h,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const point=(x,y)=>({x,y});
const rotate=(p,a)=>point(p.x*Math.cos(a)-p.y*Math.sin(a),p.x*Math.sin(a)+p.y*Math.cos(a));
const plus=(a,b)=>point(a.x+b.x,a.y+b.y);

// Each pose uses the same art and proportions. The foot targets are relative
// to the world/root origin, not to the moving hip, so attacks do not slide.
export const REST = Object.freeze({
  hipX:0,hipY:-195,tilt:4,head:-3,
  farX:55,farY:-123,nearX:34,nearY:-89,
  backX:-71,backY:-30,frontX:69,frontY:-30,
  backAngle:0,frontAngle:0,hair:0,belt:0
});
const P=(p={})=>({...REST,...p});
export const CLIPS = Object.freeze({
  punch:{name:'지르기',duration:.76,frames:[
    [0,P()],[.12,P({hipX:-12,tilt:-5,nearX:13,nearY:-95,farY:-128,hair:-5,belt:-4})],
    [.24,P({hipX:15,hipY:-193,tilt:11,nearX:86,nearY:-87,farX:36,farY:-115,head:-8,hair:12,belt:8})],
    [.28,P({hipX:17,hipY:-193,tilt:11,nearX:86,nearY:-87,farX:37,farY:-115,head:-8,hair:14,belt:11})],
    [.45,P({hipX:5,tilt:5,nearX:53,nearY:-99,farY:-121,hair:-5,belt:-4})],[.76,P()]]},
  kick:{name:'옆차기',duration:1.22,frames:[
    [0,P()],[.16,P({hipX:-29,hipY:-179,tilt:-7,nearX:42,nearY:-110,frontX:45,frontY:-33,frontAngle:-8,hair:-5})],
    [.38,P({hipX:-41,hipY:-188,tilt:-12,nearX:39,nearY:-117,farX:50,farY:-122,frontX:31,frontY:-151,frontAngle:24,hair:12,belt:8})],
    [.53,P({hipX:-38,hipY:-188,tilt:-17,nearX:42,nearY:-120,farX:53,farY:-130,frontX:155,frontY:-217,frontAngle:-6,hair:20,belt:20})],
    [.64,P({hipX:-38,hipY:-188,tilt:-16,nearX:42,nearY:-120,farX:53,farY:-130,frontX:155,frontY:-215,frontAngle:-6,hair:18,belt:15})],
    [.86,P({hipX:-40,hipY:-179,tilt:-9,nearX:33,nearY:-110,frontX:30,frontY:-145,frontAngle:20,hair:-8,belt:-5})],
    [1.05,P({hipX:-16,hipY:-175,tilt:4,frontX:64,frontY:-36,frontAngle:3,hair:-4})],[1.22,P()]]},
  guard:{name:'막기',duration:.64,hold:true,frames:[
    [0,P()],[.28,P({hipY:-179,hipX:-7,tilt:6,head:5,farX:52,farY:-145,nearX:37,nearY:-137,hair:4})],
    [.64,P({hipY:-179,hipX:-7,tilt:6,head:5,farX:52,farY:-145,nearX:37,nearY:-137,hair:4})]]},
  dodge:{name:'회피',duration:.84,frames:[
    [0,P()],[.19,P({hipX:-27,hipY:-157,tilt:-12,head:8,farX:57,farY:-115,nearX:29,nearY:-99,hair:16,belt:6})],
    [.38,P({hipX:-34,hipY:-154,tilt:-15,head:9,farX:58,farY:-113,nearX:28,nearY:-100,hair:17,belt:9})],
    [.63,P({hipX:-10,hipY:-175,tilt:1,nearX:35,nearY:-118,hair:-8,belt:-4})],[.84,P()]]},
  hit:{name:'피격',duration:.76,frames:[
    [0,P()],[.12,P({hipX:-19,hipY:-180,tilt:-20,head:-14,farX:68,farY:-56,nearX:-10,nearY:-52,hair:26,belt:12})],
    [.27,P({hipX:-26,hipY:-172,tilt:-17,head:-9,farX:66,farY:-62,nearX:1,nearY:-60,hair:19,belt:9})],
    [.48,P({hipX:-11,hipY:-175,tilt:-2,farX:38,farY:-113,nearX:30,nearY:-93,hair:-7,belt:-4})],[.76,P()]]},
});

export function blendPose(a,b,t) {
  t=clamp(t,0,1);
  return Object.fromEntries(Object.keys(REST).map(k=>[k,lerp(a[k],b[k],t)]));
}
export function sampleClip(name,t) {
  const clip=CLIPS[name];
  if(!clip) return idlePose(t);
  const frames=clip.frames;
  const time=clamp(t,0,clip.duration);
  let i=1; while(i<frames.length-1 && time>frames[i][0])i++;
  const [t0,a]=frames[i-1],[t1,b]=frames[i];
  return blendPose(a,b,smooth(clamp((time-t0)/(t1-t0),0,1)));
}
export function idlePose(t) {
  const breath=Math.sin(t*2.7), hair=Math.sin(t*2.7-.6);
  return P({hipY:REST.hipY+1.7*breath,tilt:REST.tilt+.7*breath,head:REST.head-.9*breath,
    nearY:REST.nearY+1.5*breath,farY:REST.farY+1.5*breath,hair:1.8*hair,belt:1.1*hair});
}

// Contact and swing alternate. At walkSpeed the stance foot exactly cancels
// the root's forward translation; the other foot follows a lifted arc.
export const WALK_PERIOD=.94, WALK_STANCE=.60, WALK_SPAN=94;
export const WALK_SPEED=WALK_SPAN/(WALK_PERIOD*WALK_STANCE);
export function walkPose(t) {
  const cycle=((t/WALK_PERIOD)%1+1)%1;
  function foot(phase) {
    const f=(cycle+phase)%1;
    if(f<WALK_STANCE) return {x:WALK_SPAN/2-WALK_SPAN*f/WALK_STANCE,y:-30,angle:0};
    const u=(f-WALK_STANCE)/(1-WALK_STANCE);
    return {x:-WALK_SPAN/2+WALK_SPAN*smooth(u),y:-30-25*Math.sin(Math.PI*u),angle:12*Math.sin(TAU*u)};
  }
  const back=foot(.5),front=foot(0),wave=Math.sin(TAU*cycle);
  return P({hipY:-192+2.5*Math.cos(2*TAU*cycle),tilt:7,head:-4,
    backX:back.x,backY:back.y,backAngle:back.angle,
    frontX:front.x,frontY:front.y,frontAngle:front.angle,
    farX:48+13*wave,farY:-109+7*wave,nearX:28-15*wave,nearY:-91-6*wave,
    hair:6*Math.sin(TAU*cycle-.8),belt:5*Math.sin(TAU*cycle-.5)});
}

// Two-link analytic IK. This produces a single continuous skeleton with
// constant bone lengths. The bend choice is explicit, not random each frame.
export function solveIK(a,target,l1,l2,bend) {
  let dx=target.x-a.x,dy=target.y-a.y;
  const actual=Math.hypot(dx,dy);
  if(actual<1e-5){dx=0;dy=1;}else{dx/=actual;dy/=actual;}
  const d=clamp(actual,Math.abs(l1-l2)+.01,l1+l2-.01);
  const along=(l1*l1-l2*l2+d*d)/(2*d);
  const off=Math.sqrt(Math.max(0,l1*l1-along*along))*bend;
  return {a,b:point(a.x+dx*along-dy*off,a.y+dy*along+dx*off),c:point(a.x+dx*d,a.y+dy*d)};
}
export function skeleton(p) {
  const root=point(p.hipX,p.hipY), tilt=p.tilt*RAD;
  const local=(x,y)=>plus(root,rotate(point(x,y),tilt));
  const rearHip=local(-18,3),leadHip=local(18,3);
  const shoulderFar=local(23,-90),shoulderNear=local(-33,-77);
  return {
    root,tilt,neck:local(1,-109),
    hips:[solveIK(rearHip,point(p.backX,p.backY),86,93,-1),
      solveIK(leadHip,point(p.frontX,p.frontY),86,93,-1)],
    arms:[solveIK(shoulderFar,local(p.farX,p.farY),51,48,1),
      solveIK(shoulderNear,local(p.nearX,p.nearY),51,48,1)]
  };
}

// Source rectangles and actual painted joint anchors (in atlas coordinates).
// All cutout placement is computed by affine transforms, not pose swaps.
const PARTS={
  head:[67,40,260,292],hair:[360,5,338,365],torso:[760,14,280,350],
  hips:[1094,80,332,266],arm:[60,365,219,340],fore:[452,366,172,341],
  glove:[790,442,210,220],belt:[1173,384,195,320],
  thigh:[66,713,252,373],shin:[425,715,221,362],foot:[733,783,305,264]
};
function imagePart(ctx,img,key,x,y,w,h,ax,ay,angle=0) {
  const r=PARTS[key];
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.drawImage(img,...r,-ax*w,-ay*h,w,h);ctx.restore();
}
function bone(ctx,img,key,a,b,sourceA,sourceB,cross) {
  const r=PARTS[key],dx=b.x-a.x,dy=b.y-a.y;
  const sx=sourceB.x-sourceA.x,sy=sourceB.y-sourceA.y;
  ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(dy,dx));
  ctx.scale(Math.hypot(dx,dy)/Math.hypot(sx,sy),cross);
  ctx.rotate(-Math.atan2(sy,sx));ctx.translate(-sourceA.x+r[0],-sourceA.y+r[1]);
  ctx.drawImage(img,...r,0,0,r[2],r[3]);ctx.restore();
}
function leg(ctx,img,l,angle,far) {
  ctx.save();if(far)ctx.filter='brightness(0.83) saturate(0.90)';
  imagePart(ctx,img,'foot',l.c.x,l.c.y,62,53,.30,.435,angle*RAD);
  bone(ctx,img,'shin',l.b,l.c,point(533,751),point(520,1034),.235);
  bone(ctx,img,'thigh',l.a,l.b,point(172,763),point(220,1021),.233);
  ctx.restore();
}
function arm(ctx,img,l,far) {
  ctx.save();if(far)ctx.filter='brightness(0.85) saturate(0.92)';
  // Draw the lower sleeve first; the rounded upper sleeve conceals its seam.
  bone(ctx,img,'fore',l.b,l.c,point(541,417),point(509,675),.218);
  bone(ctx,img,'arm',l.a,l.b,point(190,435),point(139,646),.249);
  // Hand follows the forearm with a small overlap at the cuff.
  const direction=Math.atan2(l.c.y-l.b.y,l.c.x-l.b.x);
  imagePart(ctx,img,'glove',l.c.x,l.c.y,36,39,.40,.20,direction-Math.PI/2-.19);
  ctx.restore();
}
export function paintFighter(ctx,img,p,position,scale=1,facing=1,showBones=false) {
  const s=skeleton(p);
  ctx.save();ctx.translate(position.x,position.y);ctx.scale(facing*scale,scale);
  // Shadows track physical foot contacts. No shadow follows a lifted leg.
  ctx.fillStyle='rgba(3,9,23,.32)';
  ctx.beginPath();ctx.ellipse(p.hipX,0,96,17,0,0,TAU);ctx.fill();
  for(const l of s.hips) {
    const lift=Math.max(0,-30-l.c.y);
    ctx.globalAlpha=clamp(1-lift/75,0,.8);
    ctx.beginPath();ctx.ellipse(l.c.x+10,0,32,7,0,0,TAU);ctx.fill();
  }
  ctx.globalAlpha=1;
  // Back arm/leg, ponytail, torso, front arm. Each joint overlaps its
  // neighbour; there is no detached layer during a strike or a dodge.
  leg(ctx,img,s.hips[0],p.backAngle,true);
  leg(ctx,img,s.hips[1],p.frontAngle,false);
  arm(ctx,img,s.arms[0],true);
  const headAngle=s.tilt+p.head*RAD;
  const hairAnchor=plus(s.neck,rotate(point(-25,-56),headAngle));
  imagePart(ctx,img,'hair',hairAnchor.x,hairAnchor.y,104,116,.85,.14,headAngle+p.hair*RAD);
  imagePart(ctx,img,'head',s.neck.x,s.neck.y+2,68,76,.40,.92,headAngle);
  imagePart(ctx,img,'torso',s.root.x,s.root.y,96,135,.51,.82,s.tilt);
  imagePart(ctx,img,'hips',s.root.x,s.root.y+1,97,72,.50,.12,s.tilt*.25+p.belt*RAD*.25);
  // The hips illustration already contains the tied ends; avoid duplicate belt.
  arm(ctx,img,s.arms[1],false);
  if(showBones){
    ctx.strokeStyle='#00e6ff';ctx.fillStyle='#fff';ctx.lineWidth=1.2;
    for(const l of [...s.hips,...s.arms]){
      ctx.beginPath();ctx.moveTo(l.a.x,l.a.y);ctx.lineTo(l.b.x,l.b.y);ctx.lineTo(l.c.x,l.c.y);ctx.stroke();
      for(const v of [l.a,l.b,l.c]){ctx.beginPath();ctx.arc(v.x,v.y,3,0,TAU);ctx.fill();}
    }
  }
  ctx.restore();
}

// Movable perspective camera and picking in a shared 3D world.
window.MPP_SPACE = function createSpace(canvas, systems, config) {
  const ctx = canvas.getContext('2d', {alpha:false});
  const TAU = 2 * Math.PI, {sin,cos,min,max,abs,hypot} = Math;
  const clamp = (v,a,b) => max(a,min(b,v));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let seed = 2401;
  const rnd = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  let W, H, unit, cx, cy, focal, yawC, yawS, pitchC, pitchS, raf, last = -100;
  let paused = motion.matches, dirty = true, clock = 0, tween, hover, pointer;
  let targets = [], boxes = [], satellites = [], route = [], routeIndex = 0;
  const origin = {x:0,y:0,z:0,id:'home',color:'#a5edff',name:'四象晶核',kind:'home'};
  let focus = origin, allowed = null;
  const cam = {x:0,y:0,z:0,yaw:0,pitch:0,d:1230};
  const coords = [[-263,-158,95,.26], [307,-170,-125,-.38], [-305,171,-104,-.28], [257,147,125,.28]];
  const nodes = new Map([[origin.id,origin]]);
  function put(p) {nodes.set(p.id,p);return p;}
  function orbital(g,r,a,h=0) {
    const X=r*cos(a), Y=r*sin(a)*.58-h*.815;
    return {x:g.x+X*cos(g.tilt)-Y*sin(g.tilt), y:g.y+Y*cos(g.tilt)+X*sin(g.tilt), z:g.z+r*sin(a)*.815+h*.58};
  }
  const suns=systems.map((s,i)=>{
    const [x,y,z,tilt]=coords[i];
    const g=put({x,y,z,tilt,color:s.color,id:'ch'+s.id,name:s.short+'星系',ch:s.id,kind:'core'});
    const edges=s.sections.length>22?[8,18,s.sections.length]:[Math.floor(s.sections.length*.42),s.sections.length];
    let start=0;
    g.bands=edges.map((end,j)=>{
      const r=edges.length===3?84+61*j:100+82*j;
      const points=s.sections.slice(start,end).map((sec,k)=>{
        const phase=TAU*(k+.13)/ (end-start)+j*1.7+i*.9;
        return put({...orbital(g,r,phase,(rnd()-.5)*34),id:sec.id,name:sec.name,kind:'section',color:s.color,ch:s.id,sec});
      });
      start=end;
      return {r,points};
    });
    g.dust=Array.from({length:470},(_,k)=>{
      const r=24+205*Math.pow(rnd(),.75), a=(k%3)*TAU/3-r*.018+(rnd()-.5)*1.3;
      return {...orbital(g,r,a,(rnd()-.5)*(44-r*.12)),l:rnd(),size:rnd()**3*1.3+.38};
    });
    return g;
  });
  const grains=Array.from({length:960},()=>({x:(rnd()-.5)*3000,y:(rnd()-.5)*2200,z:(rnd()-.5)*2900,l:rnd()}));
  const img=name=>{
    const im=new Image();im.onload=()=>dirty=true;im.src='assets/space/'+name+'.webp';return im;
  };
  const sky=img('sky'),spiral=img('spiral');
  for(const g of suns) g.image=img('core'+g.ch);
  const ready=i=>i.complete&&i.naturalWidth;
  function resize(){
    W=canvas.clientWidth;H=canvas.clientHeight;
    if(!W || !H) return;
    const ratio=min(devicePixelRatio*(canvas.getBoundingClientRect().width/W),2,2200/max(W,H));
    canvas.width=Math.round(W*ratio); canvas.height=Math.round(H*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    unit=min(W/1030,(H-100)/685); focal=unit*1230;
    cx=W*.5;cy=H*.5+5;
    dirty=true;
  }
  // Rotate world space around a movable pivot, then project down the camera's Z axis.
  function project(p){
    const x=p.x-cam.x,y=p.y-cam.y,z=p.z-cam.z;
    const Z=x*yawS+z*yawC;
    const depth=cam.d-(Z*pitchC+y*pitchS);
    if(depth<max(8,cam.d*.045))return null;
    const k=focal/depth;
    return {x:cx+(x*yawC-z*yawS)*k,y:cy+(y*pitchC-Z*pitchS)*k,k,depth};
  }
  const visible=(p,r=2)=>p&&p.x>=-r&&p.y>=-r&&p.x<=W+r&&p.y<=H+r;
  function glow(p,r,c,strength=1) {
    if(!visible(p,r)||r<.1)return;
    const gradient=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
    gradient.addColorStop(0,c);gradient.addColorStop(.24,c+'77');gradient.addColorStop(1,c+'00');
    ctx.globalAlpha=strength;ctx.fillStyle=gradient;ctx.fillRect(p.x-r,p.y-r,2*r,2*r);
  }
  function dot(p,r,c,alpha=1){
    ctx.fillStyle=c;ctx.globalAlpha=alpha;
    ctx.beginPath();ctx.arc(p.x,p.y,r,0,TAU);ctx.fill();
  }
  function stroke(points,c,a,width=1,dash=[]){
    let prev=false;
    ctx.beginPath();
    for(const p of points){
      if(p){if(prev)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);}
      prev=!!p;
    }
    ctx.lineWidth=width;ctx.globalAlpha=a;ctx.strokeStyle=c;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
  }
  function path(a,b,t){
    const bend=sin(t*Math.PI)*min(90,hypot(a.x-b.x,a.y-b.y)*.18);
    return project({x:a.x+(b.x-a.x)*t+bend*.35,y:a.y+(b.y-a.y)*t-bend,z:a.z+(b.z-a.z)*t+2*bend});
  }
  function stream(a,b,color,alpha,thick=false){
    stroke(Array.from({length:49},(_,k)=>path(a,b,k/48)),color,alpha,thick?1.9:1.05,thick?[]:[4,5]);
    const t=(clock/4400+.2)%1;
    const p=path(a,b,t);
    if(visible(p)){
      glow(p,11,color,.8);dot(p,1.7,'#fff',.95);
      stroke(Array.from({length:9},(_,i)=>path(a,b,max(0,t-i*.006))),color,.72,1.6);
    }
  }
  function nebula(g){
    const center=project(g);
    if(center&&ready(spiral)&&center.k<3.8&&visible(center,330*center.k)){
      const x=project(orbital(g,10,0)),y=project(orbital(g,10,TAU/4));
      if(x&&y){
        if(!g.cloud){
          const buf=document.createElement('canvas');buf.width=buf.height=704;
          const c=buf.getContext('2d');c.drawImage(spiral,0,0);
          c.globalCompositeOperation='multiply';c.fillStyle=g.color;c.fillRect(0,0,704,704);g.cloud=buf;
        }
        ctx.save();ctx.globalCompositeOperation='lighter';
        ctx.transform((x.x-center.x)/10,(x.y-center.y)/10,(y.x-center.x)/10,(y.y-center.y)/10,center.x,center.y);
        ctx.rotate(clock*.000019+g.ch*1.13);ctx.globalAlpha=.9*min(1,1.7/center.k);
        ctx.drawImage(g.cloud,-318,-318,636,636);ctx.restore();
      }
    }
    ctx.fillStyle=g.color;
    for(const b of g.dust){
      const p=project(b);
      if(!visible(p))continue;
      const r=clamp(p.k*b.size,.55,2.5);
      ctx.globalAlpha=(.11+.62*b.l)*min(1,2/p.k);ctx.fillRect(p.x,p.y,r,r);
    }
    for(const band of g.bands){
      stroke(Array.from({length:85},(_,k)=>project(orbital(g,band.r,k*TAU/84))),g.color,focus===g?.38:.21,.85);
    }
  }
  function planet(g,p,r){
    glow(p,r*3.8,g.color,.47);
    glow(p,r*1.48,g.color,.9);
    const ring=front=>{
      if(g.ch===1)return;
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate([0,0,-.48,.35,-.34][g.ch]+cam.yaw*.25);
      const radii=g.ch===4?[1.32,1.42,1.51,1.56,1.67,1.74,1.88]:[1.42,1.78];
      for(const k of radii){
        ctx.beginPath();ctx.ellipse(0,0,k*r,.24*k*r,0,front?0:Math.PI,front?Math.PI:TAU);
        ctx.lineWidth=g.ch===4?r*.062:r*.024;ctx.strokeStyle=g.color;ctx.globalAlpha=front?.78:.45;ctx.stroke();
      }
      ctx.restore();
    };
    ring(false);
    ctx.globalAlpha=1;
    if(ready(g.image))ctx.drawImage(g.image,p.x-r,p.y-r,2*r,2*r);else dot(p,r,g.color);
    ring(true);
  }
  function crystal(p,r){
    glow(p,r*2.7,'#78e6ff',.5);
    const a=clock*.00032+cam.yaw+.38;
    const tip={x:p.x,y:p.y-r*1.18},tail={x:p.x,y:p.y+r*1.18};
    const ring=Array.from({length:6},(_,k)=>{
      const theta=k*TAU/6+a;
      return {x:p.x+r*.78*cos(theta),y:p.y+r*.26*sin(theta),z:sin(theta)};
    });
    ring.forEach((b,i)=>{
      const c=ring[(i+1)%6];
      if(b.z+c.z<0)return;
      for(const t of [tip,tail]){
        ctx.beginPath();ctx.moveTo(t.x,t.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.closePath();
        ctx.globalAlpha=1;ctx.fillStyle=`hsl(${t===tip?187:211},95%,${48+(b.z+1)*20}%)`;ctx.fill();
        ctx.strokeStyle='#dbfaff';ctx.lineWidth=.95;ctx.stroke();
      }
    });
    ctx.globalAlpha=.68;ctx.strokeStyle='#adf7ff';ctx.beginPath();ctx.ellipse(p.x,p.y,r*1.39,r*.43,-.19,0,TAU);ctx.stroke();
  }
  function backdrop(){
    ctx.globalAlpha=1;ctx.fillStyle='#040816';ctx.fillRect(0,0,W,H);
    if(ready(sky)){
      const k=1.16*max(W/sky.width,H/sky.height);
      ctx.drawImage(sky,(W-k*sky.width)*(.5+.42*yawS),(H-k*sky.height)*(.5+.41*pitchS),sky.width*k,sky.height*k);
    }
    for(const b of grains){
      const p=project(b);
      if(!visible(p))continue;
      const r=clamp(p.k**.68*(.32+b.l),.48,3);
      dot(p,r,'#e1f2ff',(.25+.53*b.l)*(.87+.13*sin(clock*.0018+b.z)));
      if(b.l>.95)glow(p,r*5,'#98caff',.65);
    }
  }

  function model(p,n){
    const scale=clamp(min(W,H)/7,50,108),time=clock*.001;
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(scale/100,scale/100);
    const c=n.color;
    glow({x:0,y:0},152,c,.62);
    dot({x:0,y:0},101,'#050c20',.94);
    ctx.save();ctx.beginPath();ctx.arc(0,0,99,0,TAU);ctx.clip();
    const line=(x,y,u,v,color=c,a=.8,w=1)=>stroke([{x,y},{x:u,y:v}],color,a,w);
    const bead=(x,y,r,col=c)=>{
      glow({x,y},r*2.2,col,.65);dot({x,y},r,col);dot({x:x-r*.25,y:y-r*.25},r*.47,'#fff',.86);
    };
    if(n.id==='1-12'){
      // Projection of a vibrating lattice, with exaggerated thermal expansion.
      const spacing=39+4*cos(time*1.8),ang=.45+time*.26,pts=[];
      for(let i=0;i<27;i++){
        const x=(i%3-1)*spacing,y=(Math.floor(i/3)%3-1)*spacing,z=(Math.floor(i/9)-1)*spacing;
        const depth=x*sin(ang)+z*cos(ang),k=330/(330-depth);
        const amp=2.2+1.6*cos(time*1.8);
        const v={x:(x*cos(ang)-z*sin(ang)+amp*cos(i*7+time*10))*k,y:(y*.92+depth*.31+amp*sin(time*8+i))*k,k};
        pts.push(v);
        for(const delta of [1,3,9])if(Math.floor(i/delta)%3)stroke([pts[i-delta],v],c,.43,1.3);
      }
      pts.sort((a,b)=>a.k-b.k).forEach(v=>bead(v.x,v.y,5.6*v.k));
    }else if(n.id==='2-3'){
      const path=[[-105,18],[-54,-18],[-18,18],[18,-18],[54,18],[105,4]];
      for(let i=-2;i<=1;i++)for(let j=-2;j<=1;j++){
        bead(36*i+18+3*cos(i+j+9*time),36*j+18+3*sin(i-j+11*time),6.3);
      }
      const t=(time*.46%1)*5;
      for(let i=0;i<5;i++){
        const [x,y]=path[i],[u,v]=path[i+1];
        line(x,y,u,v,'#ffcb70',.35,1.6);
        if(i<=t&&t<i+1){
          const a=x+(u-x)*(t-i),b=y+(v-y)*(t-i);
          line(x,y,a,b,'#ffe6a4',1,2.6);bead(a,b,6.5,'#ffbf63');
        }
      }
    }else if(n.id==='3-6'){
      line(-65,-68,65,-68,'#b2eaff',1,2);
      line(65,-68,56,-74,'#b2eaff',1,2);line(65,-68,56,-62,'#b2eaff',1,2);
      for(let i=-2;i<=2;i++)for(let j=-1;j<=2;j++){
        if(j===2&&abs(i)===2)continue;
        const a=(2+.9*sin(time))*sin(i*3.2+j*4.1+time*2+i*j);
        ctx.save();ctx.translate(32*i,31*j-3);ctx.rotate(a);
        line(-10,0,10,0,c,1,3);line(10,0,3,-5,c,1,3);line(10,0,3,5,c,1,3);ctx.restore();
      }
    }else if(n.id==='4-12'){
      for(const [a,k,col] of [[Math.PI,5,'#83ffc1'],[-.55,7,'#7abaff'],[.55,3,'#ff937a']]){
        const wave=Array.from({length:141},(_,i)=>{
          const x=i*.68,y=7*sin(k*x*.065+(a===Math.PI?1:-1)*time*k*1.35);
          return {x:x*cos(a)-y*sin(a),y:y*cos(a)+x*sin(a)};
        });
        stroke(wave,col,.96,2.6);
      }
      bead(0,0,8);
    }
    ctx.restore();
    ctx.globalAlpha=1;ctx.beginPath();ctx.arc(0,0,100,0,TAU);ctx.lineWidth=1.5;ctx.strokeStyle=c;ctx.stroke();
    ctx.restore();
  }
  function tag(n,p,r){
    const major=n.kind==='core'||n.kind==='home', current=n===focus||n===hover;
    const size=major?clamp(W/52,14,19):current?15:12;
    ctx.font=`${major||current?650:450} ${size}px "Microsoft YaHei",sans-serif`;
    const title=n===focus&&n.sec&&route.length? n.name+' · 第 '+(routeIndex+1)+' 站':
      route.includes(n)&&focus===origin?(route.indexOf(n)+1)+'　'+n.name:n.name;
    const tw=ctx.measureText(title).width+16,th=size+10;
    const pad=major?8:5;
    const offsets=[[0,r+pad+th/2],[0,-r-pad-th/2],[tw/2+r+pad,0],[-tw/2-r-pad,0]];
    for(const [dx,dy] of offsets){
      const x=p.x+dx-tw/2,y=p.y+dy-th/2;
      if(x<2||x+tw>W-2||y<49||y+th>H-55)continue;
      if(boxes.some(b=>x<b.x+b.w+4&&x+tw>b.x-4&&y<b.y+b.h+3&&y+th>b.y-3))continue;
      boxes.push({x,y,w:tw,h:th});
      ctx.globalAlpha=1;ctx.fillStyle=current?'#091429ee':'#060f22c9';ctx.beginPath();
      ctx.roundRect(x,y,tw,th,major?6:5);ctx.fill();
      if(current||n.kind==='sat'){
        ctx.lineWidth=1;ctx.strokeStyle=n.color+'99';ctx.stroke();
      }
      ctx.fillStyle=major||n.kind==='sat'?n.color:current?'white':'#d8e8ff';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title,x+tw/2,y+th/2+.6);
      targets.unshift({n,x,y,w:tw,h:th});
      return true;
    }
  }
  function draw(){
    if(!W||!H)return;
    yawC=cos(cam.yaw);yawS=sin(cam.yaw);pitchC=cos(cam.pitch);pitchS=sin(cam.pitch);
    targets=[];
    boxes=[{x:0,y:0,w:W*.3,h:W<600?72:99},{x:W*.66,y:0,w:W*.34,h:70},
      {x:W*.5-185,y:H-(W<600?39:91),w:370,h:90},{x:W-(W<600?41:75),y:H-(W<600?206:284),w:80,h:230}];
    backdrop();
    for(const g of suns){nebula(g);stream(origin,g,g.color,.52);}
    for(let i=1;i<route.length;i++)stream(route[i-1],route[i],'#ffeaaa',i===routeIndex||i===routeIndex+1?.93:.45,true);
    for(const s of satellites)stream(focus,s,s.color,.55);
    const visibleNodes=[],labels=[];
    for(const n of [...nodes.values(),...satellites]){
      if(allowed&&n.sec&&!allowed.has(n.id))continue;
      const p=project(n);
      if(!p)continue;
      const main=n.kind==='core'||n.kind==='home', sat=n.kind==='sat';
      const selected=focus===n&&focus!==origin, active=selected||n===hover;
      const onPath=route.includes(n), state=n.sec&&config.state(n.id);
      let r=main?clamp((n===origin?32:39)*p.k,12,min(W,H)*.205):sat?clamp(2.8*p.k,4,12):clamp(3.9*p.k,1.65,15);
      if(selected&&!main)r=max(12,r);
      if(onPath&&focus===origin)r=max(6,r);
      const demo=selected&&route.length&&['1-12','2-3','3-6','4-12'].includes(n.id)&&cam.d<330;
      if(demo)r=clamp(min(W,H)/7,50,108);
      if(!visible(p,r*1.7)) continue;
      const weight=(active?1500:sat?850:main?650:onPath?600:state?260:n.sec.labs.length?190:0)+p.k;
      visibleNodes.push({p,n,r,main,sat,active,selected,state,onPath,weight,demo});
    }
    visibleNodes.sort((a,b)=>(Number(a.selected||a.sat)-Number(b.selected||b.sat))||b.p.depth-a.p.depth);
    for(const item of visibleNodes){
      const {p,n,r,main,sat,active,selected,state,onPath,weight}=item;
      if(item.demo){
        model(p,n);boxes.push({x:p.x-r,y:p.y-r,w:2*r,h:2*r});
      }else if(main) {
        if(n===origin)crystal(p,r);else planet(n,p,r);
        boxes.push({x:p.x-r,y:p.y-r,w:2*r,h:2*r});
      }else{
        const color=state==='review'?'#ff829c':state==='yes'?'#73ffd0':n.color;
        glow(p,r*3.9,color,.76);
        dot(p,r,color);dot({x:p.x-r*.15,y:p.y-r*.15},r*.53,'#fff',.9);
        if(n.sec?.labs.some(l=>l.is3D)||sat){
          stroke([{x:p.x-r*2,y:p.y},{x:p.x+r*2,y:p.y}],color,.95,1.5);
          stroke([{x:p.x,y:p.y-r*2},{x:p.x,y:p.y+r*2}],color,.95,1.5);
        }
      }
      if(active||onPath||state){
        ctx.globalAlpha=active?1:.9;ctx.strokeStyle=state==='review'?'#ff8494':state==='yes'?'#70ffd5':onPath?'#ffe091':'white';
        ctx.lineWidth=active?1.6:1.1;ctx.beginPath();ctx.arc(p.x,p.y,r+4+(active?2+sin(clock*.003)*1.8:0),0,TAU);ctx.stroke();
      }
      targets.unshift({n,x:p.x,y:p.y,r:max(r+5,10),weight});
      if(main||active||sat||onPath||p.k>1.37&&focus.kind!=='section')labels.push(item);
    }
    labels.sort((a,b)=>b.weight-a.weight);
    let count=0;
    for(const l of labels){
      if(l.weight<500&&count>(focus===origin&&cam.d>850?6:W/63))continue;
      if(tag(l.n,l.p,l.r))count++;
    }
    ctx.globalAlpha=1;
  }
  function coordinates(e){
    const b=canvas.getBoundingClientRect();
    return {x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height};
  }
  function hit(pos){
    let result,score=Infinity;
    for(const t of targets){
      const dx=pos.x-t.x,dy=pos.y-t.y;
      if(t.w){if(dx>=0&&dx<t.w&&dy>=0&&dy<t.h)return t.n;}
      else{
        const d=hypot(dx,dy)/t.r;
        if(d<=1&&d<score){result=t.n;score=d;}
      }
    }
    return result;
  }
  function animate(time){
    raf=requestAnimationFrame(animate);
    if(document.hidden||(!dirty&&(paused&&!tween||time-last<30)))return;
    if(!paused) clock+=min(65,time-last);
    last=time;dirty=false;
    if(tween){
      const {from,to,start,duration,arch}=tween;
      const t=clamp((time-start)/duration,0,1),k=t*t*(3-2*t);
      for(const key in to)cam[key]=from[key]+(to[key]-from[key])*k;
      cam.d+=arch*sin(k*Math.PI);
      if(t===1)tween=null;
    }
    draw();
  }
  function fly(id,links=[],pathIds=[],step=0,instant=false,subset=null){
    allowed=subset?new Set(subset):null;
    const n=nodes.get(id)||origin;
    focus=n;hover=null;
    route=pathIds.map(key=>nodes.get(key)).filter(Boolean);routeIndex=step;
    const distance=hypot(n.x-cam.x,n.y-cam.y,n.z-cam.z);
    const home=n===origin,core=n.kind==='core';
    const yaw=home?0:core?(n.ch%2?.22:-.23):Math.atan2(n.x-suns[n.ch-1].x,n.z-suns[n.ch-1].z)+.96;
    const pitch=home?0:core?-.28:-.14;
    const to={x:n.x,y:n.y,z:n.z,d:home?(route.length?1450:1290):core?649:232,yaw,pitch};
    cam.yaw=yaw+Math.atan2(sin(cam.yaw-yaw),cos(cam.yaw-yaw));
    satellites=links.map((s,k)=>{
      const a=TAU*k/links.length-.68, X=62*cos(a),Y=40*sin(a),Z=14*sin(2*a);
      return {...s,kind:'sat',x:n.x+X*cos(yaw)+Z*sin(yaw),y:n.y+Y,z:n.z-X*sin(yaw)+Z*cos(yaw)};
    });
    tween=null;
    if(instant||paused)Object.assign(cam,to);
    else tween={from:{...cam},to,start:performance.now(),duration:clamp(670+distance*.97,740,1590),arch:distance*.76};
    dirty=true;
  }
  function adjust(dx=0,dy=0,mult=1){
    tween=null;cam.yaw+=dx;cam.pitch=clamp(cam.pitch+dy,-1.48,1.48);
    cam.d=clamp(cam.d*mult,94,2250);dirty=true;
  }
  const pointers=new Map();
  let moved=false;
  const pinch=()=>{const [a,b]=pointers.values();return hypot(a.x-b.x,a.y-b.y);};
  canvas.onpointerdown=e=>{
    if(e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    pointer=coordinates(e);pointers.set(e.pointerId,pointer);moved=pointers.size>1;
    canvas.style.cursor='grabbing';
  };
  canvas.onpointermove=e=>{
    const pos=coordinates(e),prev=pointers.get(e.pointerId);
    if(!prev){
      if(!pointers.size&&e.pointerType==='mouse'){
        hover=hit(pos);canvas.style.cursor=hover?'pointer':'grab';
        canvas.title=hover?.name||'';dirty=true;
      }
      return;
    }
    const old=pointers.size===2?pinch():0;
    pointers.set(e.pointerId,pos);
    if(old)adjust(0,0,old/max(1,pinch()));
    else if(moved||hypot(pos.x-pointer.x,pos.y-pointer.y)>4){
      moved=true;hover=null;adjust((prev.x-pos.x)*.006,(pos.y-prev.y)*.006);
    }
  };
  canvas.onpointerup=e=>{
    if(!pointers.delete(e.pointerId))return;
    canvas.style.cursor='grab';
    if(!moved&&!pointers.size){const n=hit(coordinates(e));if(n)config.select(n);}
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
  canvas.onpointerleave=()=>{hover=null;dirty=true;};
  canvas.onwheel=e=>{e.preventDefault();adjust(0,0,Math.exp(clamp(e.deltaY*.0015,-.35,.35)));};
  canvas.onkeydown=e=>{
    const keys={ArrowLeft:[-.14],ArrowRight:[.14],ArrowUp:[0,-.14],ArrowDown:[0,.14],'+':[0,0,.8],'=':[0,0,.8],'-':[0,0,1.25]};
    if(keys[e.key]){e.preventDefault();adjust(...keys[e.key]);}
    if(e.key==='Home'){e.preventDefault();config.select(origin);}
  };
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);resize();raf=requestAnimationFrame(animate);
  return {fly,zoom:k=>adjust(0,0,k),get paused(){return paused;},
    snapshot(){return {camera:{...(tween?.to||cam)},paused,clock};},
    restore(snapshot){
      if(!snapshot)return;
      const q=snapshot.camera;
      if(!q||!Object.keys(cam).every(k=>Number.isFinite(q[k]))||q.d<94||q.d>2250)return;
      tween=null;
      for(const k of Object.keys(cam))cam[k]=q[k];
      if(Number.isFinite(snapshot.clock))clock=snapshot.clock;
      paused=snapshot.paused||motion.matches;dirty=true;
    },
    pause(){paused=!paused;if(paused&&tween){Object.assign(cam,tween.to);tween=null;}dirty=true;},
    destroy(){observer.disconnect();cancelAnimationFrame(raf);}
  };
};

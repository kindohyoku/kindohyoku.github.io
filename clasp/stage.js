// Floor-plan vectors in metres from the upper left of the 6.5 m square.
// Each shot stores x, z, forward x, forward z, and blocking index.
const showSetup = (() => {
  const data = {"blocking": [[[2.95, 2.36, -0.599, 0.801], [1.96, 3.05, 0.974, 0.225], [3.07, 3.88, -0.582, -0.813]], [[4.22, 1.78, -0.894, 0.448], [1.96, 3.05, 0.964, 0.266], [3.07, 3.88, -0.582, -0.813]]], "P08": [[5.829657, 3.119356, -0.981752, -0.019156, 0, 1.45, -0.189196, 32, 0], [1.439159, 4.005218, 0.533126, -0.844487, 0, 1.15, -0.051174, 42, 17], [4.104503, 2.293733, -0.953132, 0.232621, 0, 0.65, 0.193461, 45, 19], [1.418984, 2.368984, 0.608861, 0.780383, 0, 1.25, -0.142445, 65, 16], [1.046352, 4.255109, 0.717197, -0.691121, 1, 1.25, -0.089333, 35, 3], [1.914983, 3.104473, 0.803788, 0.579472, 1, 1.2, -0.134675, 50, 2], [3.101889, 3.340253, -0.952533, -0.202906, 1, 1.45, -0.226959, 87, 18], [6.182126, 1.813952, -0.891595, 0.305716, 1, 2.1, -0.334061, 40, 8]], "P06": [[5.829657, 3.119356, -0.981752, -0.019156, 0, 1.45, -0.189196, 32, 0], [3.793827, 3.11432, -0.639067, -0.757699, 0, 1.3, -0.132233, 69, 13], [1.835761, 2.874547, 0.797833, 0.600212, 0, 1.1, -0.05664, 79, 15], [1.875846, 3.000094, 0.999803, -0.012174, 0, 1.1, -0.015652, 16, 14], [6.164444, 3.528701, -0.990747, -0.107575, 0, 1.3, -0.082751, 50, 6], [2.53, 3.18, -0.958773, -0.260981, 0, 1.2, -0.112445, 35, 5]], "P01": [[5.829657, 3.119356, -0.981752, -0.019156, 0, 1.45, -0.189196, 32, 0], [3.238718, 3.408718, -0.967076, -0.222864, 0, 1.3, -0.122863, 70, 1], [1.124221, 3.990118, 0.657782, -0.750268, 0, 1.2, -0.066497, 59, 12], [2.236885, 2.609049, 0.521944, 0.844049, 0, 1.2, -0.123107, 50, 4], [6.35, 3.52, -0.994997, -0.096586, 0, 1.3, -0.025526, 50, 11], [2.850516, 3.962423, -0.655503, -0.571757, 0, 1.9, -0.493366, 100, 9], [0.73279, 3.831355, 0.858197, -0.484362, 1, 0.85, 0.169974, 76, 10], [3.387632, 2.306979, -0.899396, 0.398282, 1, 1.4, -0.180162, 70, 7]]};
  const canvas = document.querySelector('#markers');
  let ctx = canvas.getContext('2d',{willReadFrequently:true});
  const orbit = document.querySelector('#orbit');
  const topView = document.querySelector('#overhead');
  const gold = '#ffca68';
  let current, index, drag, flat = false;
  let yaw = .42, tilt = .73;
  const table = [2.33,2.66,1.53,.81];
  const seats = [[2.8,1.69,.73,.79],[1.06,2.65,1.03,.87],[2.76,3.7,.73,.79]];
  function path(points, color, width=1, fill=null, dash=[]) {
    ctx.beginPath();
    points.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
    ctx.setLineDash(dash);
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function circle([x,y],r,stroke,fill) {
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle=fill;
    ctx.fill();
    ctx.strokeStyle=stroke;
    ctx.lineWidth=1.15;
    ctx.stroke();
  }
  function text(str,x,y,ink='#aeb6bf') {
    ctx.fillStyle=ink;
    ctx.font='11px ui-monospace, "Liberation Mono", monospace';
    ctx.fillText(str,x,y);
  }
  const draft=document.querySelector('#draft');
  const surface=document.querySelector('#model');
  let participant;
  const inactive=document.createElement('canvas');
  let cameraKey;
  const offsets=[[[96,64],[112,80],[112,80],[112,80],[112,80],[112,80],[128,80],[128,80],[128,80],[128,80],[128,96],[144,96],[144,96],[144,96],[144,96],[144,96],[144,112],[144,112],[144,112],[176,112],[144,112],[144,112],[160,112],[144,112],[160,112],[144,112],[144,128],[144,128],[144,128],[144,128],[128,128],[128,128],[128,144],[128,128],[128,128],[128,128],[128,144],[112,144],[112,144],[112,144],[112,128],[80,128],[96,128],[96,128],[96,128],[96,112],[80,112],[80,112],[80,112],[64,112],[80,112],[80,96],[80,112],[80,96],[80,96],[80,96],[80,96],[80,96],[80,96],[80,96],[80,96],[80,96],[80,80],[80,80],[80,80],[80,80],[80,80],[80,80],[96,64],[96,80],[96,64],[96,64]],[[112,80]],[[80,64],[80,64],[80,64],[80,64],[96,64],[96,64],[96,64],[96,64],[96,64],[96,80],[112,80],[112,80],[112,80],[112,80],[112,80],[112,80],[112,80],[112,80],[112,80],[112,80],[112,80],[112,80],[112,80],[112,80],[112,96],[112,96],[112,96],[112,96],[112,96],[112,96],[112,96],[112,96],[96,96],[96,96],[96,96],[96,96],[96,96],[96,96],[96,96],[80,96],[80,80],[80,80],[80,80],[80,80],[80,80],[80,80],[64,80],[64,80],[64,80],[64,80],[64,80],[64,80],[64,80],[64,80],[64,80],[64,80],[64,80],[64,80],[64,80],[64,80],[64,80],[64,64],[64,64],[64,64],[64,64],[64,64],[64,64],[64,64],[64,64],[80,64],[80,64],[80,64]],[[80,64],[80,64],[80,64],[80,64],[96,64],[96,64],[96,64],[96,64],[96,64],[96,64],[112,64],[112,64],[112,64],[112,64],[112,80],[112,80],[112,80],[112,80],[112,80],[112,80],[112,80],[112,80],[112,96],[112,96],[112,96],[112,96],[112,96],[112,96],[112,112],[112,112],[112,112],[112,112],[112,112],[96,112],[96,112],[96,112],[96,112],[96,112],[96,112],[96,112],[80,112],[80,112],[80,112],[80,112],[80,112],[80,96],[64,96],[64,96],[64,96],[64,96],[64,96],[64,96],[64,96],[64,96],[64,80],[64,80],[64,80],[64,80],[64,80],[64,80],[64,80],[64,64],[64,64],[64,64],[64,64],[64,64],[64,64],[64,64],[64,64],[80,64],[80,64],[80,64]],[[80,64],[80,64],[80,64],[80,64],[96,64],[96,64],[96,64],[112,64],[112,80],[112,80],[112,80],[112,80],[112,80],[96,80],[96,80],[96,96],[96,96],[80,96],[80,96],[80,96],[80,96],[64,80],[64,80],[64,80],[48,80],[48,80],[48,80],[48,64],[48,64],[48,64],[64,64],[64,64],[64,64],[64,64],[64,64],[64,64]],[[80,48],[80,48],[80,48],[80,64],[96,64],[96,64],[96,64],[96,64],[112,64],[112,80],[112,80],[112,80],[112,80],[96,96],[96,96],[96,96],[96,96],[96,96],[80,96],[80,96],[80,96],[80,96],[64,96],[64,96],[64,80],[64,80],[48,80],[48,80],[48,64],[48,64],[64,64],[64,64],[64,64],[64,64],[64,64],[64,64]],[[80,48],[80,48],[80,48],[80,64],[96,48],[96,64],[96,64],[96,64],[112,64],[112,80],[112,80],[112,80],[112,80],[112,96],[96,96],[96,96],[96,96],[96,112],[80,112],[80,112],[80,112],[80,96],[64,96],[64,96],[64,96],[64,96],[48,80],[48,80],[48,80],[48,80],[48,64],[48,64],[64,64],[64,64],[64,64],[64,48]]];
  const pitches=[.73,Math.PI/2,.4,1.11,.55,.92,1.34];
  const ready=new Map(),pending=new Map(),failed=new Set();
  const ctxSet=surface.getContext('2d',{alpha:false,willReadFrequently:true});
  const frame=document.createElement('canvas'),buffer=frame.getContext('2d',{alpha:false,willReadFrequently:true});
  const count=t=>t===1?1:t>3?36:72;
  const sheet=(t,i)=>'views/'+t+'-'+(12*Math.floor(i/12))+'.webp';
  let frameKey='',renderKey='',requested=false,plan=false,poses=[],hits=[];
  function load(file){
    if(ready.has(file)||pending.has(file)||failed.has(file))return;
    const img=new Image();
    pending.set(file,img);img.decoding='async';
    img.onload=()=>{
      pending.delete(file);ready.set(file,img);
      requestAnimationFrame(paint);
    };
    img.onerror=()=>{pending.delete(file);failed.add(file);paint()};
    img.src=window.media?.[file]||file;
  }
  function preload(t){
    for(let i=0;i<count(t);i+=12)load(sheet(t,i));
  }
  function view(){
    if(!requested||plan)return null;
    const pitch=flat?Math.PI/2:tilt;
    const row=pitches.reduce((best,v,i)=>Math.abs(v-pitch)<Math.abs(pitches[best]-pitch)?i:best,0);
    const target=flat?0:yaw;
    const nearest=t=>((Math.round(target*count(t)/(Math.PI*2))%count(t))+count(t))%count(t);
    const idx=nearest(row);
    const file=sheet(row,idx);
    load(file);
    if(drag)preload(row);
    if(ready.has(file))return {row,idx};
    // Keep overlays aligned to the view available during loading.
    for(const t of [row,0,2,3,4,5,6,1]){
      const j=nearest(t),n=count(t);
      for(let d=0;d<=n/2;d++)for(const i of [(j+d)%n,(j-d+n)%n]){
        if(ready.has(sheet(t,i)))return {row:t,idx:i};
      }
    }
    return null;
  }
  function drawSet({row,idx},w,h,scale,dpi,a,b){
    const n=row===1?0:idx,file=sheet(row,n);
    const tag=[file,n,current[4]].join(),key=[tag,w,h,scale,dpi,a,b].join();
    if(key===renderKey)return;
    const img=ready.get(file),N=img.naturalHeight/(row===1?1:3);
    if(frameKey!==tag){
      frame.width=frame.height=N;
      const x=(n%4)*1.5*N,y=Math.floor(n%12/4)*N;
      buffer.drawImage(img,x,y,N,N,0,0,N,N);
      if(current[4]){
        const [u,v]=offsets[row][n];
        buffer.drawImage(img,x+N,y,N/2,N/2,u,v,N/2,N/2);
      }
      frameKey=tag;
    }
    if(surface.width!==canvas.width||surface.height!==canvas.height){surface.width=canvas.width;surface.height=canvas.height}
    ctxSet.setTransform(dpi,0,0,dpi,w*dpi/2,h*dpi/2);
    ctxSet.fillStyle='#191c20';ctxSet.fillRect(-w,-h,2*w,2*h);
    ctxSet.imageSmoothingQuality='medium';
    const size=scale*10;
    // Reproject the floor between samples, relative to the set centre.
    const da=a-idx*2*Math.PI/count(row),sb=Math.sin(b);
    ctxSet.transform(Math.cos(da),sb*Math.sin(da),-Math.sin(da)/sb,Math.cos(da),0,0);
    const pad=5,edge=size*(.5-pad/N);
    ctxSet.drawImage(frame,pad,pad,N-2*pad,N-2*pad,-edge,-edge,edge*2,edge*2);
    renderKey=key;
  }
  const watch=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)){
      watch.disconnect();requested=true;paint();
    }
  },{rootMargin:'350px'});
  watch.observe(canvas);
  let origin,started,flight,raf;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  function tween(){
    if(!origin||reduce.matches)return null;
    const t=(performance.now()-started)/540;
    if(t>=1){origin=null;return null}
    const k=t*t*t*(10+t*(6*t-15));
    const p=current.map((n,i)=>origin[i]+k*(n-origin[i]));
    const yawOf=v=>Math.atan2(v[2],v[3]);
    const start=yawOf(origin),diff=yawOf(current)-start;
    const pan=start+k*Math.atan2(Math.sin(diff),Math.cos(diff));
    const h=Math.sqrt(Math.max(0,1-p[6]*p[6]));
    p[2]=h*Math.sin(pan);p[3]=h*Math.cos(pan);
    return p;
  }
  function paint(){
    cancelAnimationFrame(raf);
    flight=tween();
    if(flight)raf=requestAnimationFrame(paint);

    if(!current) return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h) return;
    const dpi=Math.min(2.5,Math.max(2,devicePixelRatio));
    if(canvas.width!==Math.round(w*dpi)||canvas.height!==Math.round(h*dpi)){
      canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi);
    }
    ctx.setTransform(dpi,0,0,dpi,0,0);
    ctx.clearRect(0,0,w,h);
    const plate=view();
    const sampled=plate?plate.idx*2*Math.PI/count(plate.row):yaw;
    const delta=yaw-sampled;
    const a=plan?0:!plate?(flat?0:yaw):plate.row===1?(flat?0:yaw):Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))<=Math.PI/count(plate.row)+1e-6?yaw:sampled;
    const b=flat?Math.PI/2:plate?pitches[plate.row]:tilt;
    const c=Math.cos(a),s=Math.sin(a),sin=Math.sin(b),cos=Math.cos(b);
    const span=6.5*(Math.abs(c)+Math.abs(s));
    const center=.55;
    const scale=Math.min((w-26)/span,(h-38)/(span*sin+1.65*cos));
    // Orthographic projection, rotating about the centre of the study plan.
    function point(x,z,y=0){
      x-=3.25; z-=3.25;
      return [w/2+(c*x-s*z)*scale,h/2+((s*x+c*z)*sin-(y-center)*cos)*scale];
    }
    if(!plate){
    for(let i=0;i<=13;i++){
      const t=i*.5, edge=i===0||i===13;
      const ink=edge?'#677079':'#353a40';
      path([point(0,t),point(6.5,t)],ink,edge?1:.65);
      path([point(t,0),point(t,6.5)],ink,edge?1:.65);
    }
    function rectangle([x,z,dx,dz],height){
      return [[x,z],[x+dx,z],[x+dx,z+dz],[x,z+dz]].map(([u,v])=>point(u,v,height));
    }
    function block(bounds,height,color,fill){
      const base=rectangle(bounds,0), upper=rectangle(bounds,height);
      path([...base,base[0]],color,.7);
      base.forEach((p,i)=>path([p,upper[i]],color,.8));
      path(upper,color,1,fill);
    }
    seats.forEach(r=>block(r,.43,'#646e79','#242a31'));
    block(table,.74,'#929ca7','#2d343c');
    const cast = data.blocking[current[4]];
    // Directional plan symbols on vertical lines indicate changing blocking.
    cast.forEach(([x,z,dx,dz],i)=>{
      const y=(current[4] && i===0)?1.66:1.17;
      const foot=point(x,z),head=point(x,z,y);
      const ink='#d2dce7';
      path([foot,head],ink,1.3);
      circle(foot,2,ink,'#191c20');
      const r=Math.max(4,.15*scale);
      path([point(x-dz*.19,z+dx*.19,y),point(x+dx*.34,z+dz*.34,y),point(x+dz*.19,z-dx*.19,y)],ink,1,'#c4ced9');
      circle(head,r,ink,'#20262d');
    });
    }else{
      drawSet(plate,w,h,scale,dpi,a,b);
    }
    surface.style.display=plate?'block':'none';
    const r=w<330?8:9;
    // Displace labels only. Camera positions remain fixed.
    hits=[];
    for(const [i,[x,z,dx,dz,,y,dy]] of poses.entries()){
      const lens=point(x,z,y),target=point(x+dx,z+dz,y+dy);
      const angle=Math.atan2(target[1]-lens[1],target[0]-lens[0]);
      let u,v;
      find:for(let ring=2;ring<12;ring++)for(let k=0;k<16;k++){
        const phi=angle+Math.PI+k*Math.PI/8;
        u=Math.max(16,Math.min(w-16,lens[0]+ring*9*Math.cos(phi)));
        v=Math.max(32,Math.min(h-39,lens[1]+ring*9*Math.sin(phi)));
        if(poses.every(([x,z,,,b,y])=>{const [px,py]=point(x,z,y);return Math.hypot(px-u,py-v)>15})&&hits.every(m=>Math.hypot(u-m.u,v-m.v)>2*r+2))break find;
      }
      hits.push({u,v,angle,lens,foot:point(x,z),i});
    }
    // Project the camera housing, handle and lens into the same orthographic view.
    function camera(p,active){
      const [x,z,dx,dz,,y,dy]=p,at=point(x,z,y);
      const len=Math.hypot(dx,dz)||1;
      const size=active?37:26;
      const right=[dz/len,0,-dx/len],up=[-dx*dy/len,len,-dz*dy/len];
      function vertex(u,v,t){
        const X=u*right[0]+v*up[0]+t*dx,Y=v*len+t*dy,Z=u*right[2]+v*up[2]+t*dz;
        return [size*(c*X-s*Z),size*((s*X+c*Z)*sin-Y*cos),size*((s*X+c*Z)*cos+Y*sin)];
      }
      const faces=[];
      function face(vertices,fill){
        faces.push({vertices,fill,depth:vertices.reduce((sum,v)=>sum+v[2],0)/vertices.length});
      }
      const palette=active?['#353c43','#676f75','#1d232a','#ffc567','#7299b4']:['#9ca6b1','#dbe2e8','#697580','#f8faff','#a9b3be'];
      function solid(front,back,cap,wall){
        face(front,cap);face(back,wall);
        front.forEach((v,j)=>{
          const k=(j+1)%front.length;
          face([v,front[k],back[k],back[j]],wall);
        });
      }
      function box(l,r,low,hi,rear,front,ink){
        const plane=t=>[vertex(l,low,t),vertex(r,low,t),vertex(r,hi,t),vertex(l,hi,t)];
        solid(plane(front),plane(rear),ink,ink);
      }
      const ring=(t,r)=>Array.from({length:12},(_,i)=>vertex(r*Math.cos(i*Math.PI/6),r*Math.sin(i*Math.PI/6),t));
      box(-.13,.13,-.105,.105,-.24,.03,palette[0]);
      box(-.11,.11,-.09,.09,-.32,-.24,palette[2]);
      box(-.13,.13,.09,.12,-.23,.03,palette[3]);
      box(-.05,.05,.11,.175,-.17,-.12,palette[2]);
      box(-.06,.06,.16,.19,-.22,-.02,palette[1]);
      box(-.18,-.135,-.055,.08,-.17,0,palette[3]);
      solid(ring(.20,.098),ring(.03,.092),palette[2],palette[2]);
      solid(ring(.23,.11),ring(.185,.11),palette[3],palette[3]);
      face(ring(.24,.081),palette[4]);
      ctx.save();ctx.translate(...at);
      ctx.lineJoin='round';
      for(const f of faces.sort((a,b)=>a.depth-b.depth)){
        path(f.vertices,f.fill,.4,f.fill);
      }
      ctx.restore();
    }
    const rigKey=[participant,index,w,h,dpi,a,b,!!flight].join();
    if(cameraKey!==rigKey){
      inactive.width=canvas.width;inactive.height=canvas.height;
      const overlay=ctx;
      ctx=inactive.getContext('2d',{willReadFrequently:true});
      ctx.setTransform(dpi,0,0,dpi,0,0);
      poses.forEach((p,i)=>{if(i!==index||flight)camera(p,false)});
      ctx=overlay;cameraKey=rigKey;
    }
    ctx.save();ctx.globalAlpha=.52;ctx.drawImage(inactive,0,0,w,h);ctx.restore();
    camera(flight||current,true);
    function marker({u,v,angle,lens,foot,i}){
      const active=i===index;
      const ink=active?gold:'#f1f3f4';
      ctx.save();
      ctx.globalAlpha=active?1:.55;
      if(active){
        const [x,z,dx,dz,,y,dy,f]=flight||poses[i],dist=1.24,half=18*dist/f/Math.hypot(dx,dz);
        const corners=[1,-1].map(k=>point(x+dx*dist+k*dz*half,z+dz*dist-k*dx*half,y+dy*dist));
        path([point(x,z,y),...corners,point(x,z,y)],gold,.9,'#ffca681c');
      }
      if(Math.hypot(u-lens[0],v-lens[1])>23)path([[u,v],lens],ink,.65);
      ctx.translate(u,v);
      ctx.font='600 11px ui-monospace,monospace';
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.lineWidth=2.7;ctx.strokeStyle='#14171a';
      ctx.strokeText(String(i+1),0,0);
      ctx.fillStyle=ink;ctx.fillText(String(i+1),0,0);
      ctx.restore();
    }
    hits.forEach(m=>{if(m.i!==index)marker(m)});
    marker(hits[index]);
    text('CAM '+String(index+1).padStart(2,'0'),12,18,gold);
    text('6.5 × 6.5 m',w-87,18);
    canvas.setAttribute('aria-label','Shot '+(index+1)+', camera height '+current[5].toFixed(2)+' m, '+current[7]+' mm');
    orbit.setAttribute('aria-pressed',!plan&&!flat);
    topView.setAttribute('aria-pressed',!plan&&flat);
    draft.setAttribute('aria-pressed',plan);
  }
  draft.onclick=()=>{plan=true;flat=true;paint()};
  orbit.onclick=()=>{plan=false;flat=false;yaw=.42;tilt=.73;paint()};
  topView.onclick=()=>{plan=false;flat=true;paint()};
  function pick(e){
    const box=canvas.getBoundingClientRect();
    const x=e.clientX-box.left,y=e.clientY-box.top;
    const dist=m=>Math.min(Math.hypot(x-m.u,y-m.v),Math.hypot(x-m.lens[0],y-m.lens[1]));
    return hits.filter(m=>dist(m)<13).sort((a,b)=>dist(a)-dist(b))[0];
  }
  canvas.addEventListener('pointerenter',()=>preload(0),{once:true});
  canvas.onpointerdown=e=>{
    if(!plan){preload(0);preload(1)}
    canvas.setPointerCapture(e.pointerId);
    drag=[e.clientX,e.clientY,flat?0:yaw,flat?Math.PI/2:tilt];
  };
  canvas.onpointermove=e=>{
    canvas.style.cursor=pick(e)?'pointer':drag?'grabbing':'grab';
    if(!drag||Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<4)return;
    if(plan)return;
    flat=false;
    yaw=drag[2]-(e.clientX-drag[0])*.012;
    tilt=Math.max(.38,Math.min(Math.PI/2,drag[3]+(e.clientY-drag[1])*.009));
    paint();
  };
  canvas.onpointerup=e=>{
    if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5){
      const hit=pick(e);
      if(hit)document.querySelector('[data-shot="'+hit.i+'"]').click();
    }
    drag=null;
  };
  canvas.onlostpointercapture=()=>{drag=null};
  new ResizeObserver(paint).observe(canvas);
  return (id,i)=>{
    origin=participant===id&&index!==i?(flight||current):null;
    started=performance.now();
    document.querySelector('#commentary').hidden=!(id==='P08'&&i>=6);
    participant=id;
    poses=data[id];index=i;current=poses[i];
    paint();
    return current;
  };
})();

'use strict';
/* Kül Geçidi · 3D sahne katmanı. Kurallara dokunmaz; yalnızca durumu çizer. */
const Scene3D=(()=>{
 const T=THREE;
 const RMQ=matchMedia('(prefers-reduced-motion: reduce)');let calmSet=false;const RM={get matches(){return RMQ.matches||calmSet;}};
 const REGIONS=[
  {sky:['#33465a','#e0955c','#2c2420'],fog:'#8a6a55',fogNear:16,fogFar:58,ground:['#5d6e40','#7a7458','#4b5a38'],sun:'#ffd6a8',sunI:3,hemi:['#b8cce0','#3a2c20',1.35],rim:'#ffb070',sunPos:[-7,9,-6],glow:'#ffb36b',props:'stone',motes:'dust'},
  {sky:['#15181a','#6e3a22','#140f0c'],fog:'#3b2a20',fogNear:10,fogFar:42,ground:['#2e3a25','#3d3024','#28301f'],sun:'#ffb07a',sunI:2.8,hemi:['#8a9aa0','#2e2014',1.25],rim:'#ff7a3a',sunPos:[6,8,-5],glow:'#ff7c3c',props:'forest',motes:'ash'},
  {sky:['#1b1a34','#875070','#1c1528'],fog:'#4f3d5c',fogNear:13,fogFar:50,ground:['#4b4654','#5e5763','#3a3542'],sun:'#e6c2ff',sunI:2.2,hemi:['#9b8fc4','#2a2030',1],rim:'#c58bff',sunPos:[-6,10,-4],glow:'#d9a0ff',props:'tower',motes:'dust'},
  {sky:['#140606','#a8401e','#1c0806'],fog:'#3a1610',fogNear:12,fogFar:46,ground:['#2a2220','#36292a','#1f1a1a'],sun:'#ffb080',sunI:2.6,hemi:['#8a6a68','#1a0806',1.05],rim:'#ff5a1f',sunPos:[0,9,-8],glow:'#ff5c1c',props:'bell',motes:'ember'}
 ];
 let titleT=0,quality=2,frames=0,slowFrames=0,mode='battle',renderer=null,scene,camera,stage,canvas,env=null,region=-1,clock,units=new Map(),particles=null,onFrame=null,ray,glowTex,frameReq=0,lastSync=null,shake=0;
 const tmp=new T.Vector3();
 function makeClock(){let last=performance.now(),el=0;return {getDelta(){const n=performance.now(),d=(n-last)/1000;last=n;el+=d;this.elapsedTime=el;return d;},elapsedTime:0};}
 /* ---------- yardımcılar ---------- */
 const mats=new Map();let SMOOTH=false;
 function M(c,o={}){
  const k=c+'|'+JSON.stringify(o)+(SMOOTH?'|s':'');
  if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:c,flatShading:!SMOOTH,roughness:o.r??(SMOOTH?.7:.85),metalness:o.m??0,emissive:o.e||'#000000',emissiveIntensity:o.ei??1,transparent:o.op!=null,opacity:o.op??1,depthWrite:o.op==null,side:o.ds?T.DoubleSide:0}));
  return mats.get(k);
 }
 const own=(c,o={})=>M(c,o).clone();
 /* kodla üretilen dokular: taş, ahşap, toprak */
 const texCache={};
 function noiseTex(kind){
  if(texCache[kind])return texCache[kind];
  const N=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),img=x.createImageData(N,N),d=img.data;
  const oct=(u,v)=>{let a=0,f=1,w=.5;for(let k=0;k<5;k++){a+=w*noise(u*f,v*f);f*=2;w*=.5;}return a;};
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const u=i/N*8,v=j/N*8;let g;
   if(kind==='wood'){g=.82+.16*Math.sin(u*1.2+oct(u*.3,v*3)*6)+.1*(noise(u*.5,v*14)-.5);}
   else if(kind==='ground'){g=.88+.22*(oct(u*1.5,v*1.5)-.5)*1.6+(hash(i,j)-.5)*.12;}
   else{const n=oct(u,v);g=.85+.36*(n-.5);const cr=Math.abs(noise(u*1.3+7,v*1.3)-.5);if(cr<.025)g*=.6;g+=(hash(i,j)-.5)*.06;}
   const b=Math.max(0,Math.min(255,g*255))|0,p=(j*N+i)*4;d[p]=d[p+1]=d[p+2]=b;d[p+3]=255;
  }
  x.putImageData(img,0,0);
  // kenarlarda dikiş olmasın diye yatay ve dikey ayna karışımı
  const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  const bump=new T.CanvasTexture(c);bump.wrapS=bump.wrapT=T.RepeatWrapping;
  return texCache[kind]={map,bump};
 }
 function MT(c,kind,o={}){
  const k='T'+c+kind+JSON.stringify(o);
  if(!mats.has(k)){const t=noiseTex(kind);mats.set(k,new T.MeshStandardMaterial({color:c,map:t.map,bumpMap:t.bump,bumpScale:kind==='wood'?1.2:2.2,flatShading:true,roughness:o.r??.9,metalness:o.m??0}));}
  return mats.get(k);
 }
 function part(parent,geo,mat,p=[0,0,0],r=[0,0,0],s=1){
  const m=new T.Mesh(geo,mat);m.position.set(...p);m.rotation.set(...r);
  if(Array.isArray(s))m.scale.set(...s);else m.scale.setScalar(s);
  m.castShadow=true;m.receiveShadow=false;parent.add(m);return m;
 }
 const grp=(parent,p=[0,0,0],r=[0,0,0])=>{const g=new T.Group();g.position.set(...p);g.rotation.set(...r);parent.add(g);return g;};
 const B=(w,h,d)=>new T.BoxGeometry(w,h,d);
 const Cy=(a,b,h,n=7)=>new T.CylinderGeometry(a,b,h,SMOOTH?Math.max(n,16):n);
 const Co=(r,h,n=6)=>new T.ConeGeometry(r,h,SMOOTH?Math.max(n,14):n);
 const Ic=(r,d=0)=>new T.IcosahedronGeometry(r,SMOOTH?Math.max(d,2):d);
 const Ca=(r,l)=>new T.CapsuleGeometry(r,Math.max(.01,l),6,12);
 const Do=r=>new T.DodecahedronGeometry(r,0);
 const Oc=r=>new T.OctahedronGeometry(r,0);
 function hash(x,y){const h=Math.sin(x*127.1+y*311.7)*43758.5453;return h-Math.floor(h);}
 function noise(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  return (hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v;}
 let seed=1;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
 function makeGlowTex(){
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
  const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
 }
 function glow(parent,color,size,p=[0,0,0],op=.9){
  const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false}));
  s.position.set(...p);s.scale.setScalar(size);parent.add(s);return s;
 }
 /* ---------- ortam ---------- */
 function skyDome(R){
  const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
   uniforms:{top:{value:new T.Color(R.sky[0])},mid:{value:new T.Color(R.sky[1])},bot:{value:new T.Color(R.sky[2])}},
   vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform vec3 top,mid,bot;varying vec3 vP;void main(){float h=vP.y;vec3 c=h>0.?mix(mid,top,pow(smoothstep(0.,.55,h),.7)):mix(mid,bot,smoothstep(0.,.15,-h));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  return new T.Mesh(new T.SphereGeometry(90,24,12),mat);
 }
 function terrain(R,lava){
  const geo=new T.PlaneGeometry(90,90,60,60);geo.rotateX(-Math.PI/2);
  const g=geo.toNonIndexed(),p=g.attributes.position,cols=[];
  const c=R.ground.map(x=>new T.Color(x)),lv=new T.Color('#ff5a1c');
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),d=Math.hypot(x*.75,(z+2)*.9),rise=Math.max(0,(d-8)/16);
   p.setY(i,(noise(x*.35,z*.35)-.5)*.35+rise*rise*(5+noise(x*.08,z*.08)*9));
  }
  for(let i=0;i<p.count;i+=3){
   const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3,n=noise(x*.5+7,z*.5);
   let col=c[n<.4?0:n<.7?1:2].clone().multiplyScalar(.85+hash(x,z)*.3);
   
   for(let k=0;k<3;k++)cols.push(col.r,col.g,col.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();
  const gt=noiseTex('ground');const gm=gt.map.clone(),gb=gt.bump.clone();gm.repeat.set(26,26);gb.repeat.set(26,26);gm.needsUpdate=gb.needsUpdate=true;
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,map:gm,bumpMap:gb,bumpScale:1.6,flatShading:true,roughness:.95}));
  m.receiveShadow=true;return m;
 }
 function farLayer(E,R,kind){
  const dark=new T.Color(R.fog).multiplyScalar(.55).getStyle();
  seed=11+region*7;
  for(let i=0;i<26;i++){
   const a=-Math.PI*.1-rnd()*Math.PI*.8,r=34+rnd()*14,x=Math.cos(a)*r,z=Math.sin(a)*r-4;
   if(kind==='forest'){for(let k=0;k<3;k++){const h=7+rnd()*7;part(E,Co(1+rnd(),h,5),M(dark),[x+k*2.2,h/2-1,z]);}}
   else if(kind==='tower'&&i%4===0){const h=10+rnd()*12;part(E,Cy(1.2,1.8,h,6),M(dark),[x,h/2-1,z]);part(E,Co(1.4,3,6),M(dark),[x,h,z]);}
   else{const h=9+rnd()*16;part(E,Co(5+rnd()*5,h,5),M(dark),[x,h/2-1.5,z],[0,rnd()*3,0]);if(kind==='bell'&&i%3===0)glow(E,R.glow,6,[x,h-1.5,z],.55);}
  }
  glow(E,R.glow,26,[R.sunPos[0]*3,10,-60],.55);
 }
 function grass(E,x,z,col,n=5){for(let k=0;k<n;k++)part(E,Co(.05,.35+rnd()*.3,3),M(col),[x+(rnd()-.5)*.6,.18,z+(rnd()-.5)*.6],[(rnd()-.5)*.5,0,(rnd()-.5)*.5]);}
 function rock(E,x,z,s,col){return part(E,Do(s),MT(col,'stone'),[x,s*.45,z],[rnd()*3,rnd()*3,rnd()*3],[1,.7+rnd()*.4,1]);}
 function brazier(E,x,z,R){
  part(E,Cy(.25,.15,.9,6),M('#3a3330',{m:.4,r:.6}),[x,.45,z]);
  part(E,Cy(.42,.25,.25,8),M('#4a3a30',{m:.5,r:.5}),[x,1,z]);
  const f=part(E,Co(.25,.6,5),M('#ffb35c',{e:'#ff8a2a',ei:2.2}),[x,1.35,z]);f.castShadow=false;
  glow(E,R.glow,2.6,[x,1.4,z],.8);
  const l=new T.PointLight(R.glow,12,9,1.6);l.position.set(x,1.7,z);E.add(l);E.userData.flames.push({f,l,base:12});
 }
 function props(E,R,kind){
  const S=c=>MT(c,'stone'),W=c=>MT(c,'wood');
  seed=3+region*13;
  const stone='#7c776c',dstone='#55524c',moss='#5c7a3a';
  if(kind==='stone'){
   // taş geçit kemeri düşmanların arkasında
   for(const sx of [-1,1]){part(E,B(1,4.4,1),S(stone),[sx*3.2,2.2,-8.5],[0,0,sx*.04]);part(E,B(1.3,.4,1.3),S(dstone),[sx*3.2,.2,-8.5]);}
   part(E,B(7.8,.9,1.2),S(stone),[0,4.7,-8.5],[0,0,.03]);
   part(E,B(1.4,.7,1.2),M('#c9965c',{e:'#ff9a4a',ei:.5}),[0,4.7,-7.9]);
   for(let i=0;i<9;i++){const sx=i%2?1:-1,x=sx*(5+rnd()*4),z=-7+rnd()*11,h=1.2+rnd()*2.4;part(E,B(.6+rnd()*.5,h,.5+rnd()*.4),S(i%3?stone:dstone),[x,h/2-.1,z],[0,rnd()*2,(rnd()-.5)*.3]);}
   for(let i=0;i<22;i++)grass(E,(rnd()-.5)*18,-8+rnd()*15,i%2?'#7d8a48':'#a39150');
   for(let i=0;i<8;i++)rock(E,(rnd()>.5?1:-1)*(4+rnd()*5),-6+rnd()*12,.3+rnd()*.5,dstone);
  }
  if(kind==='forest'){
   for(let i=0;i<16;i++){
    const sx=i%2?1:-1,x=sx*(4.6+rnd()*6),z=-12+rnd()*16,h=4+rnd()*5,t=grp(E,[x,0,z],[0,rnd()*3,(rnd()-.5)*.12]);
    part(t,Cy(.12,.32,h,6),W('#231a15'),[0,h/2,0]);
    for(let b=0;b<3;b++)part(t,Cy(.04,.09,1.6,4),W('#231a15'),[0,h*(.5+b*.15),0],[0,b*2.1,.9],1);
    if(i%3===0)part(t,Ic(1.1,0),M(moss),[0,h,0],[0,0,0],[1,.7,1]);
    if(i%4===1){part(t,B(.08,.6,.3),M('#ff7a2a',{e:'#ff5a1a',ei:1.6}),[.2,1.2,0]);glow(t,R.glow,1.2,[.3,1.2,0],.6);}
   }
   for(let i=0;i<5;i++)part(E,Cy(.25,.3,3,6),W('#2b201a'),[(rnd()>.5?1:-1)*(3.5+rnd()*3),.25,-5+rnd()*8],[0,rnd()*3,Math.PI/2]);
   for(let i=0;i<18;i++)grass(E,(rnd()-.5)*16,-8+rnd()*14,i%2?'#4a5a2a':'#5d4a30',3);
   brazier(E,4.2,-3,R);
  }
  if(kind==='tower'){
   const tw=grp(E,[-5.5,0,-9]);
   part(tw,Cy(2.4,2.8,7,8),S(stone),[0,3.5,0]);
   for(let k=0;k<8;k++){const h=1+rnd()*3;part(tw,B(1.1,h,.8),S(stone),[Math.cos(k*.8)*2.3,7+h/2,Math.sin(k*.8)*2.3],[0,-k*.8,0]);}
   part(tw,B(1,1.6,.3),M('#ffcf8a',{e:'#ffb060',ei:1.4}),[1.4,4.5,2.1],[0,.5,0]);
   glow(tw,'#ffc070',2.5,[1.5,4.5,2.3],.6);
   for(let i=0;i<14;i++)part(E,B(.5+rnd()*.7,.4+rnd()*.5,.5+rnd()*.6),S(i%2?stone:dstone),[(rnd()>.5?1:-1)*(3.6+rnd()*5),.2,-7+rnd()*12],[rnd(),rnd()*3,rnd()*.4]);
   for(const sx of [-1,1])part(E,B(.8,3+rnd()*2,.8),S(dstone),[sx*6.5,1.6,-4.5],[0,0,sx*.15]);
   brazier(E,-3.6,-2.2,R);brazier(E,3.8,-5,R);
   for(let i=0;i<10;i++)grass(E,(rnd()-.5)*16,-8+rnd()*14,'#6a6a5a',3);
  }
  if(kind==='bell'){
   const fr=grp(E,[0,0,-9.5]);
   for(const sx of [-1,1])part(fr,B(.9,7,.9),W('#2a1a14'),[sx*4,3.5,0],[0,0,sx*-.06]);
   part(fr,B(9.5,.8,1),W('#2a1a14'),[0,7,0],[0,0,.05]);
   for(let i=0;i<14;i++){const h=1.5+rnd()*3.5;part(E,Co(.4+rnd()*.5,h,4),M('#1a1210',{r:.3,m:.3}),[(rnd()>.5?1:-1)*(4+rnd()*6),h/2-.2,-9+rnd()*14],[(rnd()-.5)*.4,0,(rnd()-.5)*.4]);}
   for(let i=0;i<6;i++){const a=rnd()*6.3,r=4+rnd()*7;part(E,B(.08,.05,1.5+rnd()*2.5),M('#ff6a1c',{e:'#ff4a0a',ei:2.4}),[Math.cos(a)*r,.03,Math.sin(a)*r-2],[0,a,0]).castShadow=false;}
   brazier(E,-4.4,-1.5,R);brazier(E,4.4,-1.5,R);
  }
  // ön plan · kameraya yakın çerçeve
  for(const sx of [-1,1]){
   rock(E,sx*(3.4+rnd()),6.5+rnd(),.7+rnd()*.4,kind==='bell'?'#1d1412':dstone);
   if(kind==='stone'||kind==='tower')grass(E,sx*3,6.2,'#8a8a50',6);
   if(kind==='forest'){const t=grp(E,[sx*3.9,0,5.6]);part(t,Cy(.5,.7,1.4,6),W('#1e1612'),[0,.7,0]);}
   if(kind==='bell')part(E,Co(.5,2.4,4),M('#1a1210',{r:.3,m:.3}),[sx*3.6,1.1,5.8],[0,0,sx*-.25]);
  }
 }
 /* ---------- hikâye izleri: kapılardaki kül işareti, kule duvarındaki el izi ---------- */
 let clueKey='',clueHits=[];
 function clueTex(kind){
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  x.fillStyle='#fff';x.strokeStyle='#fff';x.lineCap='round';x.shadowColor='#fff';x.shadowBlur=8;
  if(kind==='hand'){x.beginPath();x.ellipse(64,80,24,28,0,0,6.3);x.fill();
   [[34,48,-.5,9,20],[48,34,-.2,9,24],[64,30,0,9,26],[80,34,.2,9,24],[96,58,.75,9,18]].forEach(([fx,fy,r,w,h])=>{x.beginPath();x.ellipse(fx,fy,w,h,r,0,6.3);x.fill();});
   x.globalCompositeOperation='destination-out';x.lineWidth=4;x.beginPath();x.arc(64,82,9,0,6.3);x.stroke();}
  else{x.lineWidth=9;x.beginPath();x.arc(64,64,40,0,6.3);x.stroke();x.beginPath();x.moveTo(64,30);x.lineTo(64,98);x.moveTo(40,52);x.lineTo(88,76);x.stroke();}
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx;
 }
 function decal(parent,kind,color,size,p,r,id){
  const m=new T.Mesh(new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map:clueTex(kind),color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));
  m.position.set(...p);m.rotation.set(...r);parent.add(m);glow(parent,color,size*1.6,p,.35);
  const hit=new T.Mesh(new T.PlaneGeometry(size*2.2,size*2.2),new T.MeshBasicMaterial({visible:false}));hit.position.set(...p);hit.rotation.set(...r);parent.add(hit);
  clueHits.push({id,hit,anchor:m,mat:m.material});return m;
 }
 function buildClues(v){
  const k=region+':'+(v.clues?.forest?1:0)+(v.clues?.tower?1:0);if(k===clueKey||!env)return;clueKey=k;
  const old=env.getObjectByName('clues');if(old)env.remove(old);clueHits=[];
  const G=new T.Group();G.name='clues';env.add(G);const R=REGIONS[region];
  if(R.props==='forest'&&v.clues?.forest){
   // yarı yıkık kapı; üstünde kül işareti
   for(const [x,z,ry,s] of [[-4.3,-6.6,.45,1],[5.2,-9.4,-.35,.8]]){
    const d=grp(G,[x,0,z],[0,ry,0]);d.scale.setScalar(s);const W=MT('#2a1e17','wood');
    part(d,B(.3,3,.3),W,[-1,1.5,0]);part(d,B(.3,2.4,.3),W,[1,1.2,0],[0,0,-.08]);part(d,B(2.6,.3,.35),W,[0,3,0],[0,0,.1]);
    part(d,B(1.4,2.2,.12),W,[-.25,1.1,.05],[0,.5,.06]);
    if(s===1)decal(d,'mark','#ffb070',.75,[-.25,1.55,.16],[0,.5,0],'forest');else decal(d,'mark','#ffb070',.6,[-.25,1.55,.16],[0,.5,0],'forest2');
   }
  }
  if(R.props==='tower'&&v.clues?.tower){
   const a=.45,r=2.62;decal(G,'hand','#ff7a3a',.9,[-5.5+Math.sin(a)*r,3.1,-9+Math.cos(a)*r],[0,a,0],'tower');
  }
 }
 function pickClue(cx,cy){
  if(!renderer||!clueHits.length)return null;const r=stage.getBoundingClientRect();
  ray.setFromCamera(new T.Vector2((cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1),camera);
  const hits=ray.intersectObjects(clueHits.map(c=>c.hit),false);if(!hits[0])return null;return clueHits.find(c=>c.hit===hits[0].object).id.replace(/2$/,'');
 }
 function buildRegion(i){
  clueKey='';
  if(env){scene.remove(env);env.traverse(o=>{o.geometry?.dispose?.();});}
  region=i;const R=REGIONS[i];env=new T.Group();env.userData.flames=[];scene.add(env);
  scene.fog=new T.Fog(R.fog,R.fogNear,R.fogFar);
  env.add(skyDome(R));env.add(terrain(R,R.props==='bell'));
  const h=new T.HemisphereLight(R.hemi[0],R.hemi[1],R.hemi[2]);env.add(h);
  const sun=new T.DirectionalLight(R.sun,R.sunI);sun.position.set(-5,11,7);sun.castShadow=true;
  sun.shadow.mapSize.set(quality>1?2048:1024,quality>1?2048:1024);sun.shadow.radius=3;Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:40});sun.shadow.bias=-.0008;sun.shadow.normalBias=.02;env.add(sun);
  const rim=new T.DirectionalLight(R.rim,1.6);rim.position.set(...R.sunPos);env.add(rim);
  farLayer(env,R,R.props);props(env,R,R.props);
  // parçacıklar
  const N=R.motes==='ember'?260:R.motes==='ash'?320:140,pos=new Float32Array(N*3),vel=new Float32Array(N);
  for(let k=0;k<N;k++){pos[k*3]=(Math.random()-.5)*20;pos[k*3+1]=Math.random()*9;pos[k*3+2]=(Math.random()-.5)*20-2;vel[k]=.3+Math.random()*.7;}
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const col={ember:'#ff8a3a',ash:'#b9b0a8',dust:'#ffe0b0'}[R.motes];
  particles=new T.Points(pg,new T.PointsMaterial({map:glowTex,color:col,size:R.motes==='ash'?.13:.11,transparent:true,opacity:R.motes==='dust'?.5:.85,depthWrite:false,blending:R.motes==='ash'?1:T.AdditiveBlending}));
  particles.userData={vel,kind:R.motes};env.add(particles);
 }
 /* ---------- karakterler ---------- */
 // Ton dağılımı: sevimli/tıknaz (Druid, Mage, Shaman, İs Güvesi, Bataklık Feneri) · sert/karanlık (Warrior, Warlock, Hunter, Taş Nöbetçi, Köz Tazısı, Taş Kök, Kor Dokumacı, Kor Çanı, Kül Yankısı) · kahramanca (Paladin)
 function humanoid(o){
  const g=new T.Group(),rig={},b=o.bulk||1,hd=o.head||1,leg=o.leg??.62,tl=o.torso??.74;
  const skin=M(o.skin||'#d8ae86'),cloth=M(o.cloth),trim=M(o.trim||'#3b2d22'),boot=M(o.boot||'#2a201a');
  rig.body=grp(g);
  if(o.robe){rig.skirt=part(rig.body,Cy(.3*b,(o.flare||.52)*b,leg+.16,9),cloth,[0,(leg+.16)/2,0]);}
  else for(const sx of [-1,1]){const l=grp(rig.body,[sx*.14*b,leg,0]);part(l,SMOOTH?Ca(.105*b,leg-.2*b):B(.2*b,leg,.24),M(o.legc||'#3a2e26'),[0,-leg/2,0]);part(l,B(.24*b,.13,.32),boot,[0,-leg+.06,.04]);rig[sx<0?'legL':'legR']=l;}
  rig.torso=grp(rig.body,[0,leg,0]);if(o.hunch)rig.torso.rotation.x=o.hunch;
  part(rig.torso,o.round?new T.SphereGeometry(.4*b,9,7):Cy(.36*b,.25*b,tl,7),cloth,[0,o.round?.32:tl/2,0],[0,0,0],o.round?[1,.95,.9]:1);
  part(rig.torso,Cy(.27*b,.27*b,.1,8),trim,[0,.06,0]);
  rig.head=grp(rig.torso,[0,(o.round?.62:tl+.04),0]);rig.head.scale.setScalar(hd);
  rig.face=part(rig.head,o.round?new T.SphereGeometry(.2,10,8):Ic(.2,0),skin,[0,.17,0]);
  if(o.eyes){const em=M(o.eyes,{e:o.eyeGlow||'#000',ei:o.eyeGlow?2.4:0,r:.2});for(const sx of [-1,1])part(rig.head,new T.SphereGeometry(o.eyeR||.045,6,5),em,[sx*.075,.18,.18]);}
  const sw=o.round?.4:.42;
  for(const sx of [-1,1]){
   const p=grp(rig.torso,[sx*sw*b,o.round?.5:tl-.08,0]);
   part(p,SMOOTH?Ca(.085*b,.34):B(.16*b,.5,.18),cloth,[0,-.23,0]);
   part(p,Ic(.085,0),skin,[0,-.52,0]);
   rig[sx<0?'armL':'armR']=p;
  }
  g.userData.rig=rig;return {g,rig};
 }
 const cape=(parent,w,h,col,p=[0,.6,-.22])=>{const g=grp(parent,p,[.12,0,0]);const geo=new T.PlaneGeometry(w,h,3,4);const pp=geo.attributes.position;for(let i=0;i<pp.count;i++){const y=pp.getY(i);if(y<-h/2+.01)pp.setY(i,y+(i%2?.12:0));pp.setZ(i,Math.abs(pp.getX(i))*.15);}geo.computeVertexNormals();part(g,geo,M(col,{ds:true}),[0,-h/2,0]);return g;};
 const HERO={
  Warrior(){ // sert · kapalı miğfer, kor vizörü, yırtık pelerin
   const iron=M('#4f5258',{m:.7,r:.38}),dark=M('#2e2f33',{m:.6,r:.45}),ember=M('#ffb070',{e:'#ff6a1a',ei:2.4});
   const {g,rig}=humanoid({cloth:'#5a2a22',trim:'#d88965',bulk:1.42,leg:.7,head:.95,legc:'#3a3332',boot:'#26272b'});
   part(rig.torso,Cy(.44,.34,.5,8),iron,[0,.55,0]);
   for(const sx of [-1,1]){part(rig.torso,Ic(.26,0),iron,[sx*.55,.68,0],[0,0,0],[1.2,.8,1]);for(let k=0;k<2;k++)part(rig.torso,Co(.05,.28,4),dark,[sx*(.6+k*.08),.88,-.05+k*.1],[0,0,sx*-.6]);}
   part(rig.head,Cy(.24,.26,.42,8),iron,[0,.2,0]);part(rig.head,Co(.25,.15,8),iron,[0,.48,0]);
   part(rig.head,B(.34,.045,.05),ember,[0,.24,.24]);part(rig.head,B(.045,.16,.05),ember,[0,.17,.24]);
   for(const sx of [-1,1]){const h=grp(rig.head,[sx*.24,.32,0],[0,0,sx*-1.1]);part(h,Co(.07,.36,5),M('#e6d6b8'),[0,.17,0]);part(h,Co(.045,.2,5),M('#e6d6b8'),[0,.42,-.04],[-.5,0,0]);}
   glow(rig.head,'#ff7a2a',.55,[0,.22,.3],.7);
   cape(rig.torso,.9,1.25,'#4a1c18',[0,.75,-.28]);
   const ham=grp(rig.armR,[0,-.55,.05],[.25,0,0]);part(ham,Cy(.045,.045,1.6,6),M('#3a2a1e'),[0,.25,0]);
   part(ham,B(.56,.34,.34),iron,[0,1.02,0]);part(ham,Co(.1,.24,4),dark,[.38,1.02,0],[0,0,-Math.PI/2]);part(ham,B(.58,.07,.36),ember,[0,1.02,0]);
   const sh=grp(rig.armL,[-.1,-.36,.14]);part(sh,Cy(.44,.44,.09,10),M('#3a2c22'),[0,0,0],[Math.PI/2,0,0]);part(sh,new T.TorusGeometry(.44,.04,4,16),iron,[0,0,.02]);part(sh,Co(.09,.24,6),iron,[0,0,.16],[Math.PI/2,0,0]);
   // kırık anahtar · belde; ilk hikâye parçası açılınca hafifçe parlar
   const keyMat=M('#9a8a6a',{m:.8,r:.35,e:'#ff9a4a',ei:0});const kg=grp(rig.torso,[.36,.04,.33],[0,0,.35]);
   part(kg,new T.TorusGeometry(.055,.016,4,10),keyMat,[0,0,0]);part(kg,B(.025,.14,.025),keyMat,[0,-.12,0]);part(kg,B(.05,.025,.025),keyMat,[.03,-.17,0]);
   return {g,h:2.35,glow:[ember],tone:'sert',keyMat};},
  Paladin(){ // kahramanca · hale, kule kalkanı, sorguç
   const plate=M('#dcd6c8',{m:.72,r:.28}),gold=M('#ffcc75',{m:.65,r:.3}),rune=M('#ffd47a',{e:'#ffc04a',ei:2.2,ds:true});
   const {g,rig}=humanoid({cloth:'#e8e0cc',trim:'#ffcc75',bulk:1.2,leg:.68,legc:'#9a948a',boot:'#7a6a50'});
   part(rig.torso,Cy(.4,.3,.48,8),plate,[0,.52,0]);part(rig.torso,B(.32,.5,.06),M('#2a4a8a'),[0,.3,.3]);part(rig.torso,new T.RingGeometry(.05,.09,6),rune,[0,.42,.34]).castShadow=false;
   for(const sx of [-1,1])part(rig.torso,new T.SphereGeometry(.22,8,6,0,Math.PI*2,0,Math.PI/2),plate,[sx*.46,.66,0]);
   part(rig.head,Cy(.2,.22,.38,9),plate,[0,.2,0]);part(rig.head,B(.05,.2,.04),M('#1a1a1a'),[0,.2,.21]);part(rig.head,B(.22,.04,.04),M('#1a1a1a'),[0,.24,.21]);
   const pl=grp(rig.head,[0,.42,-.02]);for(let k=0;k<4;k++)part(pl,Co(.06,.45-k*.05,5),M('#c0392b'),[0,.1,-k*.08],[-.5-k*.25,0,0]);
   const halo=part(rig.head,new T.TorusGeometry(.34,.025,5,28),M('#ffd47a',{e:'#ffbe4a',ei:1.8}),[0,.72,-.05],[Math.PI/2.3,0,0]);halo.castShadow=false;
   const sh=grp(rig.armL,[-.12,-.4,.17]);part(sh,B(.66,1.12,.1),plate,[0,0,0]);part(sh,B(.7,.08,.13),gold,[0,.55,0]);part(sh,B(.7,.08,.13),gold,[0,-.55,0]);part(sh,B(.08,1.1,.13),gold,[0,0,0]);
   const r=part(sh,new T.RingGeometry(.13,.22,6),rune,[0,.12,.07]);r.castShadow=false;glow(sh,'#ffcc6a',.9,[0,.12,.12],.5);
   const sw=grp(rig.armR,[0,-.55,.08],[.3,0,0]);part(sw,B(.06,1.05,.12),M('#e8eef2',{m:.8,r:.2}),[0,.62,0]);part(sw,B(.34,.06,.1),gold,[0,.1,0]);
   cape(rig.torso,.75,1.1,'#2a4a8a',[0,.75,-.25]);
   return {g,h:2.3,glow:[rune],tone:'kahraman'};},
  Druid(){ // sevimli · yuvarlak yosun bekçisi, mantar, küçük boynuz
   const moss=M('#6d9a45'),dmoss=M('#4a6e30'),leaf=M('#a5ce83'),seedM=M('#e8ffb0',{e:'#bfff6a',ei:2.4});
   const {g,rig}=humanoid({cloth:'#5a7e38',trim:'#8a6a3a',bulk:1.5,robe:true,flare:.6,leg:.34,round:true,head:1.55,skin:'#c8a07a',eyes:'#1a1410',eyeR:.05});
   part(rig.torso,new T.SphereGeometry(.5,9,7),moss,[0,.42,-.06],[0,0,0],[1.05,.75,1]);
   for(let k=0;k<7;k++)part(rig.torso,Ic(.12,0),k%2?leaf:dmoss,[Math.cos(k*.9)*.48,.55+Math.sin(k*2)*.08,Math.sin(k*.9)*.4-.05]);
   part(rig.head,new T.SphereGeometry(.24,10,8,0,Math.PI*2,0,Math.PI/2),dmoss,[0,.2,-.01]);
   part(rig.head,Ic(.035,0),M('#e88a6a'),[0,.15,.21]);
   for(const sx of [-1,1]){const a=grp(rig.head,[sx*.14,.36,0],[0,0,sx*-.45]);part(a,Cy(.025,.035,.3,5),M('#e8d6b0'),[0,.15,0]);part(a,Cy(.02,.025,.14,4),M('#e8d6b0'),[sx*.06,.24,0],[0,0,sx*-.9]);part(a,Ic(.05,0),leaf,[0,.32,0]);}
   const mush=grp(rig.torso,[.36,.82,0]);part(mush,Cy(.03,.04,.12,5),M('#efe6d0'),[0,.06,0]);part(mush,new T.SphereGeometry(.1,8,6,0,Math.PI*2,0,Math.PI/2),M('#d0502a'),[0,.11,0]);
   const st=grp(rig.armR,[0,-.52,.05]);part(st,Cy(.04,.05,1.7,5),M('#6a4a2a'),[0,.3,0]);
   for(let k=0;k<5;k++)part(st,Ic(.12,0),k%2?leaf:moss,[Math.cos(k*1.3)*.14,1.15+k*.03,Math.sin(k*1.3)*.14]);
   part(st,Ic(.07,1),seedM,[0,1.2,.06]);glow(st,'#c8ff7a',.8,[0,1.2,.06],.75);
   return {g,h:1.95,glow:[seedM],tone:'sevimli'};},
  Hunter(){ // sert · maske, uzun pelerin, karga
   const dark=M('#2a3320'),cloak=M('#33402a'),eye=M('#d8ffb0',{e:'#9aff4a',ei:2.6});
   const {g,rig}=humanoid({cloth:'#3d4a2c',trim:'#b4cc78',bulk:.86,leg:.78,head:.95,legc:'#2e2820',boot:'#201a14'});
   part(rig.head,Co(.28,.58,7),cloak,[0,.3,-.04]);part(rig.head,B(.34,.12,.1),dark,[0,.1,.15]);
   for(const sx of [-1,1])part(rig.head,B(.07,.025,.02),eye,[sx*.07,.2,.2]);
   cape(rig.torso,.8,1.5,'#2a3420',[0,.7,-.22]);
   const q=grp(rig.torso,[.18,.5,-.24],[0,0,-.35]);part(q,Cy(.08,.07,.62,6),M('#5a3a22'),[0,0,0]);for(let k=0;k<4;k++)part(q,Co(.035,.16,3),M('#1a1a1a'),[(k-1.5)*.035,.4,0]);
   const bow=grp(rig.armL,[-.02,-.5,.12]);part(bow,new T.TorusGeometry(.72,.035,4,16,Math.PI),M('#4a3020'),[0,0,0],[0,Math.PI/2,Math.PI/2]);
   for(const sy of [-1,1])part(bow,Co(.05,.18,4),M('#d8d0b0'),[0,sy*.74,0],[sy>0?0:Math.PI,0,0]);
   part(bow,Cy(.006,.006,1.44,3),M('#efe8d8'),[0,0,0]);
   const crow=grp(rig.torso,[-.3,.86,0]);part(crow,Ic(.11,0),M('#141414'),[0,.05,0],[0,0,0],[1,.9,1.3]);part(crow,Ic(.07,0),M('#141414'),[0,.15,.1]);part(crow,Co(.025,.1,3),M('#c8a040'),[0,.14,.2],[Math.PI/2,0,0]);
   part(crow,B(.22,.02,.12),M('#1e1e22',{ds:true}),[0,.06,-.12],[.4,0,0]);part(crow,Ic(.015,0),M('#ff4a2a',{e:'#ff2a0a',ei:2}),[.03,.17,.15]);
   g.userData.crow=crow;
   return {g,h:2.3,glow:[eye],tone:'sert'};},
  Warlock(){ // sert · uzun, koç boynuzu, kafatası yüz
   const robe=M('#2a1834'),bone=M('#e6dccb'),eye=M('#f0c8ff',{e:'#b44aff',ei:2.8}),chain=M('#5a5560',{m:.7,r:.4});
   const {g,rig}=humanoid({cloth:'#3a2048',trim:'#d399dc',robe:true,flare:.62,leg:.82,bulk:.95,head:.95,skin:'#d8ccc0'});
   for(let k=0;k<8;k++)part(rig.body,Co(.12,.3,3),robe,[Math.cos(k*.8)*.5,.05,Math.sin(k*.8)*.5],[Math.PI,0,0]);
   part(rig.torso,Cy(.42,.3,.4,7,1),robe,[0,.75,-.05]);
   part(rig.head,new T.SphereGeometry(.21,8,6),bone,[0,.17,0],[0,0,0],[1,1.1,1]);
   for(const sx of [-1,1]){part(rig.head,new T.SphereGeometry(.05,6,5),M('#120a16'),[sx*.075,.18,.16]);part(rig.head,Ic(.025,0),eye,[sx*.075,.18,.19]);}
   for(const sx of [-1,1]){const h=grp(rig.head,[sx*.17,.3,-.02]);part(h,new T.TorusGeometry(.13,.045,5,10,Math.PI*1.4),M('#3a2a22'),[sx*.08,0,0],[0,Math.PI/2,sx>0?-.6:.6+Math.PI]);}
   part(rig.head,Co(.32,.5,7),robe,[0,.35,-.08],[-.25,0,0]);
   for(let k=0;k<5;k++)part(rig.torso,new T.TorusGeometry(.05,.015,3,6),chain,[-.25+k*.12,.35-Math.sin(k/4*Math.PI)*.15,.3],[0,k%2?Math.PI/2:0,0]);
   const orb=grp(g,[.6,1.8,.2]);const om=part(orb,Ic(.15,1),M('#c88aff',{e:'#9a3aff',ei:2.6}));glow(orb,'#b45cff',1.3,[0,0,0],.85);
   for(let k=0;k<3;k++)part(orb,new T.TorusGeometry(.24+k*.04,.008,3,16),M('#d8a8ff',{e:'#9a3aff',ei:1.6}),[0,0,0],[k,k*.7,0]);
   g.userData.orbit={o:orb,r:.65,y:1.85,s:1.2};
   return {g,h:2.45,glow:[om.material,eye],tone:'sert'};},
  Mage(){ // sevimli · minik gövde, dev bükük şapka, atkı, gözler
   const hat=M('#2c4f8a'),band=M('#cfeaf5'),cr=M('#bff0ff',{e:'#5ad8ff',ei:2,op:.88});
   const {g,rig}=humanoid({cloth:'#3d6aa0',trim:'#cfeaf5',robe:true,leg:.34,bulk:1.15,round:true,head:1.5,skin:'#f0c8a0',eyes:'#1a1820',eyeR:.045});
   part(rig.head,Cy(.48,.48,.05,12),hat,[0,.31,0]);
   const tip=grp(rig.head,[0,.33,0]);part(tip,Co(.27,.55,9),hat,[0,.27,0]);const t2=grp(tip,[0,.52,0],[-.5,0,0]);part(t2,Co(.13,.4,8),hat,[0,.15,0]);part(t2,new T.SphereGeometry(.05,6,5),M('#ffe27a',{e:'#ffc04a',ei:2}),[0,.36,0]);
   part(rig.head,Cy(.28,.28,.07,12),band,[0,.36,0]);
   part(rig.torso,new T.TorusGeometry(.22,.07,5,10),M('#e04a4a'),[0,.62,0],[Math.PI/2,0,0]);part(rig.torso,B(.1,.38,.05),M('#e04a4a'),[.12,.42,.25],[0,0,.2]);
   const st=grp(rig.armR,[0,-.52,.05]);part(st,Cy(.03,.035,1.35,6),M('#cfd8e0',{m:.5}),[0,.2,0]);
   part(st,Oc(.15),cr,[0,.98,0],[0,0,0],[1,1.6,1]);glow(st,'#7ae4ff',.9,[0,.98,0],.7);
   const ring=grp(g,[0,1.15,0]);for(let k=0;k<4;k++)part(ring,Oc(.08),M('#d8f8ff',{e:'#6ad8ff',ei:2.2}),[Math.cos(k*1.57)*.62,Math.sin(k*1.4)*.15,Math.sin(k*1.57)*.62],[0,0,0],[1,1.9,1]);
   g.userData.spin=ring;
   return {g,h:2.2,glow:[cr],tone:'sevimli'};},
  Shaman(){ // sevimli · büyük ahşap maske, tüy taç, yağmur bulutu
   const mask=M('#d9b37a'),paint=M('#2a8a7a'),fur=M('#8a6a4a'),eye=M('#9ffff0',{e:'#3affd8',ei:2.6});
   const {g,rig}=humanoid({cloth:'#2f6a5e',trim:'#71d6bc',bulk:1.2,leg:.36,round:true,head:1.45,skin:'#b0805a',legc:'#4a3a2a'});
   part(rig.torso,Cy(.5,.42,.22,8),fur,[0,.6,0]);
   part(rig.head,B(.4,.44,.12),mask,[0,.16,.15]);part(rig.head,B(.4,.06,.13),paint,[0,.28,.16]);part(rig.head,B(.06,.2,.13),paint,[0,.04,.16]);
   for(const sx of [-1,1])part(rig.head,new T.CircleGeometry(.05,6),eye,[sx*.09,.17,.215]);
   for(let k=-3;k<=3;k++)part(rig.head,Co(.045,.42-Math.abs(k)*.04,3),M(k%2?'#71d6bc':'#f0e0b0'),[k*.065,.48,-.02],[0,0,-k*.22]);
   const st=grp(rig.armR,[0,-.52,.05]);part(st,Cy(.035,.045,1.45,5),M('#5a4028'),[0,.2,0]);
   for(let k=0;k<3;k++)part(st,B(.18,.14,.18),M(k%2?'#71d6bc':'#8a6a4a'),[0,.72+k*.15,0],[0,k*.5,0]);
   const orb=part(st,Ic(.12,1),M('#aefcff',{e:'#3ad8ff',ei:2}),[0,1.18,0]);glow(st,'#5ae8ff',.85,[0,1.18,0],.7);
   const cloud=grp(g,[0,2.25,0]);const cm=M('#dfe8ec',{op:.9});
   for(const [x,y,r] of [[0,0,.2],[.18,-.02,.15],[-.18,-.03,.15],[.08,.1,.13]])part(cloud,new T.SphereGeometry(r,8,6),cm,[x,y,0]).castShadow=false;
   const drops=[];for(let k=0;k<4;k++){const d=part(cloud,B(.015,.08,.015),M('#8adcff',{e:'#4ab8ff',ei:1.5}),[(k-1.5)*.1,-.2,0]);d.castShadow=false;drops.push(d);}
   g.userData.cloud={c:cloud,drops};
   return {g,h:2.4,glow:[eye,orb.material],tone:'sevimli'};},
  Rogue(){ // sert/çevik · kapüşon, yarım maske, çift hançer, uçuşan atkı
   const cloak=M('#2a2838'),dark=M('#18161f'),steel=M('#c8ccd8',{m:.8,r:.25}),eye=M('#e8dcff',{e:'#a07aff',ei:2.8}),poison=M('#b8ff7a',{e:'#6adf2a',ei:2});
   const {g,rig}=humanoid({cloth:'#34324a',trim:'#b7b2d6',bulk:.84,leg:.76,head:.92,legc:'#22202c',boot:'#141218'});
   part(rig.torso,B(.5,.36,.34),M('#4a3a30'),[0,.48,0],[0,0,.5]);
   part(rig.head,Co(.27,.55,7),cloak,[0,.29,-.05],[-.1,0,0]);part(rig.head,B(.36,.14,.12),dark,[0,.08,.14]);
   for(const sx of [-1,1])part(rig.head,B(.08,.025,.02),eye,[sx*.07,.19,.2],[0,0,sx*-.2]);
   const sc=grp(rig.torso,[.1,.68,-.18]);part(sc,B(.16,.7,.03),M('#7a3a4a',{ds:true}),[.1,-.3,-.05],[.5,.3,-.5]);
   for(const [arm,sx] of [[rig.armL,-1],[rig.armR,1]]){const d=grp(arm,[0,-.56,.08],[1.3,0,sx*.2]);part(d,B(.05,.08,.05),M('#3a2a20'),[0,0,0]);part(d,B(.06,.04,.14),steel,[0,.04,0]);part(d,Co(.05,.46,4),steel,[0,.3,0]);part(d,B(.012,.3,.012),poison,[0,.26,.03]).castShadow=false;}
   cape(rig.torso,.62,1.1,'#22202c',[0,.72,-.24]);
   glow(rig.head,'#a07aff',.45,[0,.19,.26],.6);
   return {g,h:2.2,glow:[eye,poison],tone:'sert'};}
 };
 const FOE={
  stone(){ // sert
   const g=new T.Group(),rig={};rig.body=grp(g);
   const st=M('#8a7d70'),dk=M('#5a5049'),rune=M('#ffcf8a',{e:'#ff8a2a',ei:2.4}),moss=M('#5c7a3a');
   for(const sx of [-1,1])part(rig.body,B(.5,.85,.55),dk,[sx*.38,.42,0],[0,sx*.1,0]);
   rig.torso=grp(rig.body,[0,.85,0]);part(rig.torso,Do(.78),st,[0,.55,0],[.2,.3,0],[1.15,1,.85]);
   part(rig.torso,B(.08,.6,.05),rune,[-.12,.55,.6],[0,0,.3]).castShadow=false;part(rig.torso,B(.08,.4,.05),rune,[.15,.7,.6],[0,0,-.4]).castShadow=false;
   part(rig.torso,Ic(.32,0),moss,[.4,1.1,-.2],[0,0,0],[1.2,.4,1]);part(rig.torso,Ic(.22,0),moss,[-.45,1.0,.1],[0,0,0],[1,.35,1]);
   rig.head=grp(rig.torso,[0,1.3,.12]);part(rig.head,B(.5,.36,.46),dk,[0,.1,0],[0,0,.05]);part(rig.head,B(.36,.07,.05),rune,[0,.12,.24]);
   glow(rig.head,'#ff9a3a',.8,[0,.12,.32],.65);
   for(const sx of [-1,1]){const a=grp(rig.torso,[sx*.9,.85,0]);part(a,Do(.34),dk,[0,-.2,0]);part(a,Do(.42),st,[0,-.8,.05]);rig[sx<0?'armL':'armR']=a;}
   const pil=grp(rig.armL,[-.1,-.9,.2],[0,0,.1]);part(pil,B(.5,1.2,.25),M('#9a9080'),[0,.2,0]);part(pil,B(.08,.5,.03),rune,[0,.25,.14]).castShadow=false;
   return {g,h:2.6,rig,glow:[rune]};},
  moth(){ // sevimli-ürkütücü · tüylü, iri gözlü
   const g=new T.Group(),rig={};rig.body=grp(g,[0,1.35,0]);
   const fluff=M('#c8a8a0'),body=M('#7a5a58'),eye=M('#1a1010',{r:.15}),shine=M('#fff',{e:'#fff',ei:1.5});
   part(rig.body,new T.SphereGeometry(.2,10,8),body,[0,-.05,-.18],[0,0,0],[1,1,1.8]);
   part(rig.body,Ic(.26,1),fluff,[0,.1,.15]);
   rig.head=grp(rig.body,[0,.18,.34]);part(rig.head,new T.SphereGeometry(.18,10,8),fluff,[0,0,0]);
   for(const sx of [-1,1]){part(rig.head,new T.SphereGeometry(.085,10,8),eye,[sx*.09,.02,.12]);part(rig.head,new T.SphereGeometry(.025,6,5),shine,[sx*.07,.06,.2]);
    const an=grp(rig.head,[sx*.06,.14,.05],[-.3,0,sx*-.5]);part(an,Cy(.008,.008,.35,3),M('#3a2a2a'),[0,.17,0]);for(let k=0;k<4;k++)part(an,B(.12-k*.02,.01,.02),M('#5a4040'),[0,.1+k*.06,0]);}
   const wing=new T.Shape();wing.moveTo(0,0);wing.bezierCurveTo(.45,.65,1.15,.7,1.2,.22);wing.bezierCurveTo(1.15,-.3,.55,-.55,0,-.08);
   const low=new T.Shape();low.moveTo(0,0);low.bezierCurveTo(.3,-.15,.75,-.35,.65,-.7);low.bezierCurveTo(.4,-.75,.1,-.4,0,-.05);
   rig.wings=[];
   for(const sx of [-1,1]){const w=grp(rig.body,[sx*.1,.08,0]);
    part(w,new T.ShapeGeometry(wing),M('#c09090',{ds:true}),[0,0,0],[-Math.PI/2,0,0],[sx,1,1]);
    part(w,new T.ShapeGeometry(low),M('#9a6a6a',{ds:true}),[0,-.01,0],[-Math.PI/2,0,0],[sx,1,1]);
    part(w,new T.CircleGeometry(.16,10),M('#3a2020',{ds:true}),[sx*.68,.012,-.25],[-Math.PI/2,0,0]);part(w,new T.CircleGeometry(.07,8),M('#ffd0a0',{e:'#ff8a4a',ei:1.4,ds:true}),[sx*.68,.016,-.25],[-Math.PI/2,0,0]);
    w.userData.sx=sx;rig.wings.push(w);}
   g.userData.float=1.35;return {g,h:2,rig,tone:'sevimli'};},
  wolf(){ // sert · ince, uzun burun, kor yelesi
   const g=new T.Group(),rig={};rig.body=grp(g,[0,.62,0]);
   const fur=M('#6a4434'),dfur=M('#3a2820'),ember=M('#ff8a3a',{e:'#ff4a0a',ei:2.4}),bone=M('#e8dcc8');
   part(rig.body,B(.5,.48,1.1),fur,[0,.18,0]);part(rig.body,B(.58,.58,.5),fur,[0,.25,.38]);
   rig.head=grp(rig.body,[0,.5,.72],[.15,0,0]);part(rig.head,B(.4,.36,.42),fur,[0,0,0]);part(rig.head,B(.22,.18,.42),dfur,[0,-.07,.36]);
   part(rig.head,B(.2,.04,.3),bone,[0,-.17,.36]);for(let k=0;k<3;k++)part(rig.head,Co(.02,.07,3),bone,[(k-1)*.07,-.14,.52],[Math.PI,0,0]);
   for(const sx of [-1,1]){part(rig.head,Co(.08,.3,4),fur,[sx*.14,.3,-.08],[-.3,0,sx*.2]);part(rig.head,B(.09,.035,.02),ember,[sx*.12,.06,.22],[0,0,sx*.3]);}
   for(const [x,z] of [[-.19,.45],[.19,.45],[-.19,-.4],[.19,-.4]]){const l=grp(rig.body,[x,0,z]);part(l,B(.13,.58,.15),fur,[0,-.3,0]);part(l,B(.15,.08,.2),ember,[0,-.6,.03]);}
   for(let k=0;k<7;k++)part(rig.body,Co(.07,.36-Math.abs(k-2)*.04,4),ember,[0,.6-k*.03,.55-k*.18],[-.6,0,0]);
   rig.tail=part(rig.body,Co(.1,.75,4),M('#ff6a2a',{e:'#ff3a0a',ei:1.6}),[0,.3,-.85],[-1.9,0,0]);
   glow(rig.body,'#ff6a2a',1.6,[0,.7,.2],.4);
   return {g,h:1.45,rig,glow:[ember]};},
  mire(){ // sevimli-ürkütücü · yüzlü fener ruhu, kök bacaklar
   const g=new T.Group(),rig={};rig.body=grp(g,[0,1.15,0]);
   const iron=M('#2e3430',{m:.6,r:.5}),flame=M('#d8ffa0',{e:'#7aff3a',ei:2.6,op:.92}),face=M('#1a2a10');
   part(rig.body,Cy(.36,.42,.14,6),iron,[0,.55,0]);part(rig.body,Co(.42,.3,6),iron,[0,.74,0]);part(rig.body,Cy(.42,.34,.14,6),iron,[0,-.45,0]);
   for(let k=0;k<6;k++)part(rig.body,B(.05,.95,.05),iron,[Math.cos(k+.5)*.37,.05,Math.sin(k+.5)*.37]);
   part(rig.body,new T.TorusGeometry(.14,.035,4,10),iron,[0,.98,0]);
   rig.flame=grp(rig.body,[0,0,0]);part(rig.flame,new T.SphereGeometry(.24,10,8),flame,[0,-.05,0],[0,0,0],[1,1.15,1]);part(rig.flame,Co(.16,.35,8),flame,[0,.3,0]);
   for(const sx of [-1,1])part(rig.flame,new T.SphereGeometry(.045,6,5),face,[sx*.08,0,.22]);
   part(rig.flame,new T.TorusGeometry(.05,.015,3,8,Math.PI),face,[0,-.1,.23],[0,0,Math.PI]);
   glow(rig.body,'#9aff5a',2,[0,0,0],.75);
   rig.legs=[];for(let k=0;k<3;k++){const l=grp(rig.body,[Math.cos(k*2.1)*.22,-.5,Math.sin(k*2.1)*.22],[0,-k*2.1,0]);part(l,Cy(.025,.04,.75,4),M('#3a3a22'),[0,-.3,.1],[.35,0,0]);rig.legs.push(l);}
   g.userData.float=.2;return {g,h:2.2,rig,glow:[flame],tone:'sevimli'};},
  root(){ // sert
   const g=new T.Group(),rig={};rig.body=grp(g);
   const bark=M('#4a3a2a'),dbark=M('#33281e'),moss=M('#5c7a3a'),st=M('#8a8070'),eye=M('#e8ff9a',{e:'#a8ff3a',ei:2.4});
   for(let k=0;k<6;k++)part(rig.body,Cy(.06,.2,1.3,4),dbark,[Math.cos(k*1.05)*.6,.25,Math.sin(k*1.05)*.6],[Math.sin(k*1.05)*1,0,-Math.cos(k*1.05)*1]);
   rig.torso=grp(rig.body,[0,.5,0]);part(rig.torso,Cy(.5,.68,2,7),bark,[0,1,0]);
   for(let k=0;k<5;k++)part(rig.torso,B(.06,1.6,.06),dbark,[Math.cos(k*1.3)*.58,1,Math.sin(k*1.3)*.58],[0,0,(k-2)*.05]);
   part(rig.torso,Do(.42),st,[.44,.7,.32]);part(rig.torso,Do(.34),st,[-.42,1.4,.28]);
   part(rig.torso,Ic(.8,0),moss,[0,2.15,0],[0,0,0],[1.35,.75,1.25]);for(let k=0;k<4;k++)part(rig.torso,Cy(.03,.06,.7,4),dbark,[Math.cos(k*1.6)*.5,2.5,Math.sin(k*1.6)*.5],[Math.sin(k)*.6,0,Math.cos(k)*.6]);
   part(rig.torso,B(.5,.08,.05),M('#1a120c'),[0,1.25,.55]);
   for(const sx of [-1,1])part(rig.torso,B(.13,.09,.04),eye,[sx*.18,1.58,.54],[0,0,sx*-.25]);
   for(const sx of [-1,1]){const a=grp(rig.torso,[sx*.58,1.6,0],[0,0,sx*-.6]);part(a,Cy(.1,.18,1.3,5),bark,[0,-.6,0]);part(a,Do(.32),st,[0,-1.3,0]);for(let k=0;k<3;k++)part(a,Co(.04,.3,3),dbark,[(k-1)*.1,-1.55,0],[Math.PI,0,0]);rig[sx<0?'armL':'armR']=a;}
   glow(rig.torso,'#b8ff5a',1.3,[0,1.58,.6],.55);
   return {g,h:3.3,rig,glow:[eye]};},
  widow(){ // sert
   const g=new T.Group(),rig={};rig.body=grp(g,[0,.75,0]);
   const sh=M('#2a1a16',{r:.35,m:.35}),ember=M('#ff7a2a',{e:'#ff4a0a',ei:2.6});
   part(rig.body,Ic(.34,0),sh,[0,0,.28]);part(rig.body,Ic(.6,1),M('#3a1c12',{e:'#ff3a00',ei:.5}),[0,.22,-.48],[0,0,0],[1,.85,1.2]);
   for(let k=0;k<4;k++)part(rig.body,B(.55-k*.08,.04,.04),ember,[0,.6-k*.16,-.45+k*.1],[0,k,0]).castShadow=false;
   for(const sx of [-1,1])part(rig.body,Co(.04,.25,3),M('#e8dcc8'),[sx*.1,-.15,.55],[-2.6,0,sx*.3]);
   rig.legs=[];
   for(const sx of [-1,1])for(let k=0;k<4;k++){const l=grp(rig.body,[sx*.26,0,.38-k*.2],[0,sx*(.5-k*.35),0]);part(l,Cy(.03,.045,.75,4),sh,[sx*.32,.22,0],[0,0,sx*-1]);part(l,Cy(.02,.03,.85,4),sh,[sx*.76,-.2,0],[0,0,sx*.5]);l.userData.k=k+(sx>0?4:0);rig.legs.push(l);}
   for(let k=0;k<6;k++)part(rig.body,Ic(.035,0),ember,[((k%3)-1)*.1,.1+(k>2?.07:0),.58]);
   glow(rig.body,'#ff5a1a',1.7,[0,.2,-.45],.5);
   return {g,h:1.7,rig,glow:[ember]};},
  bell(){ // boss · sert
   const g=new T.Group(),rig={};rig.body=grp(g,[0,.95,0]);
   const bronze=own('#8a5a2a',{m:.68,r:.4,ds:true}),core=own('#ffb070',{e:'#ff5a10',ei:2}),vein=own('#ff8a3a',{e:'#ff4a00',ei:1.2}),dark=M('#3a2414',{m:.6,r:.45});
   const prof=[[.06,2.15],[.42,2.08],[.64,1.88],[.72,1.42],[.78,.92],[.98,.46],[1.28,.12],[1.36,0]].map(([x,y])=>new T.Vector2(x,y));
   rig.bell=grp(rig.body);part(rig.bell,new T.LatheGeometry(prof,14),bronze,[0,0,0]);
   part(rig.bell,new T.TorusGeometry(1.34,.09,6,18),dark,[0,.02,0],[Math.PI/2,0,0]);part(rig.bell,new T.TorusGeometry(.76,.05,5,16),dark,[0,1.05,0],[Math.PI/2,0,0]);
   part(rig.bell,new T.TorusGeometry(.26,.07,5,10),dark,[0,2.3,0]);
   for(let k=0;k<8;k++)part(rig.bell,B(.05,1,.04),vein,[Math.cos(k*.785)*.86,.7,Math.sin(k*.785)*.86],[0,-k*.785,Math.sin(k*3)*.25]).castShadow=false;
   for(let k=0;k<10;k++)part(rig.bell,Co(.06,.22+(k%3)*.1,4),vein,[Math.cos(k*.63)*1.3,-.12,Math.sin(k*.63)*1.3],[Math.PI,0,0]).castShadow=false;
   for(const sx of [-1,1])part(rig.bell,B(.26,.1,.05),core,[sx*.27,1.3,.74],[0,sx*.3,sx*.25]);
   part(rig.bell,B(.5,.06,.05),core,[0,1.02,.8]);
   for(let k=0;k<5;k++)part(rig.bell,Co(.05,.14,3),core,[(k-2)*.1,1.02,.82],[0,0,k%2?Math.PI:0]);
   rig.clapper=part(rig.body,Ic(.32,1),core,[0,-.18,0]);
   rig.core=glow(rig.body,'#ff6a1a',3.4,[0,.25,0],.75);
   for(const sx of [-1,0,1]){const ch=grp(rig.bell,[sx*.5,2.15,sx?0:-.1],[0,0,sx*-.25]);for(let k=0;k<9;k++)part(ch,new T.TorusGeometry(.08,.025,3,6),M('#3a3030',{m:.6}),[0,.15+k*.2,0],[0,k%2?Math.PI/2:0,0]);}
   rig.light=new T.PointLight('#ff6a2a',10,7,1.5);rig.light.position.set(0,.2,0);rig.body.add(rig.light);
   g.userData.float=.95;
   return {g,h:3.45,rig,glow:[core],bell:{bronze,core,vein}};},
  ash(){ // sert · yırtık şeritli hayalet
   const g=new T.Group(),rig={};rig.body=grp(g,[0,.4,0]);
   const robe=M('#8a7a98',{op:.6}),strip=M('#6a5a78',{op:.55,ds:true}),eye=M('#f0e0ff',{e:'#c0a0ff',ei:2.8});
   part(rig.body,Co(.52,1.8,8),robe,[0,.9,0]);
   for(let k=0;k<7;k++)part(rig.body,B(.12,.7+(k%3)*.2,.02),strip,[Math.cos(k*.9)*.42,-.05,Math.sin(k*.9)*.42],[0,-k*.9,.1*(k%2?1:-1)]);
   rig.head=grp(rig.body,[0,1.9,0]);part(rig.head,Co(.32,.66,7),M('#5a4a68',{op:.8}),[0,.12,-.02]);part(rig.head,Ic(.2,0),M('#120c16'),[0,-.05,.07]);
   for(const sx of [-1,1])part(rig.head,Ic(.045,0),eye,[sx*.075,-.02,.24]);
   for(const sx of [-1,1]){const a=grp(rig.body,[sx*.36,1.5,0],[0,0,sx*-.75]);part(a,Co(.1,.85,4),robe,[0,-.42,0],[Math.PI,0,0]);for(let k=0;k<3;k++)part(a,Co(.015,.2,3),M('#d8ccdf'),[(k-1)*.04,-.9,0],[Math.PI,0,0]);rig[sx<0?'armL':'armR']=a;}
   glow(rig.body,'#c0a0ff',2,[0,1.2,0],.35);
   g.userData.float=.4;return {g,h:2.6,rig,glow:[eye]};},
  beetle(){ // sert · zırhlı taş böceği
   const g=new T.Group(),rig={};rig.body=grp(g,[0,.45,0]);
   const plate=M('#7a6e60',{r:.6}),dk=M('#3e362e'),rune=M('#ffd08a',{e:'#ff9a3a',ei:2.2});
   part(rig.body,new T.SphereGeometry(.7,10,6,0,Math.PI*2,0,Math.PI/2),plate,[0,0,-.1],[0,0,0],[1,.8,1.3]);
   for(let k=0;k<3;k++)part(rig.body,B(1.2-k*.15,.08,.12),dk,[0,.32+k*.12,-.5+k*.35],[-.3+k*.3,0,0]);
   part(rig.body,B(.04,.5,.04),rune,[0,.5,.1],[Math.PI/2.2,0,0]).castShadow=false;
   rig.head=grp(rig.body,[0,.08,.75]);part(rig.head,Do(.3),dk,[0,0,0],[0,0,0],[1.1,.8,1]);part(rig.head,Co(.09,.55,5),M('#d8ccb0'),[0,.22,.18],[1.1,0,0]);
   for(const sx of [-1,1])part(rig.head,Ic(.05,0),rune,[sx*.14,.06,.24]);
   rig.legs=[];for(const sx of [-1,1])for(let k=0;k<3;k++){const l=grp(rig.body,[sx*.55,-.05,.35-k*.4],[0,0,sx*-.6]);part(l,Cy(.04,.06,.6,4),dk,[0,-.28,0]);l.userData.k=k+(sx>0?3:0);rig.legs.push(l);}
   glow(rig.head,'#ffa040',.7,[0,.06,.3],.5);
   return {g,h:1.6,rig,glow:[rune]};},
  archer(){ // sert · kule okçusu, uzun yay
   const g=new T.Group(),rig={};
   const {g:hg,rig:hr}=humanoid({cloth:'#4a3a5a',trim:'#c8b0e0',bulk:.85,leg:.82,head:.9,skin:'#cfc6d8',legc:'#2a2232'});g.add(hg);Object.assign(rig,hr);
   part(rig.head,Co(.26,.6,7),M('#2e2438'),[0,.3,-.04]);part(rig.head,Ic(.18,0),M('#120c16'),[0,.12,.06]);
   const eye=M('#f0d8ff',{e:'#c07aff',ei:2.6});for(const sx of [-1,1])part(rig.head,Ic(.03,0),eye,[sx*.06,.14,.22]);
   const bow=grp(rig.armL,[-.02,-.5,.14]);part(bow,new T.TorusGeometry(.95,.035,4,18,Math.PI),M('#3a2a3a'),[0,0,0],[0,Math.PI/2,Math.PI/2]);part(bow,Cy(.006,.006,1.9,3),M('#e8dcff',{e:'#9a6aff',ei:1}),[0,0,0]);
   const q=grp(rig.torso,[.16,.5,-.22],[0,0,-.3]);part(q,Cy(.08,.07,.66,6),M('#2a1e2a'),[0,0,0]);for(let k=0;k<4;k++)part(q,Co(.03,.16,3),M('#c07aff',{e:'#8a3aff',ei:1.6}),[(k-1.5)*.035,.42,0]);
   cape(rig.torso,.7,1.3,'#2e2438',[0,.72,-.22]);
   return {g,h:2.35,rig,glow:[eye]};},
  envoy(){ // sert · kor elçisi, buhurdan taşıyan rahip
   const g=new T.Group(),rig={};rig.body=grp(g,[0,.3,0]);
   const robe=M('#5a1e14'),gold=M('#d8a050',{m:.6,r:.35}),ember=M('#ffc080',{e:'#ff6a1a',ei:2.6});
   part(rig.body,Co(.55,1.8,8),robe,[0,.9,0]);part(rig.body,Cy(.3,.42,.3,8),gold,[0,1.55,0]);
   rig.head=grp(rig.body,[0,1.95,0]);part(rig.head,Co(.3,.7,6),M('#3a120c'),[0,.15,0]);part(rig.head,B(.22,.06,.04),ember,[0,.02,.22]);
   part(rig.head,new T.TorusGeometry(.3,.025,4,16),gold,[0,.45,-.05],[Math.PI/2.4,0,0]);
   for(const sx of [-1,1]){const a=grp(rig.body,[sx*.4,1.55,0],[0,0,sx*-.5]);part(a,Co(.11,.8,5),robe,[0,-.38,0],[Math.PI,0,0]);rig[sx<0?'armL':'armR']=a;}
   const cen=grp(rig.armR,[0,-.9,.2]);for(let k=0;k<3;k++)part(cen,Cy(.008,.008,.5,3),gold,[Math.cos(k*2.1)*.08,.25,Math.sin(k*2.1)*.08]);
   part(cen,Ic(.16,1),gold,[0,0,0]);const core=part(cen,Ic(.1,1),ember,[0,0,0]);glow(cen,'#ff8a3a',1.4,[0,0,0],.8);
   g.userData.float=.15;
   return {g,h:2.6,rig,glow:[ember]};}
 };
 const outlineMat=new T.ShaderMaterial({side:T.BackSide,uniforms:{c:{value:new T.Color('#140a06')},w:{value:.022}},
  vertexShader:'uniform float w;void main(){vec3 p=position+normalize(normal)*w;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
  fragmentShader:'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'});
 function addOutline(g){
  const list=[];g.traverse(o=>{if(o.isMesh&&!o.material.transparent&&o.material.blending!==T.AdditiveBlending&&!o.isOutline)list.push(o);});
  for(const m of list){const sc=Math.max(m.scale.x,m.scale.y,m.scale.z)||1;const o=new T.Mesh(m.geometry,outlineMat);o.isOutline=true;o.castShadow=false;o.raycast=()=>{};if(sc>2.5)continue;m.add(o);}
 }
 function ringMesh(r,w){const m=new T.Mesh(new T.RingGeometry(r,r+w,40),new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,fog:false}));m.rotation.x=-Math.PI/2;m.position.y=.03;return m;}
 function makeUnit(key,id,side){
  const def=side==='h'?HERO[id]:FOE[id];SMOOTH=id!=='bell'&&id!=='stone';let made;try{made=def();}finally{SMOOTH=false;}const g=made.g;if(quality>0)addOutline(g);
  const root=new T.Group();root.add(g);
  const scale=side==='h'?.82:({stone:1.08,root:1,bell:1.1,moth:1.35,mire:1.15,ash:1.15,wolf:1.2,widow:1.25,beetle:1.15,archer:1,envoy:1.05}[id]||1);g.scale.setScalar(scale);
  const r=side==='e'&&id==='bell'?1.5:side==='e'&&(id==='root'||id==='stone')?1:.72;
  const ring=ringMesh(r,.09),warn=ringMesh(r*.75,.16),blob=new T.Mesh(new T.CircleGeometry(r*.9,24),new T.MeshBasicMaterial({color:'#000',transparent:true,opacity:.35,depthWrite:false}));
  blob.rotation.x=-Math.PI/2;blob.position.y=.02;root.add(blob,ring,warn);
  const ice=new T.Mesh(Ic(.75,1),new T.MeshStandardMaterial({color:'#c8f4ff',emissive:'#4ac8ff',emissiveIntensity:.5,transparent:true,opacity:0,flatShading:true,roughness:.1,metalness:.1,depthWrite:false}));
  ice.scale.set(r*1.1,made.h*scale*.55,r*1.1);ice.position.y=made.h*scale*.45;ice.visible=false;root.add(ice);
  const flash=glow(root,side==='h'?'#ffffff':'#ffd0a0',made.h*scale*1.1,[0,made.h*scale*.5,0],0);
  scene.add(root);
  const u={flash,act:null,base:new T.Vector3(),off:new T.Vector3(),key,id,side,root,g,rig:g.userData.rig||made.rig||{},h:made.h*scale,ring,warn,ice,glow:made.glow||[],bell:made.bell,phase:Math.random()*6.28,
   target:new T.Vector3(),down:0,downTarget:0,yaw:0,seen:true,lunge:0};
  u.keyMat=made.keyMat;units.set(key,u);return u;
 }
 /* ---------- yerleşim ---------- */
 function slots(list,side){
  const out={};
  if(side==='e'){
   const n=list.length,order=[...list].sort((a,b)=>(a.row==='f'?0:1)-(b.row==='f'?0:1));
   const gap=n===1?0:n===2?3.2:2.9;
   order.forEach((x,i)=>{out[x.key]=[(i-(n-1)/2)*gap*(i%2?1:1)+(n===2?(i?.2:-.2):0),0,x.row==='f'?-2.3:-4.6];});
   if(n===3){const m=order.findIndex(x=>x.row==='f');}
   return out;
  }
  for(const row of ['f','b']){
   const inRow=list.filter(x=>x.row===row),n=inRow.length;
   inRow.forEach((x,i)=>{
    const gap=row==='f'?2.3:2.9,xPos=(i-(n-1)/2)*gap;
    out[x.key]=[xPos+(row==='b'?.25:-.25),0,row==='f'?1.5:3.7];
   });
  }
  return out;
 }
 /* ---------- olay/ocak/tüccar sahneleri ---------- */
 let setp=null,setKey='';const setFlames=[];
 function fire(g,x,z,s=1){
  for(let k=0;k<4;k++)part(g,Cy(.07*s,.09*s,.9*s,5),M('#3a2414'),[x,.08*s,z],[Math.PI/2,k*.8,0]);
  for(let k=0;k<3;k++){const f=part(g,Co((.22-k*.05)*s,(.7-k*.12)*s,6),M(k?'#ffd070':'#ff8a2a',{e:k?'#ffb040':'#ff5a10',ei:2.6}),[x+(k-1)*.08*s,.38*s,z+(k%2)*.06*s]);f.castShadow=false;setFlames.push({f,k});}
  glow(g,'#ff8a3a',2.6*s,[x,.5*s,z],.85);
  const l=new T.PointLight('#ff9a4a',18*s,8,1.6);l.position.set(x,1,z);g.add(l);setFlames.push({l});
 }
 function buildSet(kind){
  const g=new T.Group();g.position.set(0,0,-.4);
  const stone=M('#8a8070'),dk=M('#4a4038'),wood=M('#5a3a22'),ember=M('#ffc080',{e:'#ff6a1a',ei:2.4});
  if(kind==='camp'||kind==='hunter'){fire(g,0,.9,kind==='camp'?1:.7);for(let k=0;k<6;k++)part(g,Do(.18),dk,[Math.cos(k)*.7,.08,.9+Math.sin(k)*.7]);
   if(kind==='hunter'){part(g,B(1.6,.06,1.2),wood,[-1.6,.9,-.6],[0,.3,.6]);part(g,Cy(.04,.04,1.6,4),wood,[-1,.6,-.2]);}}
  if(kind==='altar'){part(g,B(1.4,.9,.9),stone,[0,.45,0]);part(g,B(1.6,.15,1.1),dk,[0,.95,0]);for(let k=0;k<3;k++)part(g,Ic(.12,0),ember,[(k-1)*.4,1.1,0]).castShadow=false;glow(g,'#ff6a1a',2,[0,1.2,0],.7);part(g,B(.05,.6,.02),M('#8a1a10'),[.3,.55,.46]);}
  if(kind==='well'){part(g,Cy(.8,.85,.7,10,1),stone,[0,.35,0]);part(g,Cy(.62,.62,.72,10),M('#120a08'),[0,.36,0]);for(const sx of [-1,1])part(g,Cy(.06,.06,1.8,5),wood,[sx*.8,.9,0]);part(g,Cy(.05,.05,1.8,5),wood,[0,1.8,0],[0,0,Math.PI/2]);part(g,Cy(.01,.01,1.2,3),M('#c8b090'),[0,1.2,0]);glow(g,'#ff4a0a',2.4,[0,.5,0],.8);}
  if(kind==='totem'){for(let k=0;k<4;k++){part(g,B(.7-k*.06,.55,.6-k*.05),M(k%2?'#6a5a3a':'#5a6a3a'),[0,.28+k*.56,0],[0,k*.3,0]);part(g,B(.12,.06,.02),M('#c8ff8a',{e:'#7aff3a',ei:2.2}),[-.14,.34+k*.56,.31-k*.03]);part(g,B(.12,.06,.02),M('#c8ff8a',{e:'#7aff3a',ei:2.2}),[.14,.34+k*.56,.31-k*.03]);}glow(g,'#9aff5a',1.6,[0,1.6,.3],.5);part(g,Ic(.4,0),M('#5c7a3a'),[0,2.4,0],[0,0,0],[1.2,.5,1]);}
  if(kind==='caravan'){const c=grp(g,[0,0,0],[0,.4,.35]);part(c,B(1.8,.7,1),wood,[0,.7,0]);for(const [x,z] of [[-.6,.55],[.6,.55],[-.6,-.55],[.6,-.55]])part(c,new T.TorusGeometry(.32,.06,4,10),dk,[x,.32,z]);for(let k=0;k<4;k++)part(g,B(.4,.3,.3),M(k%2?'#8a6a3a':'#6a4a2a'),[1.3+(k%2)*.4,.15,.6-k*.3],[0,k,0]);}
  if(kind==='smith'){part(g,B(.5,.5,.5),dk,[0,.25,0]);part(g,B(.9,.25,.4),M('#3a3a40',{m:.7,r:.35}),[0,.62,0]);part(g,Co(.12,.4,4),M('#3a3a40',{m:.7}),[.6,.62,0],[0,0,-Math.PI/2]);part(g,B(.8,.6,.8),stone,[-1.4,.3,-.3]);glow(g,'#ff6a1a',2.2,[-1.4,.7,-.3],.8);part(g,Ic(.2,0),ember,[-1.4,.65,-.3]);}
  if(kind==='chime'){part(g,Cy(.08,.1,2.4,6),wood,[0,1.2,0]);part(g,B(1.2,.1,.1),wood,[.4,2.3,0]);const prof=[[.05,.6],[.22,.55],[.28,.3],[.4,0]].map(([x,y])=>new T.Vector2(x,y));part(g,new T.LatheGeometry(prof,10),M('#8a5a2a',{m:.6,r:.4,ds:true}),[.9,1.6,0]);glow(g,'#ff8a3a',1.2,[.9,1.7,0],.6);}
  if(kind==='storm'){const t=grp(g,[0,0,0]);part(t,Cy(.15,.3,3.2,6),M('#2a1e18'),[0,1.6,0]);for(let k=0;k<4;k++)part(t,Cy(.04,.08,1.4,4),M('#2a1e18'),[0,2.2+k*.25,0],[0,k*1.6,.9]);}
  if(kind==='shop'){
   const {g:mg,rig}=humanoid({cloth:'#4a3a5a',trim:'#ffcf7a',bulk:1.1,robe:true,flare:.6,leg:.5,head:1.1,skin:'#c8a080',eyes:'#ffe0a0',eyeGlow:'#ffb040'});
   part(rig.head,Co(.3,.6,7),M('#3a2a4a'),[0,.3,-.03]);mg.position.set(-.9,0,0);mg.scale.setScalar(.9);g.add(mg);
   const lan=grp(rig.armR,[0,-.6,.15]);part(lan,B(.2,.26,.2),M('#3a3030',{m:.6}),[0,0,0]);part(lan,Ic(.08,0),ember,[0,0,0]);glow(lan,'#ffb050',1.2,[0,0,0],.8);
   const cart=grp(g,[1,0,0],[0,-.3,0]);part(cart,B(1.4,.6,.9),wood,[0,.65,0]);for(const z of [-.5,.5])part(cart,new T.TorusGeometry(.3,.06,4,10),dk,[0,.3,z],[0,Math.PI/2,0]);
   const goods=['#ffcf7a','#9adcff','#c8ff9a','#ff9a7a'];for(let k=0;k<4;k++)part(cart,k%2?Oc(.14):Ic(.13,0),M(goods[k],{e:goods[k],ei:.8}),[(k-1.5)*.3,1.1,0]).castShadow=false;
   part(cart,B(1.5,.05,1),M('#7a2a2a',{ds:true}),[0,1.55,0],[0,0,.1]);for(const x of [-.65,.65])part(cart,Cy(.03,.03,.9,4),wood,[x,1.1,.4]);
  }
  return g;
 }
 function setScene(kind){
  if(kind===setKey)return;setKey=kind;setFlames.length=0;
  if(setp){scene.remove(setp);setp=null;}
  if(!kind)return;setp=buildSet(kind);scene.add(setp);
 }
 function sync(v){
  lastSync=v;if(!camera)return;
  const m=v.title?'title':v.set?'set':v.region===0&&!v.foes.length&&v.roster?'roster':'battle';if(m==='title'&&mode!=='title')titleT=0;if(m!==mode){mode=m;fit();}
  if(v.region!==region)buildRegion(v.region);
  const all=[...v.heroes.map(x=>({...x,side:'h',key:'h:'+x.id})),...v.foes.map(x=>({...x,side:'e',key:'e:'+x.id}))];
  const want=new Set(all.map(x=>x.key));
  for(const [k,u] of units)if(!want.has(k)){scene.remove(u.root);units.delete(k);}
  const camp=v.set==='camp'||v.setId==='hunter',heroes=all.filter(x=>x.side==='h');
  const setPos=mode==='set'?Object.fromEntries(heroes.map((x,i)=>{if(camp){const a=Math.PI*(.12+.76*i/Math.max(1,heroes.length-1));return [x.key,[Math.cos(a)*-1.7,0,.5-Math.sin(a)*1.25]];}const side=i%2?1:-1,k=Math.floor(i/2);return [x.key,[side*(1.9+k*.95),0,.9+k*.7]];})):null;
  const pos=setPos||(mode==='roster'?Object.fromEntries(all.map((x,i)=>[x.key,[(i-(all.length-1)/2)*1.75,0,x.row==='f'?1.6:2.4]])):null)||{...slots(all.filter(x=>x.side==='h'),'h'),...slots(all.filter(x=>x.side==='e'),'e')};
  for(const x of all){
   let u=units.get(x.key);const fresh=!u;if(!u)u=makeUnit(x.key,x.id,x.side);
   u.target.set(...pos[x.key]);if(fresh){u.root.position.copy(u.target);u.base.copy(u.target);}
   u.sit=mode==='set'&&camp;
   u.yaw=mode==='set'?Math.atan2(0-u.target.x,(camp?.5:-.4)-u.target.z):mode==='roster'?-u.target.x*.12:x.side==='h'?Math.PI+(u.target.x<0?-.42:.42):(u.target.x*-.08);
   u.downTarget=x.hp>0?0:1;u.state=x;
  }
  buildClues(v);for(const u of units.values())if(u.keyMat)u.keyMat.emissiveIntensity=v.keyLit?1.4:0;
  setScene(v.set?(v.set==='event'?v.setId:v.set):'');
  aims=v.playing?[]:v.foes.filter(f=>f.hp>0&&f.aim).map(f=>({from:'e:'+f.id,to:f.aim,big:f.heavy}));
 }
 /* ---------- döngü ---------- */
 function animate(){
  frameReq=requestAnimationFrame(animate);
  const rdt=Math.min(clock.getDelta(),.05),calm=RM.matches?0:1;
  if(focusT>0){focusT-=rdt;timeScale=.28;}else timeScale=1;
  const dt=rdt*timeScale*speed;clockT+=dt;const t=clockT;
  for(const u of units.values()){
   const x=u.state||{};
   u.base.lerp(u.target,1-Math.pow(.001,dt));u.off.set(0,0,0);
   u.root.rotation.y+=(u.yaw-u.root.rotation.y)*Math.min(1,dt*6);
   u.down+=(u.downTarget-u.down)*Math.min(1,dt*4);
   const rig=u.rig,ph=t*1.6+u.phase;
   const fl=u.g.userData.float||0;
   u.g.position.y=fl?(Math.sin(ph)*.12*calm)*(1-u.down)-fl*u.down*.85:0;
   u.g.rotation.x=-u.down*(u.side==='h'?1.35:1.2);
   if(rig.torso)rig.torso.scale.y=1+Math.sin(ph*1.3)*.02*calm;
   if(rig.armL)rig.armL.rotation.x=Math.sin(ph)*.08*calm;
   if(rig.armR)rig.armR.rotation.x=-Math.sin(ph)*.08*calm;
   if(u.side==='h'&&rig.body){const sit=u.sit?1:0;u.sitK=(u.sitK||0)+(sit-(u.sitK||0))*Math.min(1,dt*5);if(rig.legL){rig.legL.rotation.x=rig.legR.rotation.x=-1.35*u.sitK;rig.body.position.y=-.42*u.sitK;}else if(rig.skirt){rig.body.position.y=-.28*u.sitK;rig.skirt.scale.y=1-.45*u.sitK;}}
   if(rig.wings)for(const w of rig.wings)w.rotation.z=w.userData.sx*(.2+Math.sin(t*9+u.phase)*.55*calm)*(1-u.down*.9);
   if(rig.flame)rig.flame.scale.y=1+Math.sin(t*11+u.phase)*.15*calm;
   if(rig.tail)rig.tail.rotation.y=Math.sin(t*4)*.35*calm;
   const o=u.g.userData.orbit;if(o){o.o.position.set(Math.cos(t*o.s+u.phase)*o.r,o.y+Math.sin(t*2)*.08,Math.sin(t*o.s+u.phase)*o.r);}
   if(u.g.userData.spin)u.g.userData.spin.rotation.y=t*.9*calm+u.phase;
   if(u.g.userData.cloud){const c=u.g.userData.cloud;c.c.position.y=2.25+Math.sin(t*1.5)*.05*calm;c.drops.forEach((d,i)=>{d.position.y=-.2-((t*(u.act?2.4:1)+i*.27)%1)*.6;d.visible=calm>0||i<2;});}
   if(u.g.userData.crow)u.g.userData.crow.rotation.y=Math.sin(t*.7+u.phase)*.6*calm;
   if(rig.legs&&(u.id==='widow'||u.id==='beetle'))rig.legs.forEach(l=>l.rotation.x=Math.sin(t*3+l.userData.k)*.08*calm);
   if(rig.legs&&u.id==='mire')rig.legs.forEach((l,i)=>l.rotation.x=Math.sin(t*2+i*2)*.25*calm);
   u.flash.material.opacity=0;
   if(u.act){
    const A=u.act;A.t+=dt;const p=Math.min(1,A.t/A.dur),arc=Math.sin(Math.PI*p);
    if(A.type==='melee'){
     const k=p<.45?Math.sin(p/.45*Math.PI/2):p<.62?1:Math.cos((p-.62)/.38*Math.PI/2);
     u.off.copy(A.dir).multiplyScalar(k*A.dist);u.off.y=Math.sin(Math.PI*Math.min(1,p*1.6))*.25;
     if(rig.armR){rig.armR.rotation.x=p<.42?-2.7*Math.sin(p/.42*Math.PI/2):-2.7+3.6*Math.min(1,(p-.42)/.12);if(p>.7)rig.armR.rotation.x*=1-(p-.7)/.3;}
     if(rig.torso)rig.torso.rotation.x=(u.id==='Druid'?.22:0)+(p>.42&&p<.7?.35:0);
     if(A.onImpact&&p>=.5){A.onImpact();A.onImpact=null;}
    }else if(A.type==='cast'||A.type==='support'){
     u.off.y=arc*.22;
     const id=u.id;
     if(id==='Hunter'){if(rig.armL)rig.armL.rotation.x=-1.55*arc;if(rig.armR){rig.armR.rotation.x=-1.3*arc;rig.armR.rotation.z=-.5*arc;}}
     else if(id==='Paladin'){if(rig.armL)rig.armL.rotation.x=-1.45*arc;if(rig.armR)rig.armR.rotation.x=-2.6*arc;}
     else if(id==='Warlock'){u.off.y=arc*.7;if(rig.armL)rig.armL.rotation.z=-1.2*arc;if(rig.armR)rig.armR.rotation.z=1.2*arc;}
     else if(id==='Mage'){if(rig.armL)rig.armL.rotation.x=-2.8*arc;if(rig.armR)rig.armR.rotation.x=-2.8*arc;if(u.g.userData.spin)u.g.userData.spin.rotation.y+=dt*14*arc;}
     else if(id==='Druid'){u.g.rotation.y=Math.PI*2*p;if(rig.armR)rig.armR.rotation.x=-2.4*arc;}
     else{if(rig.armR)rig.armR.rotation.x=-2.6*arc;if(rig.armL&&A.type==='support')rig.armL.rotation.x=-2.2*arc;}
     for(const m of u.glow)m.emissiveIntensity=(m.userData.base??=m.emissiveIntensity)*(1+2.5*arc);
     if(A.onImpact&&p>=.55){A.onImpact();A.onImpact=null;}
    }else if(A.type==='hit'){
     u.off.copy(A.dir).multiplyScalar(-arc*.45);u.g.rotation.z=Math.sin(p*Math.PI*3)*.12*(1-p);
     if(rig.torso)rig.torso.rotation.x=-arc*.3;u.flash.material.opacity=arc*.9;
    }
    if(A.type==='cheer'){u.off.y=Math.abs(Math.sin(p*Math.PI*2))*.35;if(rig.armL)rig.armL.rotation.x=-2.9*Math.sin(Math.PI*p);if(rig.armR)rig.armR.rotation.x=-2.9*Math.sin(Math.PI*p);}
    if(A.type==='hit'&&A.onImpact){A.onImpact();A.onImpact=null;}
    if(p>=1){if(A.onImpact)A.onImpact();A.onDone?.();u.act=null;u.g.rotation.y=0;u.g.rotation.z=0;if(rig.torso&&u.id!=='Druid')rig.torso.rotation.x=0;if(rig.armR)rig.armR.rotation.z=0;if(rig.armL)rig.armL.rotation.z=0;}
   }
   u.root.position.copy(u.base).add(u.off);
   // boss ağır hazırlık
   if(u.bell){
    const heavy=x.heavy&&x.hp>0,cancel=x.cancelled&&x.hp>0;
    const k=heavy?1:0,pulse=heavy?(.5+.5*Math.sin(t*6)):0;
    u.bell.core.emissiveIntensity=2+k*3*pulse;u.bell.vein.emissiveIntensity=1.2+k*3.5*pulse;
    rig.core.material.opacity=.55+k*.45*pulse;rig.core.scale.setScalar(3.4+k*2.4*pulse);rig.light.intensity=10+k*30*pulse;
    rig.bell.rotation.x=(heavy?-.22+Math.sin(t*6)*.03*calm:Math.sin(t*.8)*.05*calm)*(1-u.down);
    rig.bell.rotation.z=cancel?Math.sin(t*20)*.03*calm:0;
    if(rig.clapper)rig.clapper.position.z=heavy?-.35:Math.sin(t*.8)*.1;
   }else{const A=u.act,boost=A&&A.type!=='hit'&&A.type!=='melee'?1+2.5*Math.sin(Math.PI*Math.min(1,A.t/A.dur)):1;for(const m of u.glow)m.emissiveIntensity=(m.userData.base??=m.emissiveIntensity)*(x.heavy&&x.hp>0?1.4+Math.sin(t*6)*.8:1)*boost;}
   // halkalar
   const rm=u.ring.material,wm=u.warn.material;
   if(x.hp>0&&(x.selected||x.chosen||x.valid)){
    rm.color.set(x.chosen?'#ffffff':x.selected?'#ffc66a':u.side==='e'?'#ff7a4a':'#8fe08a');
    rm.opacity=x.chosen?.95:x.selected?.85:.45+.35*Math.sin(t*5);
   }else rm.opacity=0;
   if(x.hp>0&&x.threat){wm.color.set(x.threat==='big'?'#ff3a1a':'#ffd2a0');wm.opacity=x.threat==='big'?.45+.4*Math.sin(t*7):.28;}else wm.opacity=0;
   u.ice.visible=!!x.frozen&&x.hp>0;if(u.ice.visible){u.ice.material.opacity=.45;u.ice.rotation.y=t*.2;}
  }
  stepFx(dt);aimDots();
  if(particles){
   const p=particles.geometry.attributes.position,v=particles.userData.vel,k=particles.userData.kind,arr=p.array;
   for(let i=0;i<v.length;i++){
    const j=i*3;
    if(k==='ember'){arr[j+1]+=v[i]*dt*1.1*calm;arr[j]+=Math.sin(t+i)*dt*.2*calm;if(arr[j+1]>9)arr[j+1]=0;}
    else if(k==='ash'){arr[j+1]-=v[i]*dt*.5*calm;arr[j]+=Math.sin(t*.5+i)*dt*.3*calm;if(arr[j+1]<0)arr[j+1]=9;}
    else{arr[j+1]+=Math.sin(t*.4+i)*dt*.08*calm;arr[j]+=Math.cos(t*.3+i)*dt*.08*calm;}
   }
   p.needsUpdate=true;
  }
  for(const f of setFlames){if(f.f)f.f.scale.y=.85+Math.sin(t*12+f.k*2)*.18*calm;if(f.l)f.l.intensity=18*(.85+Math.sin(t*14)*.12*calm);}
  if(env)for(const f of env.userData.flames){const n=.85+Math.sin(t*13+f.f.id)*.1*calm+Math.sin(t*7.3)*.06*calm;f.l.intensity=f.base*n;f.f.scale.y=n;}
  // kamera · hafif nefes ve sarsıntı
  const sw=calm*.12;
  if(mode==='title'){titleT+=rdt;const e=1-Math.pow(1-Math.min(1,titleT/5.5),3),a=-.9+titleT*.07+e*.9,r=17-e*7.5,h=10-e*7;camBase.set(Math.sin(a)*r,h+Math.sin(titleT*.3)*.3,Math.cos(a)*r-2.3);camLook.set(0,2.2-(1-e)*.8,-2.3);}
  const fk=focusT>0?Math.min(1,Math.min(focusT,focusDur-focusT)/.18):0;
  tv.copy(camBase).lerp(focusPos.clone().add(new T.Vector3(0,2.2,4.6)),fk*.55);camPos.lerp(tv,1-Math.pow(.0005,rdt));
  tv.copy(camLook).lerp(focusPos,fk*.6);lookPos.lerp(tv,1-Math.pow(.0005,rdt));
  camera.position.set(camPos.x+Math.sin(t*.25)*sw+(shake?(Math.random()-.5)*shake:0),camPos.y+Math.sin(t*.33)*sw*.4,camPos.z);
  camera.lookAt(lookPos);shake*=Math.pow(.02,dt);if(shake<.002)shake=0;
  if(renderer){if(composer&&quality>0)composer.render();else renderer.render(scene,camera);
   if(quality>0&&frames<240){frames++;if(rdt>.04)slowFrames++;if(frames===240||slowFrames>70){if(slowFrames>70){quality--;renderer.setPixelRatio(quality===1?Math.min(devicePixelRatio||1,1.5):1);if(composer)composer.setPixelRatio(renderer.getPixelRatio());if(quality===0){renderer.shadowMap.enabled=false;}}frames=slowFrames>70?0:240;slowFrames=0;}}
  }
  if(onFrame)onFrame();
 }
 const camBase=new T.Vector3(0,7.6,12.4),camLook=new T.Vector3(0,.6,-2.2),camPos=new T.Vector3(0,7.6,12.4),lookPos=new T.Vector3(0,.6,-2.2);
 function fit(){
  if(!stage)return;const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
  camera.aspect=w/h;
  // dar portrede tüm sahne sığsın
  const narrow=camera.aspect<1;camera.fov=narrow?Math.min(64,36/Math.max(.6,camera.aspect)):38;
  camBase.set(0,narrow?6.3:5.8,narrow?12.9:12.4);camLook.set(0,narrow?1:1.2,narrow?-2.8:-2.2);
  if(mode==='title'){camera.fov=narrow?58:42;}
  if(mode==='set'){camera.fov=narrow?52:38;camBase.set(.4,3.6,8.6);camLook.set(0,.8,0);}
  if(mode==='roster'){camera.fov=narrow?48:34;camBase.set(0,3.4,9.6);camLook.set(0,1.3,1.6);}
  camera.updateProjectionMatrix();if(renderer){renderer.setSize(w,h,false);if(composer){composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(w,h);}}
 }
 let composer=null,bloom=null;
 function setupComposer(){
  if(!renderer||!T.EffectComposer)return;
  try{
   const sz=renderer.getDrawingBufferSize(new T.Vector2());
   const rt=new T.WebGLRenderTarget(Math.max(1,sz.x),Math.max(1,sz.y),{type:T.HalfFloatType,samples:4});
   composer=new T.EffectComposer(renderer,rt);composer.addPass(new T.RenderPass(scene,camera));
   bloom=new T.UnrealBloomPass(new T.Vector2(Math.max(1,sz.x/2),Math.max(1,sz.y/2)),.4,.35,.9);composer.addPass(bloom);
   composer.addPass(new T.OutputPass());
  }catch(e){composer=null;}
 }
 function init(el,frameCb){
  stage=el;onFrame=frameCb;glowTex=makeGlowTex();clock=makeClock();ray=new T.Raycaster();
  scene=new T.Scene();camera=new T.PerspectiveCamera(42,1,.1,200);
  try{
   canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');
   renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
   renderer.setPixelRatio(Math.min(devicePixelRatio||1,2.5));renderer.outputColorSpace=T.SRGBColorSpace;
   renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
   el.prepend(canvas);setupComposer();
  }catch(e){renderer=null;el.classList.add('no3d');}
  new ResizeObserver(fit).observe(el);fit();camPos.copy(camBase);lookPos.copy(camLook);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(frameReq);else{clock.getDelta();animate();}});
  animate();
 }
 function project(key,where){
  if(key.startsWith('c:')){const c=clueHits.find(x=>x.id===key.slice(2));if(!c||!camera)return null;c.anchor.getWorldPosition(tmp);tmp.y+=.5;tmp.project(camera);return {x:(tmp.x+1)/2*stage.clientWidth,y:(1-tmp.y)/2*stage.clientHeight};}
  const u=units.get(key);if(!u||!camera)return null;
  const y=where==='top'?u.h*(1-u.down*.75)+.15:where==='mid'?u.h*.5:0;
  tmp.set(u.root.position.x,u.root.position.y+y+(u.g.position.y||0),u.root.position.z).project(camera);
  return {x:(tmp.x+1)/2*stage.clientWidth,y:(1-tmp.y)/2*stage.clientHeight};
 }
 function pick(cx,cy){
  if(!renderer)return null;const r=stage.getBoundingClientRect();
  ray.setFromCamera(new T.Vector2((cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1),camera);
  let best=null,bd=1e9;
  for(const u of units.values()){
   const hits=ray.intersectObject(u.g,true);if(hits[0]&&hits[0].distance<bd){bd=hits[0].distance;best=u.key;}
  }
  return best;
 }
 function play(key,type,toKey){
  const u=units.get(key);let ri,rd;const impact=new Promise(r=>ri=r),done=new Promise(r=>rd=r);
  if(!u){ri();rd();return {impact,done};}
  if(u.act){u.act.onImpact?.();u.act.onDone?.();}
  const v=units.get(toKey),dir=new T.Vector3(0,0,u.side==='h'?-1:1);let dist=0;
  if(v&&v!==u){dir.subVectors(v.base,u.base);dist=Math.max(0,dir.length()-(v.id==='bell'?2.1:1.35));dir.y=0;dir.normalize();}
  const dur=RM.matches?.3:{melee:.62,cast:.7,support:.7,hit:.42,cheer:1}[type]||.6;
  u.act={type,t:0,dur,dir,dist:Math.min(dist,3.4),onImpact:ri,onDone:rd};return {impact,done};
 }
 /* ---------- efektler ---------- */
 const fx=[];let timeScale=1,speed=1,focusT=0,focusDur=1;const focusPos=new T.Vector3(),tv=new T.Vector3();
 function midOf(key){const u=units.get(key);if(!u)return null;return new T.Vector3(u.root.position.x,u.root.position.y+u.h*.5+(u.g.position.y||0),u.root.position.z);}
 function addFx(obj,dur,update,parent=scene){parent.add(obj);return new Promise(res=>fx.push({obj,t:0,dur,update,res,parent}));}
 function projectile(from,to,color,dur=.38){
  const a=midOf(from),b=midOf(to);if(!a||!b)return Promise.resolve();
  const g=new T.Group();const core=new T.Mesh(Ic(.11,1),new T.MeshBasicMaterial({color,fog:false}));g.add(core);glow(g,color,1.2,[0,0,0],1);
  const trail=[];for(let i=0;i<6;i++)trail.push(glow(g,color,.75-i*.1,[0,0,0],.6-i*.08));
  const prev=[];
  return addFx(g,dur,p=>{tv.lerpVectors(a,b,p);tv.y+=Math.sin(Math.PI*p)*1.1;core.position.copy(tv);g.children[1].position.copy(tv);prev.unshift(tv.clone());prev.length=8;trail.forEach((s,i)=>{const q=prev[Math.min(prev.length-1,i+1)];if(q)s.position.copy(q);});});
 }
 function burst(key,color,n=16,power=1){
  const c=midOf(key);if(!c)return;const N=RM.matches?6:n,pos=new Float32Array(N*3),vel=[];
  for(let i=0;i<N;i++){pos.set([c.x,c.y,c.z],i*3);vel.push(new T.Vector3((Math.random()-.5)*4,Math.random()*3+1,(Math.random()-.5)*4).multiplyScalar(power));}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const pts=new T.Points(geo,new T.PointsMaterial({map:glowTex,color,size:.22,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));
  let last=0;addFx(pts,.6,p=>{const d=p-last;last=p;const a=geo.attributes.position;for(let i=0;i<N;i++){vel[i].y-=6*d*.6;a.setXYZ(i,a.getX(i)+vel[i].x*d*.6,a.getY(i)+vel[i].y*d*.6,a.getZ(i)+vel[i].z*d*.6);}a.needsUpdate=true;pts.material.opacity=1-p;});
 }
 function shieldFx(key,color='#8edcff'){
  const u=units.get(key);if(!u)return;const r=Math.max(.8,u.h*.42),g=new T.Group();g.position.copy(u.base);
  const dome=new T.Mesh(new T.SphereGeometry(r,18,10,0,Math.PI*2,0,Math.PI/2),new T.MeshBasicMaterial({color,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));dome.scale.y=u.h/r*.62;g.add(dome);
  const hex=new T.Mesh(new T.RingGeometry(r*.85,r*1.05,6),new T.MeshBasicMaterial({color,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));hex.rotation.x=-Math.PI/2;hex.position.y=.05;g.add(hex);
  const rune=new T.Mesh(new T.RingGeometry(r*.35,r*.45,6),hex.material);rune.rotation.x=-Math.PI/2;rune.position.y=u.h*.6;g.add(rune);
  addFx(g,1,p=>{const a=Math.sin(Math.PI*p);dome.material.opacity=a*.38;hex.material.opacity=a*.95;hex.rotation.z=p*2;rune.rotation.z=-p*3;rune.position.y=u.h*(.2+p*.6);const s=.7+.35*Math.min(1,p*3);dome.scale.x=dome.scale.z=s;});
 }
 function leaves(key){
  const u=units.get(key);if(!u)return;const g=new T.Group();g.position.copy(u.base);const n=RM.matches?4:12,L=[];
  for(let i=0;i<n;i++){const m=new T.Mesh(new T.PlaneGeometry(.16,.09),new T.MeshBasicMaterial({color:i%3?'#9fe07a':'#d8ff9a',transparent:true,side:T.DoubleSide,fog:false}));const a=i/n*6.28;m.userData={a,r:.4+Math.random()*.35,y:Math.random()*.4,s:.8+Math.random()*.6};g.add(m);L.push(m);}
  glow(g,'#b8ff8a',u.h*1.1,[0,u.h*.5,0],0);const gl=g.children.at(-1);
  addFx(g,1.3,p=>{for(const m of L){const d=m.userData;m.position.set(Math.cos(d.a+p*3)*d.r,d.y+p*u.h*1.1*d.s,Math.sin(d.a+p*3)*d.r);m.rotation.set(p*6*d.s,p*4,0);m.material.opacity=1-p*p;}gl.material.opacity=Math.sin(Math.PI*p)*.5;});
 }
 function focus(key,dur=.9){if(RM.matches||speed>1)return;const c=midOf(key);if(!c)return;focusPos.copy(c);focusT=dur;focusDur=dur;}
 function stepFx(dt){
  for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;const p=Math.min(1,f.t/f.dur);f.update(p);if(p>=1){f.parent.remove(f.obj);f.obj.traverse(o=>{o.geometry?.dispose?.();});fx.splice(i,1);f.res();}}
 }
 /* ---------- saldırı izi ---------- */
 const trailDots=[];let aims=[];
 function aimDots(){
  let k=0;const t=clockT;
  for(const a of aims){
   const from=units.get(a.from),to=units.get(a.to);if(!from||!to)continue;
   const N=a.big?16:10;
   for(let i=0;i<N;i++){
    let d=trailDots[k];if(!d){d=glow(scene,'#fff',.3,[0,0,0],0);trailDots.push(d);}k++;
    const p=((i/N)+t*(a.big?.55:.3))%1;tv.lerpVectors(from.base,to.base,p);tv.y=.12+Math.sin(Math.PI*p)*(a.big?1.3:.7);
    d.position.copy(tv);d.material.color.set(a.big?'#ff3a1a':'#ffe0b0');d.material.opacity=(a.big?1:.5)*Math.min(1,Math.sin(Math.PI*p)*1.6);d.scale.setScalar(a.big?.62:.34);d.visible=true;
   }
  }
  for(;k<trailDots.length;k++)trailDots[k].visible=false;
 }
 let clockT=0;
 return {restartTitle:()=>{titleT=0;},quality:()=>quality,setCalm:v=>{calmSet=v;},setSpeed:v=>{speed=v;},projectile,burst,shieldFx,leaves,focus,cam:(p,l)=>{camBase.set(...p);camLook.set(...l);camPos.copy(camBase);lookPos.copy(camLook);},init,sync,project,pick,pickClue,play,shakeIt:n=>{if(!RM.matches)shake=Math.max(shake,n);},has3d:()=>!!renderer,units};
})();

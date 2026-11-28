'use strict';
const KEY='kul-gecidi-2', OLD_KEY='kul-gecidi-1', HINT='kul-gecidi-ipucu-1';
// Eski (haritasız) kayıt yeni haritaya taşınamaz: yarım sefer varsa menüde bildirilir.
let oldRunNote=false;
try{const old=JSON.parse(localStorage.getItem(OLD_KEY));if(old&&['battle','reward','path'].includes(old.screen))oldRunNote=true;localStorage.removeItem(OLD_KEY);}catch{}
const $=q=>document.querySelector(q);
function read(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
const CFG='kul-gecidi-ayar';const cfg=Object.assign({voice:true,music:true,sound:true,fast:!!read('kul-gecidi-hizli'),calm:false},read(CFG)||{});
let fast=cfg.fast,vs=null,playing=false,menu='title',titleView='main',intro=true,gongOn=false,splash=true;
const saveCfg=()=>save(CFG,cfg);
// v2: ses ve müzik varsayılan açık; eski kayıtlarda bir kez açılır, sonra oyuncunun tercihi korunur.
if(cfg.v!==2){cfg.sound=true;cfg.music=true;cfg.v=2;saveCfg();}
let mapSel=-1,urlSeed=null,mapScrollKey='';try{const q=new URLSearchParams(location.search).get('seed');if(q&&/^-?\d{1,10}$/.test(q))urlSeed=Number(q)|0;}catch{}
let s=read(KEY)||fresh();try{for(const u of s.party||[])if(C[u.id])u.name=C[u.id][0];}catch{}
let selected='', skill=-1, target='', pending=null, locked=false, showHint=false;
const statusNames={poison:'Zehir',wet:'Islak',frozen:'Donmuş',chill:'Soğumuş',mark:'İşaret',trap:'Tuzak',curse:'Lanet',hot:'İyileşme',burn:'Yanık',totem:'Totem'};
const ROLE_TAG={f:'ÖN SAF',b:'ARKA SAF'};
/* ---------- hikâye: ozan perdesi ve konuşma balonları ---------- */
let boy=boyFix(read(BOY_KEY));const saveBoy=()=>save(BOY_KEY,boy);
let pendingOzan='',ozanOpen=false,beatKey='',heavyKey='';
function ozan(text,label='OZAN'){
 return new Promise(done=>{
  ozanOpen=true;const el=document.createElement('div');el.id='ozan';el.setAttribute('role','dialog');el.setAttribute('aria-label',label+': '+text);
  el.innerHTML='<div class="embers" aria-hidden="true">'+'<i></i>'.repeat(14)+'</div><div class="ozan-in"><small>'+label+'</small><p></p><span class="tap">Devam etmek için dokun</span></div>';
  document.body.append(el);const p=el.querySelector('p');
  const still=cfg.calm||matchMedia('(prefers-reduced-motion: reduce)').matches;
  let i=still?text.length:0,timer=0,shown=i,rate=fast?90:32,last=performance.now();
  const draw=()=>{p.textContent=text.slice(0,i);el.classList.toggle('full',i>=text.length);};
  draw();requestAnimationFrame(()=>el.classList.add('show'));
  // Ses varsa yazı sesin hızına uyar.
  VOICE.play(voiceKey(text)).then(d=>{if(d&&!still&&i<text.length)rate=Math.max(8,(text.length-shown)/(d*.94));});
  if(i<text.length)timer=setInterval(()=>{const n=performance.now();shown+=(n-last)/1000*rate;last=n;i=Math.min(text.length,Math.floor(shown));if(i>=text.length)clearInterval(timer);draw();},30);
  el.addEventListener('click',e=>{e.stopPropagation();if(i<text.length){i=text.length;clearInterval(timer);draw();return;}
   clearInterval(timer);VOICE.stop();el.classList.remove('show');tone('click');setTimeout(()=>{el.remove();ozanOpen=false;done();},still?0:260);});
 });
}
// Ozanın sesi: KG_VOICE içindeki mp3'ler; konuşurken müzik kısılır.
const VOICE=(()=>{
 const buf={};let cur=null;
 async function load(k){
  if(k in buf)return buf[k];if(!window.KG_VOICE?.[k])return null;
  try{const c=SFX.ctx(),bin=atob(KG_VOICE[k]),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);buf[k]=await c.decodeAudioData(u.buffer);}catch{buf[k]=null;}
  return buf[k];
 }
 function stop(){if(cur){try{cur.stop();}catch{}cur=null;MUSIC.duck(false);}}
 async function play(k){
  stop();if(!k||!cfg.sound||cfg.voice===false)return null;const b=await load(k);if(!b)return null;
  const c=SFX.ctx(),src=c.createBufferSource(),g=c.createGain();g.gain.value=1.15;src.buffer=b;src.connect(g).connect(SFX.out());
  src.onended=()=>{if(cur===src){cur=null;MUSIC.duck(false);}};cur=src;MUSIC.duck(true);src.start();return b.duration;
 }
 const preload=()=>{if(window.KG_VOICE)(async()=>{for(const k of Object.keys(KG_VOICE))await load(k);})();};
 return {play,stop,preload};
})();
let sayChain=Promise.resolve();
function say(key,text,who){
 sayChain=sayChain.then(()=>new Promise(done=>{
  const p=Scene3D.project(key,'top');if(!p){done();return;}
  const el=document.createElement('div');el.className='say';el.innerHTML='<b>'+who+'</b>'+text;
  $('#fx').append(el);placeSay(el,p);
  const ms=Math.max(2400,text.length*55)/(fast?1.8:1);
  setTimeout(()=>{el.classList.add('out');setTimeout(()=>{el.remove();done();},220);},ms);
 }));
 return sayChain;
}
// Balonu niyet kartlarının ve can plakalarının üstüne binmeyecek en yakın yere koyar.
function placeSay(el,p){
 const stage=$('#stage'),sr=stage.getBoundingClientRect(),W=stage.clientWidth,H=stage.clientHeight,w=el.offsetWidth,h=el.offsetHeight;
 const boxes=[...document.querySelectorAll('#plates .plate,#banner.show,#toast.show')].map(x=>{const r=x.getBoundingClientRect();return [r.left-sr.left-4,r.top-sr.top-4,r.right-sr.left+4,r.bottom-sr.top+4];});
 const hit=(x,y)=>boxes.reduce((a,[l,t,r,b])=>a+Math.max(0,Math.min(r,x+w)-Math.max(l,x))*Math.max(0,Math.min(b,y+h)-Math.max(t,y)),0);
 let best=null;
 for(let dy=0;dy<=H;dy+=12)for(const sgn of dy?[-1,1]:[-1])for(let dx=0;dx<=W;dx+=16)for(const sx of dx?[-1,1]:[1]){
  const x=Math.max(6,Math.min(W-6-w,p.x-w/2+sx*dx)),y=Math.max(6,Math.min(H-6-h,p.y-12-h+sgn*dy));
  const cost=hit(x,y)*50+Math.hypot(x+w/2-p.x,y+h-p.y);
  if(!best||cost<best[0])best=[cost,x,y];
  if(best[0]<dx+dy+40&&hit(best[1],best[2])===0)break;
 }
 const [,x,y]=best;el.style.left=x+'px';el.style.top=y+'px';
 const ax=p.x-x;el.classList.toggle('free',!(Math.abs(y+h+12-p.y)<14&&ax>14&&ax<w-14));el.style.setProperty('--ax',Math.max(14,Math.min(w-14,ax))+'px');
}
const heroSay=(id,text)=>say('h:'+id,text,C[id][0]);
const foeSay=(id,text)=>say('e:'+id,text,FOES[id][0]);
// Savaş başında ve tur başında hikâye anları (aynı savaşta bir kez).
function storyBeats(){
 if(menu!=='game'||s.screen!=='battle'||playing||ozanOpen||!s.map)return;
 const n=node(s),key=s.seed+'/'+s.row+'/'+s.col;
 if(s.turn===1&&beatKey!==key){
  beatKey=key;
  const act=n.type==='boss'?2:n.name==='Kırık Kule'?1:s.step===1&&n.type!=='elite'?0:-1;
  if(n.name==='Kırık Kule'&&s.enemies.some(e=>e.id==='root'))foeSay('root',HIKAYE.foes.root.start);
  if(n.type==='boss')foeSay('bell',HIKAYE.foes.bell.start);
  if(act>=0)for(const [id,line] of heroBeats(boy,s.party.filter(u=>u.hp).map(u=>u.id),act))heroSay(id,line);
  saveBoy();
 }
 const bell=s.enemies.find(e=>e.id==='bell'&&e.hp&&e.intent?.big&&!e.intent.cancel);
 if(bell&&heavyKey!==key){heavyKey=key;foeSay('bell',HIKAYE.foes.bell.heavy);}
}
// Final: çan sustuktan sonra sesler, seçim ve son.
function choose(){
 return new Promise(done=>{
  const el=document.createElement('div');el.id='final';el.setAttribute('role','dialog');el.setAttribute('aria-label','Final seçimi');document.body.append(el);
  const F=HIKAYE.final,alive=s.party.filter(u=>u.hp),mage=alive.some(u=>u.id==='Mage');
  const card=(act,title,desc)=>'<button type="button" class="fchoice" data-f="'+act+'"><b>'+title+'</b><small>'+desc+'</small></button>';
  const main=()=>{el.innerHTML='<div class="final-in"><small>'+(mage?C.Mage[0].toUpperCase():'DUVARDAKİ SATIR')+'</small><p>'+(mage?F.lineMage:F.line)+'</p>'+card('break',...F.break)+card('free',...F.free)+'</div>';};
  const pick=()=>{el.innerHTML='<div class="final-in"><small>OZAN</small><p>'+F.pick+'</p>'+alive.map(u=>card('hero/'+u.id,u.name,'“'+F.last[u.id]+'”')).join('')+'<button type="button" class="fback" data-f="back">Geri</button></div>';};
  main();requestAnimationFrame(()=>el.classList.add('show'));
  el.addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;e.stopPropagation();tone('click');const f=b.dataset.f;
   if(f==='free'){pick();return;}if(f==='back'){main();return;}
   el.remove();done(f==='break'?{end:'break'}:{end:'free',hero:f.split('/')[1]});});
 });
}
async function finale(){
 await ozan(HIKAYE.final.silence);
 for(const [id,v] of finalVoices(s.party.map(u=>u.id)))await ozan(v,'ÇANIN İÇİNDEN'+(id?' · '+C[id][0].toLocaleUpperCase('tr'):''));
 const r=await choose();
 const texts=finishBoy(boy,r.end,r.hero,r.hero?C[r.hero][0]:'');boyWin(boy);saveBoy();
 for(const x of texts)await ozan(x);
}
async function pieceBanner(){banner('Çan Parçası',pieceCount(boy)+'/3 · seferler boyunca kalır','combo');tone('combo');await wait(1800);}
// Hamle sonunda düşen düşmanların son sözü.
async function fallLines(before){
 for(const e0 of before.enemies||[]){
  const e1=s.enemies.find(x=>x.id===e0.id);if(!e1||!e0.hp||e1.hp)continue;
  const n=s.map&&node(s);
  if(e0.id==='root'&&n?.name==='Kırık Kule'){foeSay('root',HIKAYE.foes.root.fall);
   if(!s.party.some(u=>u.id==='Warlock')&&!boy.record){boy.record=true;saveBoy();foeSay('root',HIKAYE.record);}}
  if(e0.id==='ash')foeSay('ash',HIKAYE.foes.ash.fall);
 }
 await sayChain;
}
const btn=(label,action,extra='',disabled=false)=>'<button type="button" data-do="'+action+'" '+extra+(disabled?' disabled':'')+'>'+label+'</button>';
const esc=x=>String(x);
const SFX=(()=>{
 let ctx,master,amb=null,nb;
 function A(){if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=.75;master.connect(ctx.destination);}if(ctx.state==='suspended')ctx.resume();return ctx;}
 function env(g,t,a,peak,d){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);}
 function osc(type,f,t,a,peak,d,f2){const c=A(),o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+a+d);env(g,t,a,peak,d);o.connect(g).connect(master);o.start(t);o.stop(t+a+d+.05);}
 function buf(){const c=A();if(!nb){nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=nb.getChannelData(0);let last=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;d[i]=w;}}return nb;}
 function noise(t,dur,peak,ft,fq,q=1){const c=A(),s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=buf();f.type=ft;f.frequency.value=fq;f.Q.value=q;env(g,t,.005,peak,dur);s.connect(f).connect(g).connect(master);s.start(t);s.stop(t+dur+.05);}
 const now=()=>A().currentTime;
 const P={
  hit(){const t=now();noise(t,.16,.45,'lowpass',1000);osc('sine',150,t,.004,.55,.2,45);},
  heavy(){const t=now();noise(t,.45,.7,'lowpass',450);osc('sine',95,t,.004,.9,.55,28);osc('square',60,t,.004,.08,.3,30);},
  shield(){const t=now();[660,990,1320].forEach((f,i)=>osc('triangle',f,t+i*.035,.01,.16,.55));},
  heal(){const t=now();[523,659,784,1046].forEach((f,i)=>osc('sine',f,t+i*.07,.02,.14,.4));},
  combo(){const t=now();[392,494,587,784].forEach((f,i)=>osc('sawtooth',f,t+i*.03,.02,.04,1.1));[784,1175,1568].forEach((f,i)=>osc('sine',f,t+.05*i,.02,.12,1.4));noise(t,.7,.12,'highpass',3500);},
  cancel(){const t=now();noise(t,.3,.35,'highpass',2600,2);osc('square',1900,t,.002,.05,.14,800);},
  gong(){const t=now();[1,2.76,5.4,8.93,13.3].forEach((m,i)=>osc('sine',82*m,t,.01,.3/(i+1),3.4-i*.45));noise(t,.18,.18,'bandpass',260,3);},
  click(){const t=now();osc('sine',1250,t,.002,.05,.04);},
  win(){const t=now();[523,659,784,1046].forEach((f,i)=>osc('triangle',f,t+i*.13,.02,.2,.4));osc('sine',1046,t+.52,.02,.16,1.3);osc('sine',1318,t+.52,.02,.1,1.3);},
  loss(){const t=now();[392,330,262,196].forEach((f,i)=>osc('triangle',f,t+i*.24,.02,.18,.55));},
  cast(){const t=now();osc('sine',380,t,.01,.09,.32,950);noise(t,.3,.07,'bandpass',1600,4);},
  swing(){const t=now();noise(t,.2,.22,'bandpass',700,1.4);}
 };
 function ambient(on,region){
  if(!ctx&&!on)return;const c=A();
  if(amb&&on&&amb.region===region)return;
  if(amb){const a=amb;a.g.gain.setTargetAtTime(.0001,c.currentTime,.4);setTimeout(()=>{try{a.s.stop();}catch{}},2000);amb=null;}
  if(!on)return;
  const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=buf();s.loop=true;f.type='lowpass';f.frequency.value=[420,300,520,240][region]??350;f.Q.value=.7;
  g.gain.value=.0001;g.gain.setTargetAtTime([.05,.06,.045,.07][region]??.05,c.currentTime,1.2);s.connect(f).connect(g).connect(master);s.start();amb={s,g,region};
 }
 return {play(n){try{P[n]?.();}catch{}},ambient,ctx:()=>A(),out:()=>master};
})();
function tone(type){if(cfg.sound&&type)SFX.play(type);}
/* iPhone sessiz mod: Web Audio varsayılan olarak sessiz tuşuna uyar. Oyunun sesini "medya oynatma" olarak bildirince
   sessiz modda da çalar (iOS 17+: navigator.audioSession; daha eskileri için ilk dokunuşta sessiz bir <audio> döngüsü). */
const SILENT_WAV='data:audio/wav;base64,UklGRsQPAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YaAPAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
let mediaUnlocked=false,mediaTrying=false,silentEl=null;
function setPlayback(){try{if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback';}catch{}}
setPlayback(); // sayfa açılır açılmaz: ilk ses başlamadan önce oturum türü belirlenmeli
function mediaSession(){
 setPlayback();
 if(mediaUnlocked||mediaTrying||!cfg.sound)return;
 // iOS medya oynatmayı yalnızca tamamlanmış dokunuşta (touchend/click) kabul eder; başarısızsa bir sonraki dokunuşta yeniden denenir
 try{
  if(!silentEl){silentEl=document.createElement('audio');silentEl.src=SILENT_WAV;silentEl.loop=true;silentEl.setAttribute('playsinline','');silentEl.setAttribute('x-webkit-airplay','deny');silentEl.disableRemotePlayback=true;silentEl.preload='auto';silentEl.volume=1;document.body.appendChild(silentEl);}
  mediaTrying=true;const p=silentEl.play();
  if(p&&p.then)p.then(()=>{mediaUnlocked=true;mediaTrying=false;try{const c=SFX.ctx();if(c.state!=='running')c.resume();}catch{}}).catch(()=>{mediaTrying=false;});
  else{mediaUnlocked=true;mediaTrying=false;}
 }catch{mediaTrying=false;}
}
for(const ev of ['touchend','click'])document.addEventListener(ev,()=>{if(cfg.sound)mediaSession();},true);
document.addEventListener('visibilitychange',()=>{if(!silentEl)return;if(document.hidden)silentEl.pause();else if(cfg.sound)silentEl.play().catch(()=>{});});

/* ---------- müzik: açılış/boss için gömülü parçalar, diğer yerlerde Hicaz makamında tepkili müzik ---------- */
const MUSIC=(()=>{
 let ctx,bus,duckG,tracks=[],dying=[],nb,mode='',region=0,tension=0,timer=0,step=0,next=0,cur=null,curName='',phrase=[],want={mode:'',region:0,tension:0};
 const buffers={},loading={};
 const ROOT=[146.83,130.81,164.81,110];
 const HICAZ=[0,1,4,5,7,8,10,12,13,16];
 const TEMPO={explore:64,battle:96,elite:96,boss:128,title:68};
 const hz=(s,o=0)=>ROOT[region]*Math.pow(2,(s+12*o)/12);
 function init(){
  if(ctx)return;ctx=SFX.ctx();bus=ctx.createGain();bus.gain.value=.0001;duckG=ctx.createGain();duckG.connect(SFX.out());bus.connect(duckG);
  nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 }
 function env(g,t,a,p,d){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);}
 function noise(t,d,p,type,f,q=1){const s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=nb;fl.type=type;fl.frequency.value=f;fl.Q.value=q;env(g,t,.004,p,d);s.connect(fl).connect(g).connect(bus);s.start(t);s.stop(t+d+.05);}
 function pad(t,f,d,v=.045){
  const fl=ctx.createBiquadFilter(),g=ctx.createGain();fl.type='lowpass';fl.frequency.value=520+tension*700;fl.Q.value=.6;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+d*.35);g.gain.linearRampToValueAtTime(.0001,t+d);fl.connect(g).connect(bus);
  for(const m of [1,1.006,.5]){const o=ctx.createOscillator();o.type=m===.5?'triangle':'sawtooth';o.frequency.value=f*m;o.connect(fl);o.start(t);o.stop(t+d+.1);}
 }
 function ney(t,f,d){
  const o=ctx.createOscillator(),l=ctx.createOscillator(),lg=ctx.createGain(),g=ctx.createGain(),fl=ctx.createBiquadFilter();
  o.type='triangle';o.frequency.setValueAtTime(f*.97,t);o.frequency.exponentialRampToValueAtTime(f,t+.09);
  l.frequency.value=5;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*.014,t+d*.6);l.connect(lg).connect(o.frequency);
  fl.type='lowpass';fl.frequency.value=2400;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.06,t+.1);g.gain.setValueAtTime(.06,t+d*.75);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(fl).connect(g).connect(bus);o.start(t);l.start(t);o.stop(t+d+.05);l.stop(t+d+.05);
  noise(t,Math.min(.25,d*.5),.01,'bandpass',f*2.2,3);
 }
 function pluck(t,f,v=.05){const o=ctx.createOscillator(),g=ctx.createGain(),fl=ctx.createBiquadFilter();o.type='sawtooth';o.frequency.value=f;fl.type='lowpass';fl.frequency.setValueAtTime(3000,t);fl.frequency.exponentialRampToValueAtTime(300,t+.25);env(g,t,.003,v,.3);o.connect(fl).connect(g).connect(bus);o.start(t);o.stop(t+.4);}
 function dum(t,v=1){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(42,t+.25);env(g,t,.004,.42*v,.32);o.connect(g).connect(bus);o.start(t);o.stop(t+.4);noise(t,.07,.09*v,'lowpass',380);}
 function tek(t,v=1){noise(t,.05,.06*v,'highpass',2400,1.2);}
 function bell(t,v=1){[1,2.76,5.4].forEach((m,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=ROOT[region]*.5*m;env(g,t,.01,.12*v/(i+1),2.6-i*.6);o.connect(g).connect(bus);o.start(t);o.stop(t+3);});}
 function melody(){const out=[];let d=Math.floor(Math.random()*4)+2;for(let i=0;i<6;i++){d=Math.max(0,Math.min(HICAZ.length-1,d+(Math.random()<.5?-1:1)*(Math.random()<.7?1:2)));out.push(HICAZ[d]);}return out;}
 function tick(){
  if(!ctx||!mode)return;
  const sp=60/((TEMPO[mode]||112)+(mode==='battle'?tension*10:0))/4;
  while(next<ctx.currentTime+.18){
   const t=next,s=step%16,bar=Math.floor(step/16);
   if(mode==='overlay'){if(s===0||s===8)dum(t,.8);else if([4,6,12,14].includes(s))tek(t,.7);else if(s%2)tek(t,.25);}
   else if(mode==='explore'||mode==='title'){
    if(s===0&&bar%2===0){pad(t,hz(0,-1),sp*32);pad(t,hz(7,-1),sp*32,.03);if(mode==='title'||bar%4===0)bell(t,.5);}
    if(s%4===0&&bar%2===1&&Math.random()<.7){if(!phrase.length)phrase=melody();const n=phrase.shift();ney(t,hz(n,1),sp*(Math.random()<.4?8:4));}
    if(s===8&&bar%2===0)pluck(t,hz(0),.03);
   }else{
    if(s===0){pad(t,hz(bar%4===2?5:0,-1),sp*16,.04+tension*.02);}
    const P=mode==='boss'?[1,0,0,1,0,0,1,0,1,0,1,0,0,1,0,1]:[1,0,0,0,1,0,1,0,1,0,1,0,1,0,0,0];
    if(s===0||s===8||(mode==='boss'&&s===10))dum(t,s===0?1:.75);
    else if(P[s])tek(t,mode==='boss'?1:.8);
    if(tension&&s%2===1)tek(t,.35);
    if(s%4===0)pluck(t,hz([0,0,7,5][s/4]+(bar%4===3?1:0),0),.035);
    if(bar%2===1&&s%4===2&&Math.random()<.5){if(!phrase.length)phrase=melody();ney(t,hz(phrase.shift(),1),sp*3);}
    if(mode==='boss'&&s===0&&bar%4===0)bell(t,1);
   }
   next+=sp;step++;
  }
 }
 async function load(name){
  if(buffers[name]||loading[name]||!window.KG_MUSIC?.[name])return buffers[name];
  loading[name]=true;
  try{const bin=atob(KG_MUSIC[name]),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);buffers[name]=await ctx.decodeAudioData(u.buffer);}catch{buffers[name]=null;}
  apply();return buffers[name];
 }
 // Her parçanın kendi kazancı var: eskisi 0,45 sn'de tamamen susar ve durur, yenisi ardından girer (üst üste binme olmaz).
 const OUT=.45,IN_DELAY=.35,IN=.5,LEVEL=.8;
 function stopTrack(){
  if(!ctx)return;const now=ctx.currentTime;
  for(const t of tracks){const g=t.g.gain;g.cancelScheduledValues(now);g.setValueAtTime(g.value,now);g.linearRampToValueAtTime(0,now+OUT);try{t.src.stop(now+OUT+.02);}catch{}t.dying=true;dying.push(t);t.src.onended=()=>{dying=dying.filter(x=>x!==t);};}
  tracks=[];cur=null;curName='';
 }
 function startTrack(name){
  const now=ctx.currentTime,src=ctx.createBufferSource(),g=ctx.createGain();
  src.buffer=buffers[name];src.loop=true;g.gain.setValueAtTime(0,now);g.gain.setValueAtTime(0,now+IN_DELAY);g.gain.linearRampToValueAtTime(LEVEL,now+IN_DELAY+IN);
  src.connect(g).connect(duckG);src.start(now+IN_DELAY);tracks.push({src,g,name});cur=src;curName=name;
 }
 function preload(){if(!ctx||!window.KG_MUSIC)return;(async()=>{for(const k of Object.keys(KG_MUSIC)){if(!buffers[k]&&!loading[k])await load(k);}})();}
 function apply(){
  if(!ctx)return;const now=ctx.currentTime;
  const fileName=window.KG_MUSIC?.[want.mode]?want.mode:want.mode==='elite'&&window.KG_MUSIC?.battle?'battle':'';
  if(fileName&&window.KG_MUSIC?.[fileName]){
   if(curName!==fileName){if(curName)stopTrack();if(buffers[fileName])startTrack(fileName);else load(fileName);}
   // dosya çalarken ağır saldırı hazırlığında üstüne hafif düm-tek katmanı
   const over=want.tension&&(want.mode==='battle'||want.mode==='elite');
   if(over&&mode!=='overlay'){mode='overlay';step=0;next=now+.1;}else if(!over)mode='';
   bus.gain.setTargetAtTime(over?.7:.0001,now,.5);return;
  }
  stopTrack();
  if(want.mode!==mode||want.region!==region){mode=want.mode;region=want.region;phrase=[];step=0;next=now+.1;}
  tension=want.tension;
  bus.gain.setTargetAtTime(mode?1.1:.0001,now,.6);
 }
 function set(m,r,te){
  want={mode:m,region:r,tension:te?1:0};
  if(!m){if(ctx){bus.gain.setTargetAtTime(.0001,ctx.currentTime,.4);stopTrack();mode='';}return;}
  init();apply();preload();
  if(!timer)timer=setInterval(tick,50);
 }
 function duck(on){if(!duckG)return;const t=ctx.currentTime;duckG.gain.cancelScheduledValues(t);duckG.gain.setValueAtTime(duckG.gain.value,t);duckG.gain.linearRampToValueAtTime(on?.3:1,t+(on?.25:.8));}
 return {duck,set,preload,debug:()=>[...dying.map(t=>[t.name+'(susuyor)',+t.g.gain.value.toFixed(3)]),...tracks.map(t=>[t.name,+t.g.gain.value.toFixed(3)])],state:()=>({mode,curName,decoded:Object.keys(buffers).filter(k=>buffers[k])})};
})();
function musicState(){
 if(!cfg.sound||!cfg.music)return MUSIC.set('',0,0);
 if(menu==='title')return MUSIC.set(splash?'':'title',3,0);
 const r=Math.min(s.step||0,3);
 if(s.screen==='battle'||s.screen==='loss'&&s.enemies){const nt=s.map&&node(s).type,boss=nt==='boss';const heavy=(s.enemies||[]).some(e=>e.hp&&e.intent?.big&&!e.intent.cancel);return MUSIC.set(boss?'boss':nt==='elite'?'elite':'battle',r,heavy);}
 if(s.screen==='roster')return MUSIC.set('explore',0,0);
 return MUSIC.set('explore',r,0);
}

function bonuses(){
 const {edge,ward,hex}=s.bonus;
 const r=(s.relics||[]).map(k=>RELICS[k][0]);
 return [...r,edge?'Vuruş +'+edge:0,ward?'Savaş başı '+ward+' kalkan':0,hex?'Lanet/Zehir +'+hex:0].filter(Boolean).join(' · ')||'Aktif sefer bonusu yok';
}
function nodeName(n){return n.name||(n.type==='route'?ROUTES[n.route][0]:n.type==='event'?'Bilinmeyen olay':n.type==='fight'||n.type==='elite'?n.foes.map(id=>FOES[id][0]).join(' · '):NODE[n.type]);}
function nodeDesc(n){
 if(n.type==='route')return ROUTES[n.route][1];
 if(n.type==='fight')return n.foes.length+' düşman · +'+KOR.fight+' Kor · 3 ödülden biri';
 if(n.type==='elite')return 'Zor savaş · +'+KOR.elite+' Kor · iki kalıntı seçeneği';
 if(n.type==='event')return 'Riskli ya da güvenli bir karar.';
 if(n.type==='rest')return 'Dinlen ya da bir yeteneği güçlendir.';
 if(n.type==='shop')return 'Korla yükseltme, kalıntı ya da merhem al.';
 if(n.type==='boss')return 'Kor Çanı ve Kül Yankısı.';
 return '';
}
function nodeTitle(){if(!s.map)return MAP[Math.min(s.step||0,3)];const n=node(s);return n.type==='fight'||n.type==='elite'?(n.name||MAP[n.r]):nodeName(n);}
const NODE_ICON={
 fight:'<path d="M6 18L18 6M15 6h3v3M6 6l12 12M6 15v3h3"/>',
 elite:'<path d="M12 3l2.6 5.6 6 .7-4.5 4 1.3 6-5.4-3.1-5.4 3.1 1.3-6-4.5-4 6-.7z"/>',
 event:'<path d="M9 9a3 3 0 1 1 4.2 2.8c-.8.4-1.2 1-1.2 1.9V15M12 18.5v.5"/>',
 rest:'<path d="M12 3c2 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8z"/>',
 shop:'<path d="M6 9h12l-1 10H7zM9 9V7a3 3 0 0 1 6 0v2"/>',
 route:'<path d="M12 21V4M12 5h6l2 2-2 2h-6M12 11H6l-2 2 2 2h6"/>',
 boss:'<path d="M12 3a1.5 1.5 0 0 1 1.5 1.5c3 .8 4.5 3.5 4.5 6.5v4l2 2H4l2-2v-4c0-3 1.5-5.7 4.5-6.5A1.5 1.5 0 0 1 12 3zM10 20a2 2 0 0 0 4 0"/>'
};
const icon=t=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+NODE_ICON[t]+'</svg>';
function mapView(mini){
 const rows=s.map,RH=mini?34:76,H=(rows.length-1)*RH+(mini?36:120),top=mini?18:46;
 const pos=(r,c)=>[(c+1)/(rows[r].length+1)*100,top+(rows.length-1-r)*RH];
 const vis=new Set(s.visited.map(([r,c])=>r+':'+c)),ok=new Set(s.screen==='map'?choices(s):[]);
 let paths='';
 rows.forEach((row,r)=>row.forEach((n,a)=>(n.links||[]).forEach(b=>{
  const [x1,y1]=pos(r,a),[x2,y2]=pos(r+1,b),walked=vis.has(r+':'+a)&&vis.has((r+1)+':'+b),next=r===s.row&&a===s.col&&ok.has(b);
  paths+='<line x1="'+x1+'%" y1="'+y1+'" x2="'+x2+'%" y2="'+y2+'" class="'+(walked?'walked':next?'next':r<s.row?'past':'')+'"/>';
 })));
 const bands=[[0,3,'I'],[4,7,'II'],[8,10,'III']].map(([a,b,l])=>{const y1=pos(b,0)[1]-RH/2,y2=pos(a,0)[1]+RH/2;return '<div class="band b'+l.length+'" style="top:'+y1+'px;height:'+(y2-y1)+'px"><span>'+l+'</span></div>';}).join('');
 let nodes='';
 rows.forEach((row,r)=>row.forEach((n,c)=>{
  const [x,y]=pos(r,c),here=r===s.row&&c===s.col,avail=!mini&&r===s.row+1&&ok.has(c),seen=vis.has(r+':'+c),near=r<=s.row+1;
  const cls='mnode t-'+n.type+(here?' here':'')+(avail?' avail':'')+(seen?' seen':'')+(r>s.row+1?' fog':'')+(r<=s.row&&!seen?' gone':'')+(avail&&c===mapSel?' sel':'');
  const label=near||n.type==='boss'?nodeName(n):NODE[n.type];
  const pc=(n.name==='Kırık Kule'&&!boy.pieces.tower)||(n.type==='boss'&&!boy.pieces.bell)||(n.type==='event'&&n.event==='chime'&&near&&!boy.pieces.chime)?'<b class="piece" title="Çan Parçası">Ω</b>':'';
  nodes+=mini?'<i class="'+cls+'" style="left:'+x+'%;top:'+y+'px">'+icon(n.type)+pc+'</i>':
   btn(icon(n.type)+pc+(avail||n.type==='boss'||here?'<span class="mlabel">'+(here?'Buradasın':n.type==='boss'?'Kor Çanı':n.type==='route'?ROUTES[n.route][0]:NODE[n.type])+'</span>':''),avail?'msel/'+c:'noop','class="'+cls+'" style="left:'+x+'%;top:'+y+'px" aria-label="'+NODE[n.type]+': '+label+'"',!avail);
 }));
 return '<div class="mapwrap'+(mini?' mini':'')+'"><div class="map" style="height:'+H+'px">'+bands+'<svg class="links" width="100%" height="'+H+'" aria-hidden="true">'+paths+'</svg>'+nodes+'</div></div>';
}
const RELIC_GLYPH={edge:'†',ward:'⬢',hex:'❂',bell:'Ω',moss:'❦',purse:'◎'};
function relicShelf(){
 const rel=s.relics||[],b=s.bonus||{};
 const r=rel.map(k=>'<i class="relic" title="'+RELICS[k][1]+'"><b>'+RELIC_GLYPH[k]+'</b>'+RELICS[k][0]+'</i>');
 if(s.route==='risk')r.push('<i class="relic" title="Doğrudan saldırılara +3"><b>»</b>Kor Köprüsü</i>');
 const extraWard=(b.ward||0)-(rel.includes('ward')?6:0);if(extraWard>0)r.push('<i class="relic" title="Savaş başı kalkanı"><b>⬡</b>Kalkan +'+extraWard+'</i>');
 const extraEdge=(b.edge||0)-(rel.includes('edge')?2:0)-(s.route==='risk'?3:0);if(extraEdge>0)r.push('<i class="relic" title="Doğrudan saldırı"><b>+</b>Vuruş +'+extraEdge+'</i>');
 return '<div class="shelf">'+(r.length?r.join(''):'<span class="muted small">Henüz kalıntı yok</span>')+'<i class="relic kor"><b>◆</b>'+(s.kor||0)+' Kor</i></div>';
}
function upCompare(o){
 const x=UPGRADES[o.hero].find(y=>y[0]===o.id),base=C[o.hero][6+x[1]],m=x[2];
 if(m.power!=null)return base.power+' → '+m.power;
 if(m.markLen)return 'İşaret 2 → '+m.markLen+' aşama';
 if(m.cost!=null)return 'Bedel 4 → '+m.cost+' can';
 if(m.ticks)return 'Tik 2 → '+m.ticks;
 if(m.dot)return 'Zehir 3 → '+m.dot;
 return '';
}
function offerCard(o,action,disabled=false){
 const [t,d]=offerLabel(o),badge=o.price?o.price+' KOR':({up:'YÜKSELTME',relic:'KALINTI',heal:'İYİLEŞME'})[o.kind];
 const gl=o.kind==='up'?'<span class="gl big" style="--c:'+C[o.hero][4]+'">'+C[o.hero][5]+'</span>':o.kind==='relic'?'<span class="gl big relicgl">'+RELIC_GLYPH[o.id]+'</span>':'<span class="gl big healgl">❧</span>';
 const cmp=o.kind==='up'?'<em class="cmp">'+upCompare(o)+'</em>':'';
 return btn(gl+'<span class="oc"><i class="kind k-'+o.kind+'">'+badge+'</i><b>'+t+(o.sold?' · alındı':'')+'</b>'+cmp+'<small>'+d+'</small></span>',action,'class="choice offer"',disabled);
}
function shareRun(){
 const won=s.screen==='win',url=location.origin+location.pathname+'?seed='+s.seed;
 const text='Kül Geçidi · '+(won?'Geçit açıldı':'Sefer sona erdi')+'\n'+s.party.map(u=>u.name).join(' · ')+'\n'+s.fights.length+' savaş · '+s.fights.reduce((a,b)=>a+b,0)+' tur'+(Object.keys(s.combos).length?' · '+Object.entries(s.combos).map(([n,k])=>n+' ×'+k).join(', '):'')+'\nAynı haritayı dene: '+url;
 if(navigator.share)navigator.share({text}).catch(()=>{});
 else if(navigator.clipboard)navigator.clipboard.writeText(text).then(()=>banner('Kopyalandı','Sonuç ve harita bağlantısı panoda','note')).catch(()=>{});
}
function snapshot(){return {hp:s.party.map(u=>u.hp),kor:s.kor,rel:[...s.relics],ups:s.party.reduce((a,u)=>a+u.up.length,0),ward:s.bonus.ward,edge:s.bonus.edge};}
function outcome(b,title){
 const out=[],dh=s.party.reduce((a,u,i)=>a+u.hp-b.hp[i],0),dk=s.kor-b.kor,nr=s.relics.filter(r=>!b.rel.includes(r)),nu=s.party.reduce((a,u)=>a+u.up.length,0)-b.ups;
 nr.forEach(r=>out.push(RELICS[r][0]));if(nu>0)out.push('+'+nu+' yükseltme');
 if(dk)out.push((dk>0?'+':'')+dk+' Kor');if(dh)out.push((dh>0?'+':'')+dh+' can');
 if(s.bonus.ward>b.ward)out.push('Kalkan +'+(s.bonus.ward-b.ward));if(s.bonus.edge>b.edge)out.push('Vuruş +'+(s.bonus.edge-b.edge));
 if(dh>0)s.party.forEach((u,i)=>{if(u.hp>b.hp[i])Scene3D.leaves('h:'+u.id);});
 if(dh<0)s.party.forEach((u,i)=>{if(u.hp<b.hp[i])Scene3D.play('h:'+u.id,'hit',null);});
 banner(title,out.join(' · ')||'Bir şey değişmedi','note');tone(nr.length||nu>0?'combo':dh>0?'heal':dh<0?'hit':'click');
}
function partyLine(){return '<p class="small party-line">'+s.party.map(u=>u.name+' '+u.hp+'/'+u.max).join(' · ')+' · <b class="kor">'+s.kor+' Kor</b></p>';}
function ruleText(b){
 return ({melee:'Yakın dövüş · ön saftan',range:'Menzilli · iki saf',ally:'Yaşayan müttefik',self:'Yalnızca kendisi'})[b.reach];
}
function preview(a,t,b){
 const shield=t.shield+t.pal, dmg=n=>Math.min(t.hp,Math.max(0,n-shield));
 const base=(b.reach==='range'||b.reach==='melee')&&b.kind!=='curse'?dmg(strength(s,a,t,b))+' can hasarı. ':'';
 const gain=n=>Math.min(t.max-t.hp,n);
 if(base&&Number.parseInt(base,10)>=t.hp)return base+' Hedef düşer.';
 const states={wet:'Islak uygulanır.',freeze:t.st.wet?'Islak tüketilir, Donmuş uygulanır.':'Soğumuş uygulanır.',break:t.st.frozen?'Donmuş tüketilir.'+(t.intent.big&&!t.intent.cancel?' Ağır saldırı iptal edilir.':''):'',mark:'İşaret uygulanır.',trap:'Tuzak kurulur.',blood:a.name+' 4 can harcar.',curse:(t.st.mark?dmg(b.power+s.bonus.hex)+' anlık hasar. ':'')+'Lanet · 2 × '+(b.power+s.bonus.hex)+' hasar.',hot:'İyileşme · iki turda en fazla '+b.power+' can/tur.',clean:'+'+gain(b.power)+' can. Yanık temizlenir.',guard:'Siper kalkanı '+Math.max(t.shield,b.power)+' olur.',shield:'Muhafız kalkanı '+Math.max(t.pal,b.power)+' olur (tavan 18).',bark:'+'+gain(RULE.barkHeal)+' can. Kabuk kalkanı '+Math.max(t.shield,b.power)+' olur.',totem:'Totem · sonraki doğrudan vuruş +'+b.power+' hasar.'};
 return base+(states[b.kind]||'');
}
function chips(u){
 return Object.entries(u.st).map(([k,v])=>'<i class="chip c-'+k+'">'+statusNames[k]+(v?.left?' '+v.left:k==='mark'?' '+v:'')+'</i>').join('');
}
function intentText(u){
 const i=u.intent;if(!i)return '';
 if(i.cancel||(!i.big&&u.st.trap))return '<span class="intent off">✕ Saldırı iptal edildi</span>';
 const t=s.party.find(x=>x.id===i.target),dmg=intentDamage(s,u),lethal=t&&t.hp>0&&dmg>=t.hp+t.shield+t.pal;
 return '<span class="intent '+(i.big?'big':'')+'">'+(i.big?'⚠ AĞIR ':'⚔ ')+dmg+' <small>→ '+(t?t.name:i.target)+'</small></span>'+(lethal?'<span class="lethal">☠ ÖLÜMCÜL</span>':'');
}
/* ---------- sahne görünümü ---------- */
function battleCtx(){
 const a=s.party?.find(u=>u.id===selected), b=a&&skill>=0?ability(a,skill):null, targets=b?valid(s,a,skill):[];
 return {a,b,targets,t:targets.find(u=>u.id===target)};
}
const clueFlags=()=>{const won=Object.keys(boy.ends||{}).length>0;return {forest:!!boy.clue.forest||won,tower:!!boy.clue.tower||won};};
function sceneView(){
 if(['rest','event','shop'].includes(s.screen))return {clues:{},region:Math.min(s.step,3),set:s.screen==='rest'?'camp':s.screen,setId:s.screen==='event'?s.event:null,heroes:s.party.map(u=>({id:u.id,row:u.row,hp:u.hp})),foes:[]};
 if(s.screen==='roster')return {region:0,roster:true,heroes:s.pick.map(id=>({id,row:C[id][2],hp:1,selected:false})),foes:[]};
 const {a,targets}=battleCtx(),inBattle=s.screen==='battle'||s.screen==='loss';
 const threats={};
 if(s.screen==='battle')for(const e of alive(s.enemies)){const i=e.intent;if(i&&!i.cancel&&!(!i.big&&e.st.trap)){threats[i.target]=i.big?'big':threats[i.target]||'norm';}}
 return {region:Math.min(s.step,3),
  heroes:s.party.map(u=>({id:u.id,row:u.row,hp:u.hp,selected:u===a&&skill<0||u===a&&!targets.length,chosen:u.id===target,valid:targets.includes(u),threat:threats[u.id],frozen:false})),
  clues:clueFlags(),keyLit:(boy.parts.Warrior||0)>=1,
  playing,foes:inBattle?s.enemies.map(e=>({aim:s.screen==='battle'&&e.intent&&!e.intent.cancel&&!(!e.intent.big&&e.st.trap)?'h:'+e.intent.target:null,id:e.id,row:e.row,hp:e.hp,heavy:e.intent?.big&&!e.intent.cancel,cancelled:e.intent?.big&&e.intent.cancel,chosen:e.id===target,valid:targets.includes(e),frozen:!!e.st.frozen})):[]};
}
function plates(){
 if(s.screen==='roster')return s.pick.map(id=>'<div class="plate hero mini" data-key="h:'+id+'"><b>'+C[id][0]+'</b><small>'+ROLE_TAG[C[id][2]]+'</small></div>').join('');
 if(!s.party)return '';
 const {a,targets}=battleCtx(),battle=s.screen==='battle';
 const foes=(battle||s.screen==='loss')?s.enemies:[];
 return foes.map(u=>{
  const valid=targets.includes(u),cls='plate foe'+(u.hp?'':' down')+(valid?' valid':'')+(u.id===target?' chosen':'')+(u.intent?.big&&!u.intent.cancel&&u.hp?' heavy':'');
  return btn((u.hp&&battle?intentText(u):'')+'<b>'+u.name+'</b>'+hpBar(u)+(u.hp?'<span class="chips">'+chips(u)+'</span>':''),'unit/'+u.id,'class="'+cls+'" data-key="e:'+u.id+'" aria-label="'+u.name+' '+u.hp+' can"',!u.hp||!battle||(skill>=0&&!valid));
 }).join('')+s.party.map(u=>{
  const valid=targets.includes(u),cls='plate hero'+(u.hp?'':' down')+(valid?' valid':'')+(u.id===target?' chosen':'')+(u===a?' sel':'')+(battle&&u.acted?' acted':'');
  return '<div class="'+cls+'" data-key="h:'+u.id+'" aria-hidden="true"><b>'+u.name+(battle&&u.acted&&u.hp?' <em>✓</em>':'')+'</b>'+hpBar(u)+(u.hp?'<span class="chips">'+chips(u)+'</span>':'')+'</div>';
 }).join('');
}
function ghostFor(u){
 const {a,b}=battleCtx();if(!b||u.id!==target||!a)return null;
 const sh=u.shield+u.pal,hurt=n=>Math.min(u.hp,Math.max(0,n-sh));
 if((b.reach==='range'||b.reach==='melee')&&b.kind!=='curse')return {dmg:hurt(strength(s,a,u,b))};
 if(b.kind==='curse'&&u.st.mark)return {dmg:hurt(b.power+s.bonus.hex)};
 if(b.kind==='clean')return {heal:Math.min(u.max-u.hp,b.power)};
 if(b.kind==='bark')return {heal:Math.min(u.max-u.hp,RULE.barkHeal)};
 return null;
}
function hpBar(u){
 const sh=u.pal+u.shield,gh=ghostFor(u);
 const ghost=gh?.dmg?'<em class="gd" style="left:'+(100*(u.hp-gh.dmg)/u.max)+'%;width:'+(100*gh.dmg/u.max)+'%"></em>':gh?.heal?'<em class="gh" style="left:'+(100*u.hp/u.max)+'%;width:'+(100*gh.heal/u.max)+'%"></em>':'';
 const after=gh?.dmg?' → '+(u.hp-gh.dmg):gh?.heal?' → '+(u.hp+gh.heal):'';
 return '<span class="hpb'+(C[u.id]?' ally':'')+'"><i style="width:'+(100*(u.hp-(gh?.dmg||0))/u.max)+'%"></i>'+ghost+(sh?'<u style="width:'+Math.min(100,100*sh/u.max)+'%"></u>':'')+'<span>'+u.hp+after+'/'+u.max+(sh?' · ⛨'+sh:'')+'</span></span>';
}
function placePlates(){
 const box=$('#plates');if(!box)return;const H=box.clientHeight,W=box.clientWidth;
 for(const el of box.children){
  const key=el.dataset.key,foe=key[0]==='e';
  const p=Scene3D.project(key,foe?'top':'feet');if(!p){el.style.visibility='hidden';continue;}
  const w=el.offsetWidth,h=el.offsetHeight;
  let x=Math.max(4,Math.min(W-w-4,p.x-w/2)),y=foe?p.y-h-2:p.y+2;
  if(!foe)y=Math.max(4,Math.min(H-h-4,y));else y=Math.max(4,y);
  el.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0)';el.style.visibility='visible';
 }
}
/* ---------- paneller ---------- */
function topBar(){
 const route=s.screen==='roster'?'':'<ol class="route" aria-label="Sefer rotası">'+MAP.map((n,i)=>'<li class="'+(i===s.step?'here':i<s.step?'done':'')+'" title="'+n+'"><span>'+(i<s.step?'✓':i+1)+'</span></li>').join('')+'</ol>';
 return '<div class="brand"><h1>Kül Geçidi</h1><small>'+(s.screen==='roster'?'Sekiz sınıf · dört kahraman':nodeTitle()+(s.screen==='battle'?' · Tur '+s.turn:''))+'</small></div>'+route+
  btn(cfg.sound?'🔊':'🔇','mute','class="icon" aria-pressed="'+!cfg.sound+'" aria-label="Sesi '+(cfg.sound?'kapat':'aç')+'"')+btn('☰','menu','class="icon" aria-label="Ana menü"')+btn('⏩','fast','class="icon'+(fast?' on':'')+'" aria-pressed="'+fast+'" aria-label="Hızlı animasyon '+(fast?'açık':'kapalı')+'"')+'';
}
function battlePanel(){
 const {a,b,t,targets}=battleCtx();
 const hint=s.step===0&&s.turn===1&&(showHint||!read(HINT))?'<p class="hint">'+tip(s.party.map(u=>u.id))+'</p>':'';
 const tabs='<div class="tabs">'+s.party.map(u=>btn('<span class="gl" style="--c:'+C[u.id][4]+'">'+C[u.id][5]+'</span><b>'+u.name+'</b><small>'+(u.hp?u.acted?'Oynadı':'Hazır':'Düştü')+'</small>','unit/'+u.id,'class="tab'+(u===a?' on':'')+(u.acted||!u.hp?' used':'')+(targets.includes(u)?' valid':'')+(u.id===target?' chosen':'')+'" aria-pressed="'+(u===a)+'"',!u.hp)).join('')+'</div>';
 let body;
 if(!a)body='<p class="muted pad">Bir kahramana dokun: sahnede veya yukarıdaki sekmelerde.</p>';
 else{
  body='<div class="skills">'+[0,1,2].map(k=>{const v=ability(a,k),ok=valid(s,a,k).length;return btn('<b>'+v.name+'</b><small>'+(a.cd[k]?'⧗ '+a.cd[k]+' tur':a.acted?'Eylem kullanıldı':ruleText(v))+'</small>','skill/'+k,'class="skill'+(skill===k?' on':'')+'" aria-pressed="'+(skill===k)+'"',!ok);}).join('')+'</div>';
  if(b)body+='<p class="desc">'+b.desc+'</p>'+(t?'<p class="preview" id="preview"><b>'+t.name+'</b> · '+preview(a,t,b)+'</p>':'<p class="preview wait">Sahnede parlayan bir hedefe dokun.</p>')+
   '<div class="bar">'+btn('Geri','back')+btn('Onayla','confirm','class="primary"',!t||locked)+'</div>';
 }
 const left=s.party.filter(u=>u.hp&&!u.acted).length;
 const retarget=s.log.findLast(x=>x.type==='retarget');
 return hint+tabs+body+(retarget?'<p class="muted small">'+retarget.msg+'</p>':'')+
  '<div class="bar">'+btn('Turu bitir'+(left?' · '+left+' eylem kaldı':''),'end','class="end'+(left?'':' primary')+'"')+'</div>'+
  relicShelf()+
  '<details><summary>Savaş kuralları ve kombolar</summary><p>Yakın dövüş ön saftan başlar. Karşı ön saf boşalınca arka safa ulaşır. Menzilli yetenekler iki safa ulaşır.</p><p>Islat → Dondur → Kır ağır saldırıyı keser. İşaret → Lanet iki normal tike ek bir anlık tik verir. Yosun Dikişi → Yemin Duvarı gerçek iyileşmede aktif Muhafız kalkanını +3 artırır (tavan 18).</p></details>'+
  '<details><summary>Savaş günlüğü</summary>'+s.log.slice().reverse().map(x=>'<p class="small">'+x.msg+'</p>').join('')+'</details>';
}
function panel(){
 if(s.screen==='roster')return '<h2>Kadronu kur <span class="count">'+s.pick.length+'/4</span></h2>'+(urlSeed!=null?'<p class="ask">Paylaşılan harita: '+urlSeed+'. Kadronu seç, aynı geçitte şansını dene.</p>':'')+'<p class="muted small">Seçtiğin kahramanlar sahnede saflarına dizilir.</p><div class="cards">'+
  Object.entries(C).map(([id,d])=>btn('<span class="gl" style="--c:'+d[4]+'">'+d[5]+'</span><span><b>'+d[0]+'</b> <i class="row">'+ROLE_TAG[d[2]]+'</i><small>'+d[1].split('/ ')[1]+'</small><small class="sk">'+d[6].name+' · '+d[7].name+'</small>'+(boy.given[id]?'<small class="given">Anısını verdi</small>':'')+'</span>','pick/'+id,'class="classcard" aria-pressed="'+s.pick.includes(id)+'"',!s.pick.includes(id)&&s.pick.length===4)).join('')+'</div>'+
  '<details class="lore"><summary>Kahramanların hikâyesi</summary>'+Object.keys(C).map(id=>{const l=heroLore(boy,id);return '<p><b>'+C[id][0]+'</b> '+l.debt+(l.parts.length?'<span class="parts">'+l.parts.map(x=>'<i>“'+x+'”</i>').join('')+'</span>':'')+(l.parts.length<l.total?'<small class="muted"> · '+l.parts.length+'/'+l.total+' iz</small>':'')+'</p>';}).join('')+'</details>'+
  '<div class="bar sticky">'+btn('Önerilen ekip','recommended')+btn('Sefere başla','start','class="primary"',s.pick.length!==4)+'</div>';
 if(s.screen==='battle')return battlePanel();
 if(s.screen==='reward'){
  return '<h2>'+(s.offer?.length===2?'Ocak · bir yeteneği güçlendir':'Bir ödül seç')+'</h2>'+relicShelf()+'<div class="cards one">'+s.offer.map((o,i)=>offerCard(o,'reward/'+i)).join('')+'</div>'+partyLine();
 }
 if(s.screen==='map'){
  const ok=choices(s),sel=ok.includes(mapSel)?s.map[s.row+1][mapSel]:null;
  return '<div class="maphead"><h2>Geçit haritası</h2><small><b class="pcount" title="Çan Parçası">Ω '+pieceCount(boy)+'/3</b> · '+PERDE[Math.min(2,Math.floor((s.row+1)/4))]+'</small></div>'+relicShelf()+mapView(false)+
   (sel?'<div class="mapsel"><i class="kind k-'+sel.type+'">'+NODE[sel.type].toUpperCase()+'</i><b>'+nodeName(sel)+'</b><small>'+nodeDesc(sel)+'</small><div class="bar">'+btn('Geri','msel/-1')+btn('Git','go/'+mapSel,'class="primary"')+'</div></div>':'<p class="muted small center">Parlayan bir düğüme dokun.</p>')+partyLine();
 }
 if(s.screen==='event'){
  const e=eventDef(s.event);
  return '<h2>'+e.title+'</h2><p class="story">'+eventText(boy,e.id,e.text)+'</p><div class="cards one">'+e.opts.map((o,i)=>btn('<b>'+o[0]+'</b><small>'+o[1]+'</small>','ev/'+i,'class="choice"',!canChoose(s,i))).join('')+'</div>'+partyLine();
 }
 if(s.screen==='rest'){
  return '<h2>'+(nodeName(node(s)))+'</h2><p class="story">Közün başında bir soluk. Ya yaralarını sar ya da silahını bile.</p><div class="cards one">'+
   btn('<b>Dinlen</b><small>Yaşayanlar +'+(14+(s.bonus.moss||0))+' can, düşmüşler 10 canla kalkar.</small>','rest/heal','class="choice"')+
   btn('<b>Güçlendir</b><small>İki yetenek yükseltmesinden birini seç.</small>','rest/up','class="choice"',!offerUp(s))+'</div>'+partyLine();
 }
 if(s.screen==='shop'){
  return '<h2>Tüccar</h2><p class="muted small">Kor: <b class="kor">'+s.kor+'</b></p><div class="cards one">'+s.stock.map((o,i)=>offerCard(o,'buy/'+i,o.sold||s.kor<o.price||(o.kind==='relic'&&s.relics.includes(o.id)))).join('')+'</div><div class="bar">'+btn('Ayrıl','leave','class="primary"')+'</div>'+partyLine();
 }
 const won=s.screen==='win',combos=Object.entries(s.combos).map(([name,n])=>name+' ×'+n).join(' · ');
 return '<section class="result"><h2>'+(won?(boy.last==='free'?HIKAYE.final.titleFree:HIKAYE.final.titleBreak):'Sefer sona erdi')+'</h2><p class="small muted">Çan Parçası '+pieceCount(boy)+'/3</p><p>'+s.fights.length+' savaş · '+s.fights.reduce((a,b)=>a+b,0)+' tur · sıra '+(s.row+1)+'/'+s.map.length+' · '+s.kor+' Kor</p>'+
  mapView(true)+'<h3>Kombolar</h3><p>'+(combos||'Bu sefer kombo tetiklenmedi.')+'</p>'+relicShelf()+'<p class="small muted">'+s.rewards.join(' · ')+'</p><p class="tiny">Harita kodu (seed): '+s.seed+'</p>'+
  '<div class="bar">'+btn('Paylaş','share')+btn('Aynı haritayla yeniden','replay')+'</div><div class="bar">'+btn('Ana menü','home')+btn('Yeni sefer','reset','class="primary"')+'</div></section>';
}
let toastTimer=0;
function toast(){
 const el=$('#toast'),f=s.screen==='battle'?(s.feedback||s.log.at(-1)):null;
 if(!f){el.className='';el.textContent='';return;}
 if(el.dataset.msg===f.msg)return;
 el.dataset.msg=f.msg;el.textContent=f.msg;el.className='show '+(f.type||'');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3200);
}
function render(){const real=s;if(vs)s=vs;try{renderInner();}finally{s=real;}try{musicState();}catch{}}
function renderInner(){
 if(menu==='title'){renderTitle();return;}
 $('#title').innerHTML='';$('#title').dataset.h='';
 const open=[...document.querySelectorAll('#panel details')].map(x=>x.open);
 document.body.dataset.screen=s.screen;SFX.ambient(cfg.sound&&!cfg.music,Math.min(s.step||0,3));
 $('#top').innerHTML=topBar();
 $('#plates').innerHTML=plates();
 const prevMap=document.querySelector('#panel .mapwrap:not(.mini)'),prevTop=prevMap?prevMap.scrollTop:null;
 $('#panel').innerHTML=panel();
 for(const [i,d] of [...document.querySelectorAll('#panel details')].entries())d.open=!!open[i];
 // Harita yalnızca yeni bir sıraya geçince kendini kaydırır; oyuncu yukarı bakarken dokunuşla geri zıplamaz.
 const mw=document.querySelector('#panel .mapwrap:not(.mini)');if(mw){const k=s.seed+'/'+s.row;if(prevTop!=null&&mapScrollKey===k){mw.style.scrollBehavior='auto';mw.scrollTop=prevTop;mw.style.scrollBehavior='';}else{const h=mw.querySelector('.here');if(h)mw.scrollTop=Math.max(0,h.offsetTop-mw.clientHeight+110);mapScrollKey=k;}}
 Scene3D.sync(sceneView());placePlates();if(!playing)toast();
}
function clearSelection(){selected='';skill=-1;target='';pending=null;}
function commit(){save(KEY,s);render();const o=pendingOzan;pendingOzan='';(o?ozan(o):Promise.resolve()).then(()=>setTimeout(storyBeats,450));}
function handle(cmd,id,button){
 switch(cmd){
  case 'begin':begin();return;
  case 'mute':cfg.sound=!cfg.sound;saveCfg();if(!cfg.sound)VOICE.stop();if(cfg.sound){mediaUnlocked=false;mediaSession();SFX.ctx().resume?.();tone('click');}else{silentEl?.pause();mediaUnlocked=false;}render();return;
  case 'fast':fast=cfg.fast=!fast;saveCfg();Scene3D.setSpeed(fast?2.6:1);tone('click');render();return;
  case 'toggle':{
   if(id==='hint'){try{localStorage.removeItem(HINT);}catch{}showHint=true;tone('click');render();return;}
   cfg[id]=!cfg[id];saveCfg();if(id==='voice'&&!cfg.voice)VOICE.stop();
   if(id==='fast'){fast=cfg.fast;Scene3D.setSpeed(fast?2.6:1);}
   if(id==='calm'){Scene3D.setCalm(cfg.calm);document.body.classList.toggle('calm',cfg.calm);}
   if(id==='sound'||id==='music'){SFX.ambient(cfg.sound&&!cfg.music,menu==='title'?3:Math.min(s.step||0,3));}
   tone('click');render();return;
  }
  case 'menu':menu='title';titleView='main';intro=false;tone('click');clearSelection();render();return;
  case 'view':titleView=id;tone('click');render();return;
  case 'continue':menu='game';tone('click');render();SFX.ambient(cfg.sound&&!cfg.music,Math.min(s.step||0,3));return;
  case 'new':
   oldRunNote=false;
   if(hasRun()&&id!=='yes'){titleView='confirm';tone('click');render();return;}
   s=fresh();clearSelection();showHint=false;menu='game';titleView='main';tone('click');SFX.ambient(cfg.sound&&!cfg.music,0);break;
  case 'home':s=fresh();clearSelection();menu='title';titleView='main';intro=false;break;
  case 'pick':s.pick=s.pick.includes(id)?s.pick.filter(x=>x!==id):s.pick.length<4?[...s.pick,id]:s.pick;break;
  case 'recommended':s.pick=[...RECOMMENDED];break;
  case 'start':if(s.screen==='roster'&&s.pick.length===4){s=newRun(s.pick,urlSeed??undefined);urlSeed=null;showHint=!read(HINT);pendingOzan=ozanOpening(boy);delete boy.last;saveBoy();}break;
  case 'reset':s=fresh();clearSelection();showHint=false;break;
  case 'unit':{
   if(s.screen!=='battle')return;
   const a=s.party.find(u=>u.id===selected), t=find(s,id);
   if(skill>=0&&valid(s,a,skill).includes(t)){target=id;pending={a:selected,k:skill,t:id,serial:s.serial};}
   else if(s.party.includes(t)&&t.hp){selected=id;skill=-1;target='';pending=null;}
   else return;
   break;
  }
  case 'skill':skill=Number(id);target='';pending=null;break;
  case 'back':skill=-1;target='';pending=null;break;
  case 'confirm':{
   if(!pending)return;
   if(button)button.disabled=true;
   const p=pending;pending=null;
   perform('act',()=>{const ok=act(s,p.a,p.k,p.t,p.serial);if(ok){s.feedback=s.log.at(-1);clearSelection();}return ok;},p);
   return;
  }
  case 'end':{
   const previous=s.log.at(-1);
   perform('end',()=>{
    if(!endTurn(s,s.serial))return false;
    if(s.step===0){save(HINT,true);showHint=false;}
    clearSelection();
    const recent=s.log.slice(s.log.indexOf(previous)+1);
    s.feedback=recent.findLast(x=>x.type==='combo')||recent.find(x=>x.msg.startsWith('Kalkan ')&&x.type==='shield')||recent.at(-1);
    return true;
   });
   return;
  }
  case 'reward':reward(s,Number(id));break;
  case 'go':{const st=s.step;if(travel(s,Number(id))){mapSel=-1;tone('click');if(s.step>st&&HIKAYE.ozan.act[s.step])pendingOzan=HIKAYE.ozan.act[s.step];}break;}
  case 'msel':mapSel=Number(id);tone('click');render();return;
  case 'replay':{const ids=s.party.map(u=>u.id),sd=s.seed;s=newRun(ids,sd);clearSelection();showHint=false;pendingOzan=ozanOpening(boy);delete boy.last;saveBoy();break;}
  case 'share':shareRun();return;
  case 'ev':{const b=snapshot(),title=eventDef(s.event)?.title,evId=s.event;if(eventPick(s,Number(id))){setTimeout(()=>outcome(b,title),60);if(evId==='chime'&&Number(id)===0&&addPiece(boy,'chime')){saveBoy();setTimeout(pieceBanner,1500);}}break;}
  case 'rest':{const b=snapshot();if(rest(s,id)&&id==='heal')setTimeout(()=>outcome(b,'Dinlendiniz'),60);break;}
  case 'buy':{const b=snapshot();if(buy(s,Number(id)))setTimeout(()=>outcome(b,'Satın alındı'),60);break;}
  case 'leave':leaveShop(s);break;
  default:return;
 }
 commit();
}
document.addEventListener('click',event=>{
 const button=event.target.closest('button[data-do]');
 if(!button||button.disabled||!button.isConnected)return;
 if(locked&&!['fast','mute'].includes(button.dataset.do))return;
 const [cmd,id]=button.dataset.do.split('/');if(['pick','skill','back','reward','go','ev','rest','leave','recommended','start'].includes(cmd))tone('click');handle(cmd,id,button);
});
Scene3D.init($('#stage'),placePlates);Scene3D.setSpeed(fast?2.6:1);Scene3D.setCalm(cfg.calm);document.body.classList.toggle('calm',cfg.calm);
$('#stage').addEventListener('click',event=>{
 if(event.target.closest('button')||locked||playing)return;
 if(s.screen!=='battle')return;
 const key=Scene3D.pick(event.clientX,event.clientY);
 if(!key){const c=Scene3D.pickClue(event.clientX,event.clientY);if(c&&HIKAYE.clues[c]&&!document.querySelector('.say'))say('c:'+c,HIKAYE.clues[c],'İZ');return;}
 const id=key.slice(2),u=find(s,id);
 if(s.screen==='battle'&&u&&u.hp&&(skill<0?s.party.includes(u):valid(s,s.party.find(x=>x.id===selected),skill).includes(u)))handle('unit',id);
});


/* ---------- açılış ve menü ---------- */
const hasRun=()=>!!s&&['battle','reward','map','event','rest','shop'].includes(s.screen);
function runLabel(){
 if(!hasRun())return '';
 const where=nodeTitle()+(s.screen==='battle'?' · Tur '+s.turn:'')+' · sıra '+(s.row+1)+'/'+s.map.length;
 return where+' · '+s.party.map(u=>u.name).join(', ');
}
function renderTitle(){
 document.body.dataset.screen='title';
 $('#top').innerHTML='';$('#panel').innerHTML='';$('#plates').innerHTML='';
 let inner='';
 if(titleView==='main'){
  inner=(oldRunNote?'<p class="ask">Yeni sürümde harita var. Eski sürümdeki yarım sefer taşınamadı; yeni bir seferle başla.</p>':'')+(hasRun()?btn('<b>Devam et</b><small>'+runLabel()+'</small>','continue','class="primary big"'):'')+
   btn('<b>Yeni sefer</b>','new','class="'+(hasRun()?'':'primary ')+'big"')+
   '<div class="row2">'+btn('Ayarlar','view/settings')+btn('Nasıl oynanır','view/help')+'</div>';
 }else if(titleView==='confirm'){
  inner='<p class="ask">Devam eden sefer silinecek.<br><small>'+runLabel()+'</small></p>'+btn('<b>Evet, yeni sefer</b>','new/yes','class="primary big"')+btn('Vazgeç','view/main','class="big"');
 }else if(titleView==='settings'){
  const tg=(k,label,sub)=>btn('<span><b>'+label+'</b><small>'+sub+'</small></span><i class="sw'+(cfg[k]?' on':'')+'"></i>','toggle/'+k,'class="toggle" role="switch" aria-checked="'+!!cfg[k]+'"');
  inner='<h3>Ayarlar</h3>'+tg('sound','Ses','Efektler, çan ve ortam sesi')+tg('music','Müzik','Ney, bağlama ve davullu tema (Ses açıkken)')+tg('voice','Anlatıcı sesi','Ozanın sesi (Ses açıkken)')+tg('fast','Hızlı animasyon','Düşman turu yaklaşık 2,5 kat hızlı, yavaşlama yok')+tg('calm','Hareketi azalt','Kamera salınımı, sarsıntı ve parçacıklar kapalı')+
   btn('<span><b>Hakkında ve lisanslar</b><small>Müzik, kullanılan kütüphaneler, yapay zekâ beyanı</small></span>','view/about','class="toggle"')+btn('<span><b>İpuçlarını yeniden göster</b><small>İlk savaş ipucu tekrar çıkar</small></span>','toggle/hint','class="toggle"')+'<p class="tiny">Görüntü kalitesi: '+['düşük','orta','yüksek'][Scene3D.quality()]+' (otomatik)</p>'+btn('Geri','view/main','class="big"');
 }else if(titleView==='about'){
  inner='<h3>Hakkında</h3><div class="how about"><p><b>Kül Geçidi</b> · Türkçe sıra tabanlı taktik roguelite.</p><p><b>Müzik:</b> Açılış, keşif, savaş, elit ve boss temaları ElevenLabs Eleven Music ile üretilmiştir. Diğer ezgiler oyunun içinde, Hicaz makamında kodla üretilir. Ozanın sesi ElevenLabs metinden konuşmaya (Kaan sesi) ile üretilmiştir.</p><p><b>Yapay zekâ beyanı:</b> Müzikler yapay zekâyla üretildi; oyunun kodu, 3D modelleri ve görselleri yapay zekâ desteğiyle geliştirildi.</p><p><b>Yazı tipleri:</b> Cihazın sistem yazı tipleri kullanılır; oyuna yazı tipi gömülmemiştir.</p><h4>three.js</h4><p>3D görüntü three.js ile çizilir.</p><p class="lic">The MIT License</p><p>Copyright © 2010-2026 three.js authors</p><p>Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:</p><p>The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.</p><p>THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.</p></div>'+btn('Geri','view/settings','class="big"');
 }else if(titleView==='help'){
  inner='<h3>Nasıl oynanır</h3><ol class="how"><li><b>Kadro:</b> dört kahraman seç. Ön saf yakın dövüşe girer, arka saf menzilli ve destekle oynar.</li><li><b>Niyeti oku:</b> düşmanın üstündeki kart hedefi ve hasarı söyler. Kırmızı iz ağır saldırının kime geleceğini gösterir.</li><li><b>Hamle:</b> kahraman → yetenek → hedef → önizlemeyi oku → Onayla. Her kahraman turda bir kez oynar.</li><li><b>Kombolar:</b> Islat → Dondur → Kır ağır saldırıyı keser. İşaret → Lanet anlık tik verir. Yosun Dikişi → Yemin Duvarı kalkanı büyütür.</li><li><b>Sefer:</b> iki savaş, yol ayrımı, Kırık Kule ve Kor Çanı. Her zaferden sonra bir ödül seç.</li></ol>'+btn('Geri','view/main','class="big"');
 }
 if(splash){
  const ic=document.querySelector('link[rel=apple-touch-icon]')?.href||'';
  const sh='<button type="button" class="splash" data-do="begin" aria-label="Başlamak için dokun">'+(ic?'<img src="'+ic+'" alt="">':'')+'<b>Kül Geçidi</b><span>Başlamak için dokun</span></button>';
  if($('#title').dataset.h!==sh){$('#title').innerHTML=sh;$('#title').dataset.h=sh;}
  Scene3D.sync({title:true,region:3,heroes:[],foes:[{id:'bell',row:'f',hp:1,heavy:false}]});return;
 }
 const html=btn(cfg.sound?'🔊':'🔇','mute','class="icon titlemute" aria-label="Sesi '+(cfg.sound?'kapat':'aç')+'"')+'<div class="logo'+(intro?' intro':'')+'"><h1>Kül Geçidi</h1><p>Dört kahraman. Kül ormanının ardında Kor Çanı.</p></div><div class="menu'+(intro?' intro':'')+'">'+inner +'</div><p class="skip'+(intro?'':' gone')+'">Geçmek için dokun</p>';
 if($('#title').dataset.h!==html){$('#title').innerHTML=html;$('#title').dataset.h=html;}
 Scene3D.sync({title:true,region:3,heroes:[],foes:[{id:'bell',row:'f',hp:1,heavy:gongOn}]});
 SFX.ambient(cfg.sound&&!cfg.music,3);
}
setInterval(()=>{
 if(menu!=='title'||splash||document.hidden)return;
 gongOn=true;tone('gong');Scene3D.shakeIt(.12);render();setTimeout(()=>{gongOn=false;if(menu==='title')render();},1900);
},7000);
// Açılış: tek dokunuşla ses açılır, sinema ve müzik birlikte başlar (tarayıcılar dokunuştan önce ses çalmaya izin vermez).
function begin(){
 if(!splash)return;splash=false;intro=true;
 try{if(cfg.sound){mediaSession();const c=SFX.ctx();if(c.state!=='running')c.resume();}}catch{}
 Scene3D.restartTitle();render();setTimeout(()=>VOICE.preload(),4500);
 setTimeout(()=>{if(menu==='title'&&!splash){gongOn=true;tone('gong');Scene3D.shakeIt(.15);render();setTimeout(()=>{gongOn=false;if(menu==='title')render();},1900);}},1300);
 setTimeout(()=>{if(intro){intro=false;if(menu==='title')render();}},3600);
}
$('#stage').addEventListener('pointerdown',()=>{if(menu==='title'&&!splash&&intro){intro=false;render();}},true);
// iOS: ses ancak bir dokunuştan sonra başlayabilir; ilk dokunuşta bağlamı aç ve müziği başlat.
document.addEventListener('pointerdown',()=>{if(!cfg.sound)return;try{const c=SFX.ctx();if(c.state!=='running')c.resume();}catch{}try{musicState();}catch{}},true);
/* ---------- oynatma katmanı: motor anında çözer, sahne sırayla gösterir ---------- */
const EV=[];let REC=false;
{
 const H=hit,He=heal,Co=combo,L=log;
 hit=function(st,u,n,src){const h0=u.hp,s0=u.shield+u.pal;H(st,u,n,src);if(REC)EV.push({k:'hit',id:u.id,src,dmg:h0-u.hp,abs:s0-(u.shield+u.pal),hp:u.hp,shield:u.shield,pal:u.pal});};
 heal=function(u,n){const g=He(u,n);if(REC)EV.push({k:'heal',id:u.id,gain:g,hp:u.hp});return g;};
 combo=function(st,i,msg){Co(st,i,msg);if(REC)EV.push({k:'combo',name:combos[i],msg});};
 log=function(st,msg,type=''){L(st,msg,type);if(REC&&(type==='retarget'||msg.endsWith('Saldırı iptal edildi.')))EV.push({k:'log',msg,type});};
}
const clone=x=>JSON.parse(JSON.stringify(x));
const ukey=id=>(C[id]?'h:':'e:')+id;
const wait=ms=>new Promise(r=>setTimeout(r,ms/(fast?2.6:1)));
const vfind=id=>[...vs.party,...vs.enemies].find(u=>u.id===id);
function floatNum(key,text,cls){
 const p=Scene3D.project(key,'mid');if(!p)return;const el=document.createElement('div');
 el.className='fnum '+cls;el.textContent=text;el.style.left=p.x+'px';el.style.top=p.y+'px';
 $('#fx').append(el);setTimeout(()=>el.remove(),1400);
}
function banner(title,sub='',cls=''){
 const el=$('#banner');el.className='';void el.offsetWidth;
 el.innerHTML='<b>'+title+'</b>'+(sub?'<small>'+sub+'</small>':'');el.className='show '+cls;
 clearTimeout(banner.t);banner.t=setTimeout(()=>el.className='',cls==='combo'?2300:1300);
}
function applyHit(e,quiet){
 const u=vfind(e.id);if(u){u.hp=e.hp;u.shield=e.shield;u.pal=e.pal;}
 const key=ukey(e.id);
 if(e.abs>0){floatNum(key,'⛨ '+e.abs,'abs');Scene3D.shieldFx(key);}
 if(e.dmg>0){floatNum(key,'-'+e.dmg,e.src==='Lanet tiki'||e.src==='Anlık lanet'?'curse':e.src==='Yanık'?'burn':e.src==='Zehir tiki'?'poison':'dmg');Scene3D.burst(key,e.src==='Lanet tiki'?'#d07aff':e.src==='Zehir tiki'?'#9adf5a':'#ffb070',e.dmg>12?22:14);}
 else if(!e.abs)floatNum(key,'0','abs');
 if(!quiet)Scene3D.play(key,'hit',null);
 Scene3D.shakeIt(Math.min(.45,.06+e.dmg*.018));tone('hit');
}
async function playAct(p,ev,before){
 const a=s.party.find(u=>u.id===p.a),b=ability(a,p.k),aKey='h:'+p.a,tKey=ukey(p.t);
 const kind=b.reach==='melee'?'melee':b.reach==='range'?'cast':'support';
 tone(kind==='melee'?'swing':kind==='cast'?'cast':'');
 const anim=Scene3D.play(aKey,kind,tKey);
 await anim.impact;
 if(kind==='cast')await Scene3D.projectile(aKey,tKey,C[p.a][4],.36);
 const comboEv=ev.find(x=>x.k==='combo');
 if(comboEv)Scene3D.focus(tKey,1.1);
 for(const e of ev){
  if(e.k==='hit')applyHit(e,false);
  if(e.k==='heal'){const u=vfind(e.id);if(u)u.hp=e.hp;if(e.gain)floatNum(ukey(e.id),'+'+e.gain,'heal');Scene3D.leaves(ukey(e.id));tone('heal');}
 }
 // durum ve kalkan değişimlerinin görsel dili
 const t0=[...before.party,...before.enemies].find(u=>u.id===p.t),t1=find(s,p.t);
 if(t0&&t1){
  if(t1.shield+t1.pal>t0.shield+t0.pal){Scene3D.shieldFx(tKey,b.kind==='shield'?'#ffd47a':b.kind==='bark'?'#9fe07a':'#8edcff');floatNum(tKey,'⛨ '+(t1.shield+t1.pal),'abs');tone('shield');}
  const st={poison:'#9adf5a',wet:'#6ab8ff',frozen:'#c8f4ff',chill:'#8fd0e0',mark:'#ff8a6a',trap:'#b4cc78',curse:'#d07aff',hot:'#9fe07a',totem:'#71d6bc'};
  for(const k in st)if(t1.st[k]&&!t0.st[k]){Scene3D.burst(tKey,st[k],18,.8);floatNum(tKey,statusNames[k],'st');}
  if(b.kind==='hot')Scene3D.leaves(tKey);
 }
 if(comboEv){banner(comboEv.name,comboEv.msg,'combo');tone('combo');if(comboEv.name==='Buz Kırığı')setTimeout(()=>tone('cancel'),250);}
 vs=clone(s);vs.screen='battle';render();
 await anim.done;
 if(comboEv)await wait(500);
}
async function playEnemy(ev){
 banner('Düşman sırası','','enemy');await wait(650);
 for(let i=0;i<ev.length;i++){
  const e=ev[i];
  if(e.k==='hit'&&(e.src==='Lanet tiki'||e.src==='Yanık'||e.src==='Zehir tiki')){
   const grp=[e];while(ev[i+1]?.k==='hit'&&ev[i+1].src===e.src)grp.push(ev[++i]);
   grp.forEach(x=>applyHit(x,false));render();await wait(650);continue;
  }
  if(e.k==='hit'){
   const foe=vs.enemies.find(f=>f.name===e.src);
   if(foe){
    const fKey='e:'+foe.id,hKey=ukey(e.id),big=foe.intent?.big;
    if(big){Scene3D.focus(hKey,.9);floatNum(fKey,'⚠ AĞIR','warn');}
    const anim=Scene3D.play(fKey,foe.row==='f'?'melee':'cast',hKey);
    await anim.impact;
    if(foe.row==='b')await Scene3D.projectile(fKey,hKey,FOES[foe.id][6],.34);
    applyHit(e,false);if(big){Scene3D.shakeIt(.5);tone('heavy');if(navigator.vibrate)try{navigator.vibrate(60);}catch{}}
    render();await anim.done;await wait(180);continue;
   }
   applyHit(e,false);render();await wait(400);continue;
  }
  if(e.k==='log'){
   if(e.type==='retarget'){banner('Yeni hedef',e.msg,'note');await wait(700);}
   else{const name=e.msg.split(' · ')[0],foe=vs.enemies.find(f=>f.name===name);if(foe){floatNum('e:'+foe.id,'İPTAL','cancel');tone('cancel');Scene3D.play('e:'+foe.id,'hit',null);}await wait(600);}
   continue;
  }
  if(e.k==='heal'){
   const grp=[e];while(ev[i+1]?.k==='heal'||ev[i+1]?.k==='combo')grp.push(ev[++i]);
   for(const x of grp){
    if(x.k==='heal'){const u=vfind(x.id);if(u)u.hp=x.hp;floatNum(ukey(x.id),'+'+x.gain,'heal');Scene3D.leaves(ukey(x.id));}
    else{banner(x.name,x.msg,'combo');tone('combo');}
   }
   tone('heal');render();await wait(900);continue;
  }
 }
}
async function celebrate(){
 if(s.screen==='reward'||s.screen==='win'){
  banner('Zafer',s.screen==='win'?'Kor Çanı sustu':'Savaş kazanıldı','win');
  alive(s.party).forEach((u,i)=>setTimeout(()=>Scene3D.play('h:'+u.id,'cheer',null),i*120));
  tone('win');await wait(1500);
 }else if(s.screen==='loss'){banner('Yenilgi','Kül geçidi kapandı','loss');tone('loss');await wait(1400);}
}
async function perform(kind,fn,meta){
 const before=clone(s);EV.length=0;REC=true;let ok=false;
 try{ok=fn();}finally{REC=false;}
 if(!ok){render();return;}
 save(KEY,s);const ev=[...EV];
 $('#toast').className='';vs=before;vs.screen='battle';playing=true;locked=true;document.body.classList.add('playing');render();
 try{
  if(kind==='act')await playAct(meta,ev,before);
  else await playEnemy(ev);
  vs=clone(s);vs.screen='battle';render();
  await fallLines(before);
  await celebrate();
  if(s.screen==='loss'){const t=ozanLoss(boy,s.step);saveBoy();await ozan(t);}
  if(s.screen==='reward'&&node(s).name==='Kırık Kule'&&addPiece(boy,'tower')){saveBoy();await pieceBanner();}
  if(s.screen==='win'){if(addPiece(boy,'bell')){saveBoy();await pieceBanner();}await finale();}
 }catch(err){console.error(err);}
 vs=null;playing=false;locked=false;document.body.classList.remove('playing');
 if(s.screen==='battle'){
  if(kind==='end')banner('Tur '+s.turn,'Senin turun','turn');
  const next=s.party.find(u=>u.hp&&!u.acted);selected=next?next.id:'';
 }
 render();setTimeout(storyBeats,300);
}
render();

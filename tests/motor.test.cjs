'use strict';
// Kül Geçidi · tekrarlanabilir testler. Çalıştırma: npm test (veya node tests/motor.test.cjs)
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const script=id=>html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)</script>'))[1];
const rules=script('rules'), ui=script('ui');
const BODY=String.raw`
const perform=(s,a,k,t)=>assert.equal(act(s,a,k,t,s.serial),true);
const step=s=>assert.equal(endTurn(s,s.serial),true);
const clone=s=>JSON.parse(JSON.stringify(s));
const rec=()=>newRun(RECOMMENDED);
const w=s=>find(s,'Warrior'), stone=s=>find(s,'stone');
const cases=[];
let s=rec();
assert.equal(w(s).row,'f');
assert.deepEqual(stone(s).intent,{target:'Warrior',damage:14,big:true,cancel:false});
perform(s,'Shaman',0,'stone');
assert(stone(s).st.wet);
perform(s,'Mage',0,'stone');
assert(stone(s).st.frozen&&!stone(s).st.wet);
const unbroken=clone(s);
step(unbroken);
assert.equal(w(unbroken).hp,32);
assert.equal(stone(unbroken).st.frozen,undefined);
const serial=s.serial;
perform(s,'Warrior',1,'stone');
assert.equal(stone(s).st.frozen,undefined);
assert.equal(stone(s).hp,20);
assert(stone(s).intent.cancel);
assert.equal(act(s,'Warrior',1,'stone',serial),false);
step(s);assert.equal(w(s).hp,46);
cases.push('Buz zinciri 22 hasar; ağır saldırı 0. Yalnız Donmuş: 14 hasar. İkinci onay reddedildi.');
s=rec();perform(s,'Paladin',0,'Warrior');assert.equal(w(s).pal,14);step(s);
assert.equal(w(s).pal,0);assert.equal(w(s).hp,46);assert(s.log.some(x=>x.msg.includes('Kalkan 14 hasar emdi')));
cases.push('Paladin 14 kalkan → 14 emildi, can 46/46.');
s=rec();assert.deepEqual(valid(s,w(s),1).map(x=>x.id),['stone']);
assert.deepEqual(valid(s,find(s,'Mage'),0).map(x=>x.id),['stone','moth']);
stone(s).hp=0;assert.deepEqual(valid(s,w(s),1).map(x=>x.id),['moth']);
w(s).hp=0;assert.equal(valid(s,w(s),1).length,0);
cases.push('Yakın/menzilli saf kuralları ve ölü birim kilidi geçti.');
s=newRun(['Hunter','Warlock','Mage','Shaman']);
perform(s,'Warlock',1,'stone');assert.equal(stone(s).hp,42);
perform(s,'Hunter',0,'stone');assert.equal(stone(s).hp,34);
step(s);step(s);perform(s,'Hunter',0,'stone');perform(s,'Warlock',1,'stone');
assert.equal(stone(s).hp,11);assert.equal(stone(s).st.curse.left,2);
s=clone(s);step(s);assert.equal(stone(s).hp,6);
s=clone(s);step(s);assert.equal(stone(s).hp,1);assert(!stone(s).st.curse);
cases.push('Sonradan İşaret anlık hasar vermedi. Yeni Lanet 5 + 5 + 5. JSON geri yükleme tikleri korudu.');
s=newRun(['Hunter','Warlock','Mage','Shaman']);
perform(s,'Hunter',0,'stone');perform(s,'Warlock',1,'stone');step(s);
assert.equal(stone(s).st.curse.left,1);
perform(s,'Warlock',1,'stone');
assert.deepEqual(stone(s).st.curse,{left:2,power:5});
cases.push('Lanet yenileme kalan bir tiki iki tikle değiştirdi.');
for(const [missing,shield,expected] of [[10,14,17],[10,17,18],[10,18,18],[0,17,17],[10,0,0]]){
 s=newRun(['Druid','Paladin','Warrior','Hunter']);
 const a=find(s,'Paladin');a.hp-=missing;a.pal=shield;
 perform(s,'Druid',0,'Paladin');s=clone(s);step(s);
 assert.equal(find(s,'Paladin').pal,expected);
 assert.equal(find(s,'Paladin').hp,a.max-Math.max(0,missing-7));
 assert.equal(find(s,'Paladin').st.hot.left,1);
}
cases.push('Druid tiki +3, +1, tavanda 0, tam canda 0, tükenmiş kalkanda 0.');
assert(tip(RECOMMENDED).includes('veya'));
assert(tip(['Warrior','Shaman','Mage','Hunter']).includes('Kır'));
assert(tip(['Warrior','Druid','Paladin','Hunter']).includes('Yemin'));
assert(tip(['Hunter','Warlock','Mage','Shaman']).includes('tahmini hasarı'));
s=rec();while(s.screen==='battle')step(s);assert.equal(s.screen,'loss');
assert.equal(act(s,'Mage',1,'stone',s.serial),false);
cases.push('Pas geçme ile yenilgi ve sonuçta savaş girdisi kilidi.');
// Haritalı sefer botu: aynı seed aynı sonucu verir.
function fightTurn(s){
 for(const a of [...alive(s.party)].sort((a,b)=>['Hunter','Paladin','Druid','Warrior'].indexOf(b.id)-['Hunter','Paladin','Druid','Warrior'].indexOf(a.id))){
  if(s.screen!=='battle')break;
  const e=alive(s.enemies);
  const threat=e.find(x=>x.intent.big&&!x.intent.cancel);
  const guardTarget=threat&&find(s,threat.intent.target);
  const weak=alive(s.party).sort((l,r)=>l.hp/l.max-r.hp/r.max)[0];
  let moves=a.id==='Warrior'?[1,2]:a.id==='Paladin'?[2]:a.id==='Druid'?[2]:a.id==='Hunter'?[1,0,2]:a.id==='Warlock'?[0,1,2]:a.id==='Mage'?[1,2]:a.id==='Rogue'?[1,0,2]:[0,2];
  if(a.id==='Hunter'&&(find(s,'Warlock')||find(s,'Rogue'))&&a.cd[0]===0)moves=[0,1,2];
  if(a.id==='Paladin'){if(guardTarget&&guardTarget.hp<40)moves=[0,1,2];else if(weak.max-weak.hp>=10)moves=[1,2];}
  if(a.id==='Druid'&&weak.hp<weak.max-8&&!weak.st.hot)moves=[0,2];
  if(a.id==='Druid'&&a.hp<a.max*.5)moves=[1,0,2];
  if(a.id==='Warrior'&&guardTarget&&guardTarget.hp<30&&guardTarget!==a)moves=[0,1,2];
  if(a.id==='Shaman'&&find(s,'Mage')&&find(s,'Warrior'))moves=[0,2];
  for(const k of moves){
   const eligible=valid(s,a,k);
   const b=ability(a,k);
   const target=(b.kind==='guard'||b.kind==='shield'?eligible.find(x=>x===guardTarget):b.kind==='clean'||b.kind==='hot'?eligible.find(x=>x===weak):null)||eligible.sort((l,r)=>l.hp-r.hp)[0];
   if(target){act(s,a.id,k,target.id,s.serial);break;}
  }
 }
 if(s.screen==='battle')endTurn(s,s.serial);
}
function avgHp(s){const l=alive(s.party);return l.reduce((x,u)=>x+u.hp/u.max,0)/Math.max(1,s.party.length);}
function play(ids,seed){
 let s=newRun(ids,seed);
 for(let i=0;i<600&&s.screen!=='win'&&s.screen!=='loss';i++){
  s=clone(s);
  if(s.screen==='battle'){fightTurn(s);continue;}
  if(s.screen==='reward'){const o=s.offer;const lo=avgHp(s)<.55;let k=o.findIndex(x=>x.kind===(lo?'heal':'relic'));if(k<0)k=o.findIndex(x=>x.kind==='up');if(k<0)k=0;assert(reward(s,k));continue;}
  if(s.screen==='map'){
   const opts=choices(s),hp=avgHp(s),dead=s.party.some(u=>!u.hp);
   const score=c=>{const t=s.map[s.row+1][c].type;return t==='rest'?(hp<.7||dead?5:1):t==='shop'?(s.kor>=30?3:0):t==='event'?2:t==='elite'?(hp>.75?2.5:-1):t==='route'?(s.map[s.row+1][c].route==='safe'?(hp<.8?2:1):(hp<.8?1:2)):1.5;};
   assert(travel(s,opts.slice().sort((x,y)=>score(y)-score(x))[0]));continue;
  }
  if(s.screen==='event'){const hp=avgHp(s);const k=hp<.6&&canChoose(s,1)?1:canChoose(s,0)?0:1;assert(eventPick(s,k));continue;}
  if(s.screen==='rest'){if(!rest(s,avgHp(s)<.8||s.party.some(u=>!u.hp)?'heal':'up'))rest(s,'heal');continue;}
  if(s.screen==='shop'){const i=s.stock.findIndex(o=>!o.sold&&s.kor>=o.price&&(o.kind!=='heal'||avgHp(s)<.6));if(i>=0)buy(s,i);else leaveShop(s);continue;}
 }
 return s;
}
function survey(ids,seeds){
 let wins=0;const rows=[];
 for(const sd of seeds){const s=play(ids,sd);if(s.screen==='win')wins++;rows.push([sd,s.screen,s.fights.length,s.row,s.party.map(u=>u.hp).join('/'),s.kor,s.rewards.length,JSON.stringify(s.combos)]);RESULTS.push(JSON.stringify(rows.at(-1)));}
 return {wins,rows};
}
const SEEDS=Array.from({length:20},(_,i)=>1000+i*7919);
const TEAMS=[['Warrior','Paladin','Druid','Hunter'],['Hunter','Warlock','Mage','Shaman'],RECOMMENDED,['Rogue','Hunter','Warrior','Paladin']];
globalThis.SURVEY=TEAMS.map(ids=>({ids,...survey(ids,SEEDS)}));
if(!QUIET)for(const r of SURVEY)console.log(r.ids.join('/')+': '+r.wins+'/'+SEEDS.length+' zafer');
// Haritanın yapısal doğruluğu
{const s=newRun(RECOMMENDED,42),t=newRun(RECOMMENDED,42);assert.deepEqual(s.map,t.map);assert.equal(s.map.length,11);
 for(let r=0;r+1<s.map.length;r++){s.map[r].forEach(n=>assert(n.links.length>0));s.map[r+1].forEach((n,b)=>assert(s.map[r].some(p=>p.links.includes(b))));}
 assert.equal(s.map[0][0].name,'Taş Eşik');assert.deepEqual(s.map[0][0].foes,['stone','moth']);assert.equal(s.map[10][0].type,'boss');
 for(let sd=1;sd<=300;sd++){const m=newRun(RECOMMENDED,sd).map;for(const row of m){const f=row.filter(n=>n.foes&&!n.name).map(n=>n.type+':'+n.foes.join('+')),e=row.filter(n=>n.event).map(n=>n.event);assert.equal(new Set(f).size,f.length,'aynı sırada aynı düşman grubu, seed '+sd);assert.equal(new Set(e).size,e.length,'aynı sırada aynı olay, seed '+sd);}}
 cases.push('Harita: 11 sıra, aynı seed aynı harita, her düğüme yol var, ilk savaş Taş Eşik, son Kor Çanı; aynı sırada düşman grubu ve olay tekrarlanmaz.');}
// Rogue: zehir ve Gölge Avı
{let s=newRun(['Rogue','Hunter','Warrior','Paladin'],5);
 perform(s,'Rogue',0,'stone');assert.equal(find(s,'stone').hp,36);assert.deepEqual(find(s,'stone').st.poison,{left:3,power:3});
 step(s);assert.equal(find(s,'stone').hp,33);
 perform(s,'Hunter',0,'stone');perform(s,'Rogue',1,'stone');assert.equal(find(s,'stone').hp,33-8-18);assert.equal(s.combos['Gölge Avı'],1);
 cases.push('Rogue: Zehir 3 tur × 3, İşaretli hedefe Gölgeden Vuruş 18 ve Gölge Avı.');}
// Yeni düşmanlar
{let s=newRun(RECOMMENDED,1);s.enemies=['beetle','envoy'].map(id=>({id,name:FOES[id][0],row:FOES[id][1],max:FOES[id][2],hp:FOES[id][2],st:{},shield:FOES[id][8]?.armor||0,pal:0}));intent(s);
 assert.equal(find(s,'beetle').shield,8);perform(s,'Mage',1,'beetle');assert.equal(find(s,'beetle').hp,30-9);
 step(s);assert.equal(find(s,'beetle').hp,27);
 cases.push('Taş Böceği 8 kalkanla başlar; Kor Elçisi en yaralı müttefiki 6 iyileştirir.');}
// Yükseltme ve kalıntı
{let s=newRun(RECOMMENDED,3);find(s,'Warrior').up.push('w1');assert.equal(ability(find(s,'Warrior'),1).power,16);
 applyOffer(s,{kind:'relic',id:'bell'});assert.equal(intentDamage(s,find(s,'stone')),11);
 cases.push('Yükseltme gücü değiştirir; Çan Parçası ağır saldırıyı 14 → 11 yapar.');}
if(!QUIET)for(const line of cases)console.log(line);
`;
function suite(withPlayback){
 const ctx=vm.createContext({assert,console,JSON,Date,RESULTS:[],QUIET:withPlayback});
 vm.runInContext(rules,ctx);
 if(withPlayback){
  // Arayüzün oynatma katmanı motor fonksiyonlarını sarar; sonuçların değişmediğini kanıtlar.
  const wrap=ui.slice(ui.indexOf('const EV=[];let REC=false;'),ui.indexOf('const clone=x=>'));
  vm.runInContext(wrap+';REC=true;globalThis.__EV=EV;',ctx);
 }
 vm.runInContext(BODY,ctx);
 return ctx;
}
const plain=suite(false);
const played=suite(true);
assert.deepEqual(played.RESULTS,plain.RESULTS);
for(const r of plain.SURVEY.slice(0,2))assert(r.wins>=10,'Şartname kadrosu '+r.ids.join('/')+' 20 seed içinde en az 10 zafer almalı (bot): '+r.wins);
const ev=played.__EV;
assert(ev.some(e=>e.k==='combo'&&e.name==='Buz Kırığı'));
assert(ev.some(e=>e.k==='combo'&&e.name==='İs Yankısı'));
assert(ev.some(e=>e.k==='combo'&&e.name==='Yosunlu Yemin'));
assert(ev.some(e=>e.k==='combo'&&e.name==='Gölge Avı'));
assert(ev.some(e=>e.k==='hit'&&e.abs===14&&e.dmg===0));
assert(ev.filter(e=>e.k==='hit').every(e=>e.dmg>=0&&e.abs>=0&&e.hp>=0));
console.log('Oynatma katmanı: motor sonuçları birebir aynı, '+ev.length+' olay kaydedildi, üç kombo ve 14 kalkan emilimi olay olarak görüldü.');
// Teslim dosyası yapısı
for(const id of ['rules','hikaye','three','scene','ui'])assert(html.includes('<script id="'+id+'">'),id);
assert(html.includes('rel="apple-touch-icon"')&&html.includes('rel="icon"'));
assert(!/<script[^>]+src=|<link[^>]+stylesheet|https?:\/\/(?!github\.com\/mrdoob)[^"' ]+\.(js|css|png|woff)/.test(html),'dış bağımlılık yok');
assert(html.length<5*1024*1024,'tek dosya 5 MB altında');
for(const t of ['Devam et','Yeni sefer','Ayarlar','Nasıl oynanır','Hareketi azalt','Hızlı animasyon','ÖLÜMCÜL'])assert(ui.includes(t),t);
assert(ui.includes('Permission is hereby granted')&&ui.includes('three.js authors'),'three.js MIT lisans metni oyunda olmalı');
{const c2=vm.createContext({});vm.runInContext(rules+';globalThis.R=roster(Object.keys(C));',c2);for(const u of c2.R)assert(!/^(Warrior|Paladin|Druid|Hunter|Warlock|Mage|Shaman|Rogue)$/.test(u.name),'görünen ad Türkçe olmalı: '+u.name);}
// Hikâye: metinler kısa, ozan her izi bir kez açar, kahraman parçaları bir kez gelir, motora dokunmaz.
{
 const c3=vm.createContext({});vm.runInContext(rules+';'+script('hikaye')+';globalThis.H=HIKAYE;globalThis.VG=VOICE_GROUPS;globalThis.VK=voiceKey;globalThis.F={boyNew,boyWin,ozanLoss,ozanOpening,heroBeats,heroLore,eventText,addPiece,pieceCount,finishBoy,finalVoices};globalThis.CC=C;globalThis.EVS=EVENTS;',c3);
 const H=c3.H,F=c3.F,lines=[];
 const walk=x=>typeof x==='string'?lines.push(x):x&&Object.values(x).forEach(walk);walk(H);
 for(const l of lines){const n=(l.match(/[.!?](?=\s|”|$)/g)||[]).length;assert(n<=2,'en fazla iki cümle: '+l);}
 assert.deepEqual(Object.keys(H.heroes).sort(),Object.keys(c3.CC).sort(),'her sınıfın borcu olmalı');
 for(const e of c3.EVS)assert(H.events[e.id],'olayın hikâye metni: '+e.id);
 const b=F.boyNew();assert.equal(F.ozanOpening(b),H.ozan.open.none);
 assert.equal(F.ozanLoss(b,1),H.ozan.fix.forest);assert.equal(F.ozanLoss(b,0),H.ozan.fix.tower,'açık yerde düşünce sıradaki iz');
 assert.equal(F.ozanOpening(b),H.ozan.open.tower);
 {const w=F.boyNew();assert.equal(F.boyWin(w),'forest');assert.equal(F.boyWin(w),'tower');assert.equal(F.ozanLoss(w,2),H.ozan.fix.bell);assert.equal(F.ozanLoss(w,3),H.ozan.again);assert.equal(F.boyWin(w),null);}
 assert.equal(F.eventText(b,'hunter',''),H.events.hunterClue);
 const team=['Warlock','Rogue','Warrior','Paladin'];
 assert.equal(F.heroBeats(b,team,0).length,2);assert.equal(F.heroBeats(b,team,0).length,0,'parça bir kez gelir');
 assert.equal(F.heroBeats(b,team,1).length,6,'Kule: dört parça ve Gölge-Dokuyan çifti');
 assert.equal(F.heroLore(b,'Warlock').parts.length,2);
 // Final: kırmak epilog açmaz; üç parçayla sesleri bırakmak açar ve ozanın açılışını değiştirir.
 assert.equal(F.addPiece(b,'chime'),true);assert.equal(F.addPiece(b,'chime'),false);assert.equal(F.pieceCount(b),1);
 assert.equal(JSON.stringify(F.finishBoy(b,'break')),JSON.stringify([H.final.endBreak]));
 F.addPiece(b,'tower');F.addPiece(b,'bell');assert.equal(F.finishBoy(b,'break').length,1,'kırmak epilog açmaz');
 const ends=F.finishBoy(b,'free','Mage','Kırağı Yazarı');assert.equal(ends.length,3);assert(ends[0].startsWith('Kırağı Yazarı '));
 assert.equal(F.ozanOpening(b),H.openDone);assert.equal(F.heroLore(b,'Mage').debt,H.final.given);
 assert.equal(F.finishBoy(b,'free','Mage','x').length,1,'epilog bir kez');
 assert.equal(F.finalVoices(['Druid','Mage'])[0][0],null);assert.equal(F.finalVoices(['Warlock','Hunter','Mage']).length,2);
 for(const id of Object.keys(c3.CC))assert(H.final.last[id],'son replik: '+id);
 // Ozanın her sözünün bir ses anahtarı var ve anahtarlar ses gruplarında.
 {const keys=[].concat(...Object.values(c3.VG));const oz=[...Object.values(H.ozan.open),H.openDone,...Object.values(H.ozan.act),...Object.values(H.ozan.fix),H.ozan.again,H.final.silence,H.final.endBreak,...H.final.epilog,...Object.keys(c3.CC).map(id=>H.final.endFree.replace('{ad}',c3.CC[id][0]))];
  for(const x of oz){const k=c3.VK(x);assert(k&&keys.includes(k),'ses anahtarı: '+x);}assert.equal(new Set(keys).size,oz.length);}
}
console.log('Lisans metni mevcut; kahramanların görünen adları Türkçe unvanlar.');
console.log('Tek dosya: '+(html.length/1024).toFixed(0)+' KB, dış bağlantı yok, menü ve ayar metinleri mevcut.');

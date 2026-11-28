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
function complete(ids,path,rewards){
 const begin=Date.now();let s=newRun(ids);
 const hp=[];
 for(let i=0;i<100&&s.screen!=='win'&&s.screen!=='loss';i++){
  if(s.screen==='reward'){
   hp.push(s.party.map(x=>x.hp));
   s=clone(s);assert(reward(s,rewards[s.step]));continue;
  }
  if(s.screen==='path'){assert(choosePath(s,path));continue;}
  for(const a of [...alive(s.party)].sort((a,b)=>['Hunter','Paladin','Druid','Warrior'].indexOf(b.id)-['Hunter','Paladin','Druid','Warrior'].indexOf(a.id))){
   if(s.screen!=='battle')break;
   const e=alive(s.enemies);
   const threat=e.find(x=>x.intent.big);
   const guardTarget=threat&&find(s,threat.intent.target);
   const weak=alive(s.party).sort((l,r)=>l.hp-r.hp)[0];
   let moves=a.id==='Warrior'?[1,2]:a.id==='Paladin'?[2]:a.id==='Druid'?[2]:a.id==='Hunter'?[1,0,2]:a.id==='Warlock'?[0,1,2]:a.id==='Mage'?[1,2]:[0,2];
   if(a.id==='Hunter'&&find(s,'Warlock')&&valid(s,find(s,'Warlock'),1).length&&a.cd[0]===0)moves=[0,1,2];
   if(a.id==='Paladin'&&s.step>0){if(guardTarget&&guardTarget.hp<35)moves=[0,1,2];else if(weak.max-weak.hp>=10)moves=[1,2];}
   if(a.id==='Druid'&&s.step>0&&weak.hp<weak.max-8&&!weak.st.hot)moves=[0,2];
   if(a.id==='Warrior'&&s.step===3&&guardTarget&&guardTarget.hp<28)moves=[0,1,2];
   for(const k of moves){
    const eligible=valid(s,a,k);
    const b=ability(a,k);
    const target=(b.kind==='guard'||b.kind==='shield'?eligible.find(x=>x===guardTarget):b.kind==='clean'||b.kind==='hot'?eligible.find(x=>x===weak):null)||eligible.sort((l,r)=>l.hp-r.hp)[0];
    if(target){perform(s,a.id,k,target.id);break;}
   }
  }
  if(s.screen==='battle')step(s);
 }
 if(!QUIET)console.log(ids.join('/')+' '+path+' '+s.screen, s.fights,s.rewards,hp,s.party.map(x=>x.hp),s.combos,'ms',Date.now()-begin);
 RESULTS.push(JSON.stringify([ids,path,s.screen,s.fights,s.rewards,hp,s.party.map(x=>x.hp),s.combos]));
 assert.equal(s.screen,'win');
 assert.equal(s.rewards.length,3);
}
complete(['Warrior','Paladin','Druid','Hunter'],'safe',['salve','ward','salve']);
complete(['Hunter','Warlock','Mage','Shaman'],'risk',['edge','salve','hex']);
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
const ev=played.__EV;
assert(ev.some(e=>e.k==='combo'&&e.name==='Buz Kırığı'));
assert(ev.some(e=>e.k==='combo'&&e.name==='İs Yankısı'));
assert(ev.some(e=>e.k==='combo'&&e.name==='Yosunlu Yemin'));
assert(ev.some(e=>e.k==='hit'&&e.abs===14&&e.dmg===0));
assert(ev.filter(e=>e.k==='hit').every(e=>e.dmg>=0&&e.abs>=0&&e.hp>=0));
console.log('Oynatma katmanı: motor sonuçları birebir aynı, '+ev.length+' olay kaydedildi, üç kombo ve 14 kalkan emilimi olay olarak görüldü.');
// Teslim dosyası yapısı
for(const id of ['rules','three','scene','ui'])assert(html.includes('<script id="'+id+'">'),id);
assert(html.includes('rel="apple-touch-icon"')&&html.includes('rel="icon"'));
assert(!/<script[^>]+src=|<link[^>]+stylesheet|https?:\/\/(?!github\.com\/mrdoob)[^"' ]+\.(js|css|png|woff)/.test(html),'dış bağımlılık yok');
assert(html.length<1024*1024,'tek dosya 1 MB altında');
for(const t of ['Devam et','Yeni sefer','Ayarlar','Nasıl oynanır','Hareketi azalt','Hızlı animasyon','ÖLÜMCÜL'])assert(ui.includes(t),t);
console.log('Tek dosya: '+(html.length/1024).toFixed(0)+' KB, dış bağlantı yok, menü ve ayar metinleri mevcut.');


'use strict';
const A=(name,kind,reach,power,cd,desc)=>({name,kind,reach,power,cd,desc});
const C={
 Warrior:['Kara Kalkan','Ön saf / koruma ve kırma','f',46,'#d88965','⚒',A('Siper Yemini','guard','ally',16,2,'16 kalkan verir.'),A('Kırma Hamlesi','break','melee',13,1,'13 hasar. Donmuş’u tüketir ve ağır saldırıyı keser.')],
 Hunter:['Diken İzci','Arka saf / işaret ve tuzak','b',37,'#b4cc78','➶',A('Karga İzi','mark','range',8,1,'8 hasar ve 2 düşman aşaması İşaret. Yeni Lanet ile birleşir.'),A('Kök Kapanı','trap','range',9,2,'9 hasar. Sonraki normal saldırıyı durdurur. Ağır vuruşu durdurmaz.')],
 Warlock:['Kül Dokuyan','Arka saf / bedel ve lanet','b',38,'#d399dc','◈',A('Damar Koru','blood','range',20,1,'20 hasar vermek için 4 can harcar. En az 5 can gerekir.'),A('İs Mührü','curse','range',5,0,'Düşman aşaması başında 2 × 5 hasar. İşaretliyse hemen +5.')],
 Mage:['Kırağı Yazarı','Arka saf / kontrol ve hasar','b',36,'#9dd9ee','✦',A('Dondur','freeze','range',5,1,'5 hasar. Islak tüketilir ve Donmuş olur. Diğer hedefler Soğur ve normal vuruşları 3 azalır.'),A('Cam Yağmuru','damage','range',17,1,'17 menzilli hasar.')],
 Shaman:['Yağmur Çağıran','Arka saf / Islak ve totem','b',39,'#71d6bc','ϟ',A('Çiy Çağrısı','wet','range',4,1,'4 hasar ve Islak. Dondur ile birleşir.'),A('Yankı Kazığı','totem','ally',6,1,'Bir müttefikin bu turdaki ilk doğrudan vuruşuna +6 hasar.')],
 Paladin:['Şafak Muhafızı','Ön saf / kalkan ve arındırma','f',44,'#ffcc75','◆',A('Yemin Duvarı','shield','ally',14,1,'14 Paladin kalkanı. Druid ile tavan 18.'),A('Gün Işığı','clean','ally',10,1,'10 can iyileştirir ve Yanık etkisini temizler.')],
 Druid:['Kök Bekçisi','Ön saf / bakım ve dayanıklılık','f',43,'#a5ce83','❧',A('Yosun Dikişi','hot','ally',7,1,'Sonraki iki oyuncu turu başında 7 can. Aktif Paladin kalkanı en fazla +3, tavan 18.'),A('Kabuk Postu','bark','self',12,1,'Kendisine 12 kalkan ve 5 can verir.')]
};
const RECOMMENDED=['Shaman','Mage','Warrior','Paladin'];
const RULE={shieldCap:18,shieldBoost:3,curseTicks:2,healTicks:2,bloodCost:4,barkHeal:5,chill:3,burn:3};
const BASIC={f:A('Temel saldırı','damage','melee',10,0,'10 yakın dövüş hasarı.'),b:A('Temel saldırı','damage','range',9,0,'9 menzilli hasar.')};
const FOES={
 stone:['Taş Nöbetçi','f',42,8,14,3,'#d7997e'],moth:['İs Güvesi','b',22,5,0,0,'#cfa3a5'],
 wolf:['Köz Tazısı','f',46,9,0,0,'#d49d68'],mire:['Bataklık Feneri','b',29,7,0,0,'#a8bd7f','burn'],
 root:['Taş Kök','f',60,10,21,2,'#c6a079'],widow:['Kor Dokumacı','b',39,8,0,0,'#d99177','burn'],
 bell:['Kor Çanı','f',112,13,28,2,'#ffae76'],ash:['Kül Yankısı','b',31,7,0,0,'#bda6c1']
};
const MAP=['Taş Eşik','Kül Ormanı','Kırık Kule','Kor Çanı'];
const MAP_FOES=[['stone','moth'],['wolf','mire'],['root'],['bell','ash']];
const REWARDS=[
 [['salve','Kül Merhemi','Yaşayan kahramanlara +15 can.'],['edge','Kor Bileği','Sefer sonuna dek doğrudan saldırılara +2 hasar.']],
 [['salve','Yağmur Sarnıcı','Yaşayan kahramanlara +15 can.'],['ward','Geçit Muskası','Sonraki savaşlara her kahraman 6 kalkanla başlar.']],
 [['salve','Kule Ocağı','Yaşayan kahramanlara +15 can.'],['hex','Kızıl Kehribar','Lanetin her tikine +2 hasar. Ayrıca İşaretli hedeflere +2 doğrudan hasar.']]
];
const ROUTES={safe:['Sisli Patika','Zayıf Taş Kök ve yaşayan ekibe +8 can.'],risk:['Kor Köprüsü','Taş Kök ve Kor Dokumacı. Sefer boyunca doğrudan saldırılara +3 hasar.']};
const combos=['Buz Kırığı','İs Yankısı','Yosunlu Yemin'];
const alive=list=>list.filter(u=>u.hp>0);
const find=(s,id)=>[...s.party,...s.enemies].find(u=>u.id===id);
const fresh=()=>({screen:'roster',pick:[]});
function roster(ids){
 return ids.map(id=>({id,name:id,row:C[id][2],hp:C[id][3],max:C[id][3],st:{},cd:{},shield:0,pal:0,acted:false}));
}
function newRun(ids){
 const s={screen:'battle',step:0,party:roster(ids),enemies:[],turn:1,phase:'player',bonus:{edge:0,ward:0,hex:0},route:'',rewards:[],combos:{},log:[],serial:0,fights:[]};
 startBattle(s);return s;
}
function startBattle(s){
 const ids=[...MAP_FOES[s.step]];
 if(s.step===2 && s.route==='risk')ids.push('widow');
 s.enemies=ids.map(id=>{
  const [name,row,max]=FOES[id];const hp=max-(id==='root'&&s.route==='safe'?12:0);
  return {id,name,row,max:hp,hp,st:{},shield:0,pal:0};
 });
 for(const u of s.party){u.st={};u.shield=s.bonus.ward;u.pal=0;u.acted=false;u.cd={};}
 s.turn=1;s.phase='player';s.screen='battle';s.log=[];delete s.feedback;intent(s);
}
function intent(s){
 const targets=alive(s.party),front=targets.filter(u=>u.row==='f'),back=targets.filter(u=>u.row==='b');
 for(const e of alive(s.enemies)){
  const [, , ,normal,heavy,cycle]=FOES[e.id];
  const big=!!heavy && (s.turn-1)%cycle===0;
  const pool=e.row==='b'&&back.length?back:front.length?front:targets;
  e.intent={target:pool[(s.turn-1)%pool.length]?.id,damage:big?heavy:normal,big,cancel:false};
 }
}
function log(s,msg,type=''){s.log.push({msg,type});if(s.log.length>32)s.log.shift();}
function combo(s,i,msg){const name=combos[i];s.combos[name]=(s.combos[name]||0)+1;log(s,name+' · '+msg,'combo');}
function hit(s,u,n,source){
 const before=u.hp;
 const absorbed=Math.min(n,u.pal+u.shield), block=Math.min(u.shield,absorbed);
 u.shield-=block;u.pal-=absorbed-block;u.hp=Math.max(0,u.hp-(n-absorbed));
 if(absorbed)log(s,'Kalkan '+absorbed+' hasar emdi · '+u.name,'shield');
 log(s,source+' · '+u.name+' '+(before-u.hp)+' hasar aldı'+(u.hp?'':' ve düştü'),'hit');
}
function heal(u,n){const gain=Math.min(u.max-u.hp,n);u.hp+=gain;return gain;}
function ability(u,k){return k===2?BASIC[u.row]:C[u.id][6+k];}
function valid(s,a,k){
 if(s.screen!=='battle'||s.phase!=='player'||!a||!s.party.includes(a)||a.hp<1||a.acted||a.cd[k]>0||![0,1,2].includes(k))return [];
 const b=ability(a,k);
 if(b.kind==='blood'&&a.hp<=RULE.bloodCost)return [];
 if(b.reach==='self')return [a];
 if(b.reach==='ally')return alive(s.party);
 const all=alive(s.enemies),front=all.filter(u=>u.row==='f');
 return b.reach==='range'?all:a.row==='f'?(front.length?front:all):[];
}
function strength(s,a,t,b){return b.power+s.bonus.edge+(a.st.totem||0)+(t.st.mark?s.bonus.hex:0);}
function finish(s){
 if(!alive(s.party).length){s.screen='loss';return true;}
 if(!alive(s.enemies).length){
  s.fights.push(s.turn);
  s.screen=s.step===3?'win':'reward';return true;
 }
 return false;
}
function act(s,aId,k,targetId,serial){
 const a=find(s,aId),t=find(s,targetId);
 if(s.serial!==serial||!valid(s,a,k).includes(t))return false;
 const b=ability(a,k),st=t.st;
 a.acted=true;a.cd[k]=b.cd?b.cd+1:0;s.serial++;
 if(b.reach==='range'||b.reach==='melee'){
  if(b.kind==='blood')a.hp-=RULE.bloodCost;
  if(b.kind!=='curse'){hit(s,t,strength(s,a,t,b),b.name);delete a.st.totem;}
  if(t.hp){
   switch(b.kind){
    case 'wet':st.wet=true;break;
    case 'freeze':if(st.wet){delete st.wet;st.frozen=true;}else st.chill=true;break;
    case 'break':
     if(st.frozen){
      delete st.frozen;
      if(t.intent.big&&!t.intent.cancel){t.intent.cancel=true;combo(s,0,t.name+' ağır saldırısı kesildi · '+t.intent.damage+' hasar önlendi.');}
     }
     break;
    case 'mark':st.mark=2;break;
    case 'trap':st.trap=true;break;
    case 'curse':
     st.curse={left:RULE.curseTicks,power:b.power+s.bonus.hex};
     log(s,b.name+' · '+t.name+' lanetlendi.');
     if(st.mark){const before=t.hp;hit(s,t,st.curse.power,'Anlık lanet');combo(s,1,(before-t.hp)+' anlık hasar · 2 planlanmış tik.');}
     break;
   }
  }
 }else{
  switch(b.kind){
   case 'guard':t.shield=Math.max(t.shield,b.power);log(s,t.name+' · '+b.power+' siper kalkanı.','shield');break;
   case 'shield':t.pal=Math.max(t.pal,b.power);log(s,t.name+' · '+t.pal+' Paladin kalkanı.','shield');break;
   case 'clean':delete st.burn;log(s,t.name+' · +'+heal(t,b.power)+' can, Yanık temizlendi.','heal');break;
   case 'hot':st.hot={left:RULE.healTicks,power:b.power};log(s,t.name+' · iki iyileştirme tiki hazır.','heal');break;
   case 'bark':t.shield=Math.max(t.shield,b.power);log(s,t.name+' · '+b.power+' kabuk kalkanı, +'+heal(t,RULE.barkHeal)+' can.','shield');break;
   case 'totem':st.totem=b.power;log(s,t.name+' · sonraki vuruş +'+b.power+' hasar.');break;
  }
 }
 finish(s);return true;
}
function plannedCurse(s){
 for(const e of alive(s.enemies)){
  const c=e.st.curse;if(!c)continue;
  hit(s,e,c.power,'Lanet tiki');if(--c.left===0)delete e.st.curse;
 }
}
function openingHeal(s){
 for(const u of alive(s.party)){
  const h=u.st.hot;if(!h)continue;
  const gain=heal(u,h.power);log(s,u.name+' · Yosun Dikişi +'+gain+' can.','heal');
  const bonus=gain&&u.pal?Math.min(RULE.shieldBoost,RULE.shieldCap-u.pal):0;
  if(bonus>0){u.pal+=bonus;combo(s,2,u.name+' +'+gain+' can ve +'+bonus+' kalkan.');}
  if(--h.left===0)delete u.st.hot;
 }
}
function endTurn(s,serial){
 if(s.screen!=='battle'||s.phase!=='player'||serial!==s.serial)return false;
 s.serial++;s.phase='enemy';const burning=new Set(s.party.filter(u=>u.st.burn).map(u=>u.id));plannedCurse(s);
 if(!finish(s)){
  for(const e of alive(s.enemies)){
   const i=e.intent;
   if(i.cancel||(!i.big&&e.st.trap)){log(s,e.name+' · Saldırı iptal edildi.');continue;}
   let t=find(s,i.target);
   if(!t?.hp){
    const a=alive(s.party);t=a.find(u=>u.row==='f')||a[0];
    if(t){i.target=t.id;log(s,e.name+' yeni hedefi: '+t.name+'.','retarget');}
   }
   if(!t)break;
   hit(s,t,i.damage-(!i.big&&e.st.chill?RULE.chill:0),e.name);
   if(t.hp&&FOES[e.id][7])t.st.burn=true;
  }
  if(!finish(s)){
   for(const u of alive(s.party)){
    if(burning.has(u.id)){hit(s,u,RULE.burn,'Yanık');delete u.st.burn;}
    delete u.st.totem;u.acted=false;
    for(const k in u.cd)u.cd[k]=Math.max(0,u.cd[k]-1);
   }
   for(const e of s.enemies){
    for(const key of ['wet','frozen','chill','trap'])delete e.st[key];
    if(e.st.mark&&--e.st.mark===0)delete e.st.mark;
   }
   if(!finish(s)){s.turn++;openingHeal(s);intent(s);}
  }
 }
 s.phase=s.screen==='battle'?'player':'complete';return true;
}
function reward(s,id){
 if(s.screen!=='reward'||!REWARDS[s.step].some(r=>r[0]===id))return false;
 s.rewards.push(REWARDS[s.step].find(r=>r[0]===id)[1]);
 if(id==='salve')alive(s.party).forEach(u=>heal(u,15));
 if(id==='edge')s.bonus.edge+=2;
 if(id==='ward')s.bonus.ward=6;
 if(id==='hex')s.bonus.hex=2;
 if(++s.step===2)s.screen='path';else startBattle(s);
 return true;
}
function choosePath(s,id){
 if(s.screen!=='path'||!Object.hasOwn(ROUTES,id))return false;
 s.route=id;
 if(id==='safe')alive(s.party).forEach(u=>heal(u,8));else s.bonus.edge+=3;
 startBattle(s);return true;
}
function tip(ids){
 const ice=['Shaman','Mage','Warrior'].every(id=>ids.includes(id)),pal=ids.includes('Paladin');
 if(ice&&pal)return 'Saldırıyı kesmek için Islat → Dondur → Kır zincirini deneyebilir veya hedefi kalkanla koruyabilirsin.';
 if(ice)return 'Ağır saldırıyı kesmek için aynı düşmana Islat → Dondur → Kır uygula.';
 if(pal)return 'Yemin Duvarı ile niyet kartında yazan hedefe 14 kalkan ver.';
 return 'Niyet kartı, düşmanın sıradaki hedefini ve tahmini hasarı gösterir. Önce hangi düşmanı indireceğine karar ver.';
}

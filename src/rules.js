
'use strict';
/* Kül Geçidi · kurallar motoru. DOM'dan bağımsızdır; testler bu betiği doğrudan çalıştırır. */
const A=(name,kind,reach,power,cd,desc)=>({name,kind,reach,power,cd,desc});
const C={
 Warrior:['Kara Kalkan','Ön saf / koruma ve kırma','f',46,'#d88965','⚒',A('Siper Yemini','guard','ally',16,2,'16 kalkan verir.'),A('Kırma Hamlesi','break','melee',13,1,'13 hasar. Donmuş’u tüketir ve ağır saldırıyı keser.')],
 Hunter:['Diken İzci','Arka saf / işaret ve tuzak','b',37,'#b4cc78','➶',A('Karga İzi','mark','range',8,1,'8 hasar ve 2 düşman aşaması İşaret. Yeni Lanet ile birleşir.'),A('Kök Kapanı','trap','range',9,2,'9 hasar. Sonraki normal saldırıyı durdurur. Ağır vuruşu durdurmaz.')],
 Warlock:['Kül Dokuyan','Arka saf / bedel ve lanet','b',38,'#d399dc','◈',A('Damar Koru','blood','range',20,1,'20 hasar vermek için 4 can harcar. En az 5 can gerekir.'),A('İs Mührü','curse','range',5,0,'Düşman aşaması başında 2 × 5 hasar. İşaretliyse hemen +5.')],
 Mage:['Kırağı Yazarı','Arka saf / kontrol ve hasar','b',36,'#9dd9ee','✦',A('Dondur','freeze','range',5,1,'5 hasar. Islak tüketilir ve Donmuş olur. Diğer hedefler Soğur ve normal vuruşları 3 azalır.'),A('Cam Yağmuru','damage','range',17,1,'17 menzilli hasar.')],
 Shaman:['Yağmur Çağıran','Arka saf / Islak ve totem','b',39,'#71d6bc','ϟ',A('Çiy Çağrısı','wet','range',4,1,'4 hasar ve Islak. Dondur ile birleşir.'),A('Yankı Kazığı','totem','ally',6,1,'Bir müttefikin bu turdaki ilk doğrudan vuruşuna +6 hasar.')],
 Paladin:['Şafak Muhafızı','Ön saf / kalkan ve arındırma','f',44,'#ffcc75','◆',A('Yemin Duvarı','shield','ally',14,1,'14 Muhafız kalkanı. Kök Bekçisi ile tavan 18.'),A('Gün Işığı','clean','ally',10,1,'10 can iyileştirir ve Yanık etkisini temizler.')],
 Druid:['Kök Bekçisi','Ön saf / bakım ve dayanıklılık','f',43,'#a5ce83','❧',A('Yosun Dikişi','hot','ally',7,1,'Sonraki iki oyuncu turu başında 7 can. Aktif Muhafız kalkanı en fazla +3, tavan 18.'),A('Kabuk Postu','bark','self',12,1,'Kendisine 12 kalkan ve 5 can verir.')],
 Rogue:['Kül Gölgesi','Arka saf / zehir ve suikast','b',35,'#b7b2d6','†',A('Zehirli Hançer','poison','range',6,1,'6 hasar ve 3 tur Zehir: her düşman aşaması başında 3 hasar.'),A('Gölgeden Vuruş','execute','range',9,2,'9 hasar. Hedef İşaretliyse ya da canı yarının altındaysa iki kat.')]
};
const RECOMMENDED=['Shaman','Mage','Warrior','Paladin'];
const RULE={shieldCap:18,shieldBoost:3,curseTicks:2,healTicks:2,bloodCost:4,barkHeal:5,chill:3,burn:3,poison:3,poisonTurns:3};
const BASIC={f:A('Temel saldırı','damage','melee',10,0,'10 yakın dövüş hasarı.'),b:A('Temel saldırı','damage','range',9,0,'9 menzilli hasar.')};
// [ad, saf, can, normal hasar, ağır hasar, ağır döngüsü, renk, yanık, özellik]
const FOES={
 stone:['Taş Nöbetçi','f',42,8,14,3,'#d7997e'],moth:['İs Güvesi','b',22,5,0,0,'#cfa3a5'],
 wolf:['Köz Tazısı','f',46,9,0,0,'#d49d68'],mire:['Bataklık Feneri','b',29,7,0,0,'#a8bd7f','burn'],
 root:['Taş Kök','f',60,10,21,2,'#c6a079'],widow:['Kor Dokumacı','b',39,8,0,0,'#d99177','burn'],
 bell:['Kor Çanı','f',112,13,28,2,'#ffae76'],ash:['Kül Yankısı','b',31,7,0,0,'#bda6c1'],
 beetle:['Taş Böceği','f',30,7,0,0,'#b8a888',null,{armor:8}],
 archer:['Kule Okçusu','b',26,6,12,3,'#c8b0e0'],
 envoy:['Kor Elçisi','b',34,6,0,0,'#ff9a6a',null,{mend:6}]
};
const MAP=['Taş Eşik','Kül Ormanı','Kırık Kule','Kor Çanı'];
const PERDE=['I · Kül Ormanı yolu','II · Kırık Kule','III · Kor Çanı'];
const combos=['Buz Kırığı','İs Yankısı','Yosunlu Yemin','Gölge Avı'];
/* ---------- kalıntılar ve yükseltmeler ---------- */
const RELICS={
 edge:['Kor Bileği','Doğrudan saldırılara +2 hasar.'],
 ward:['Geçit Muskası','Her savaşa kahramanlar 6 kalkanla başlar.'],
 hex:['Kızıl Kehribar','Lanet ve Zehir tiklerine +2. İşaretli hedeflere +2 doğrudan hasar.'],
 bell:['Çan Parçası','Düşman ağır saldırıları 3 daha az vurur.'],
 moss:['Yeşil Mühür','Kahramanların tüm iyileşmeleri +3.'],
 purse:['Kül Kesesi','Savaşlardan %50 daha fazla Kor.']
};
// [kimlik, yetenek yuvası, değişiklik, ad, açıklama]
const UPGRADES={
 Warrior:[['w0',0,{power:20},'Siper Yemini+','20 kalkan verir.'],['w1',1,{power:16},'Kırma Hamlesi+','16 hasar. Donmuş’u tüketir ve ağır saldırıyı keser.']],
 Hunter:[['h0',0,{markLen:3},'Karga İzi+','8 hasar ve 3 düşman aşaması İşaret.'],['h1',1,{power:13},'Kök Kapanı+','13 hasar. Sonraki normal saldırıyı durdurur.']],
 Warlock:[['k0',0,{cost:2},'Damar Koru+','20 hasar için yalnızca 2 can harcar.'],['k1',1,{power:7},'İs Mührü+','Düşman aşaması başında 2 × 7 hasar. İşaretliyse hemen +7.']],
 Mage:[['m0',0,{power:9},'Dondur+','9 hasar. Islak tüketilir ve Donmuş olur, diğer hedefler Soğur.'],['m1',1,{power:21},'Cam Yağmuru+','21 menzilli hasar.']],
 Shaman:[['s0',0,{power:8},'Çiy Çağrısı+','8 hasar ve Islak.'],['s1',1,{power:9},'Yankı Kazığı+','Müttefikin bu turdaki ilk doğrudan vuruşuna +9.']],
 Paladin:[['p0',0,{power:17},'Yemin Duvarı+','17 Muhafız kalkanı. Tavan 18.'],['p1',1,{power:15},'Gün Işığı+','15 can iyileştirir ve Yanık’ı temizler.']],
 Druid:[['d0',0,{ticks:3},'Yosun Dikişi+','Sonraki üç oyuncu turu başında 7 can.'],['d1',1,{power:16},'Kabuk Postu+','Kendisine 16 kalkan ve 5 can.']],
 Rogue:[['r0',0,{dot:5},'Zehirli Hançer+','6 hasar ve 3 tur Zehir: her düşman aşaması başında 5 hasar.'],['r1',1,{power:12},'Gölgeden Vuruş+','12 hasar. İşaretli ya da yarı canın altındaki hedefe iki kat.']]
};
/* ---------- olaylar ---------- */
const EVENTS=[
 {id:'altar',title:'Yanık Sunak',text:'Közleri hâlâ tüten bir sunak. Üstünde kanla yazılmış bir dua.',opts:[['Kan ver','Her kahraman 6 can kaybeder. Bir kalıntı kazanırsın.','blood'],['Sunağı söndür','+12 Kor.','kor12']]},
 {id:'caravan',title:'Kayıp Kervan',text:'Devrilmiş bir kervan. Arabaların arasında inleyen biri var.',opts:[['Enkazı ara','+22 Kor. En düşük canlı kahraman 5 can kaybeder.','loot'],['Yaralıya yardım et','Yaşayan kahramanlar +8 can.','heal8']]},
 {id:'well',title:'Kor Kuyusu',text:'Kuyunun dibinde bir şey kızıl kızıl parlıyor.',opts:[['Kova sarkıt','Bir yetenek yükseltmesi. Öndeki kahraman 8 can kaybeder.','well'],['Kuyuya kor at','10 Kor ver, bir kalıntı al.','buyrelic']]},
 {id:'totem',title:'Fısıldayan Totem',text:'Yosunlu bir totem, adını bilmediğin bir dilde fısıldıyor.',opts:[['Dinle','Savaş başı kalkanı kalıcı olarak +3.','ward3'],['Kır','+15 Kor.','kor15']]},
 {id:'hunter',title:'Yaralı Avcı',text:'Okları bitmiş bir avcı ateşin başında. Sana bir şişe uzatıyor.',opts:[['İksiri al','Düşmüş bir kahraman 12 canla kalkar; kimse düşmediyse en yaralı +12 can.','revive'],['Haritasını al','+12 Kor ve yaşayanlara +4 can.','map']]},
 {id:'storm',title:'Kül Fırtınası',text:'Gökyüzü karardı. Kül, kar gibi yağıyor.',opts:[['Siper al','Yaşayan kahramanlar +6 can.','heal6'],['İçinden geç','Her kahraman 4 can kaybeder. +26 Kor.','storm']]},
 {id:'smith',title:'Taş Usta',text:'Yaşlı bir usta, örsünü kor taşına vuruyor.',opts:[['Silahları bilet','12 Kor ver. Doğrudan saldırılar kalıcı +1.','sharpen'],['Zırhları onar','Savaş başı kalkanı kalıcı olarak +4.','ward4']]},
 {id:'chime',title:'Uzak Çan Sesi',text:'Rüzgâr, Kor Çanı’nın sesini getiriyor. Kulakların çınlıyor.',opts:[['Sesi izle','Her kahraman 7 can kaybeder. Çan Parçası kalıntısı.','chime'],['Kulaklarını tıka','Yaşayan kahramanlar +7 can.','heal7']]}
];
/* ---------- harita şablonu ---------- */
const ROWS=[
 {r:0,fixed:[{type:'fight',name:'Taş Eşik',foes:['stone','moth']}]},
 {r:0,n:2,pool:['fight','event','fight']},
 {r:1,n:3,pool:['rest','shop','fight','event']},
 {r:1,n:2,pool:['elite','fight']},
 {r:2,n:2,pool:['event','fight','shop']},
 {r:2,fixed:[{type:'route',route:'safe'},{type:'route',route:'risk'}]},
 {r:2,n:2,pool:['rest','shop','event']},
 {r:2,fixed:[{type:'elite',name:'Kırık Kule',foes:['root']}]},
 {r:3,n:2,pool:['fight','event','fight']},
 {r:3,fixed:[{type:'rest',name:'Son Ocak'}]},
 {r:3,fixed:[{type:'boss',name:'Kor Çanı',foes:['bell','ash']}]}
];
const GROUPS=[
 {fight:[['wolf','moth'],['beetle','moth'],['beetle','mire']]},
 {fight:[['wolf','mire'],['beetle','mire','moth'],['wolf','moth']],elite:[['wolf','beetle','mire']]},
 {fight:[['archer','wolf','moth'],['beetle','archer'],['widow','beetle','moth'],['wolf','widow']]},
 {fight:[['envoy','ash','wolf'],['widow','envoy','beetle'],['wolf','archer','envoy']]}
];
const NODE={fight:'Savaş',elite:'Elit',event:'Olay',rest:'Ocak',shop:'Tüccar',boss:'Boss',route:'Yol'};
const ROUTES={safe:['Sisli Patika','Zayıf Taş Kök ve yaşayan ekibe +8 can.'],risk:['Kor Köprüsü','Taş Kök ve Kor Dokumacı. Sefer boyunca doğrudan saldırılara +3 hasar.']};
const KOR={fight:12,elite:25};
// Perde ölçeği: [can çarpanı, normal hasar eki]. İlk perde (ilk savaş dahil) değişmez.
const SCALE=[[1,0],[1.2,1],[1.3,2],[1.4,3]];
const PRICE={up:30,relic:45,heal:18};
/* ---------- yardımcılar ---------- */
const alive=list=>list.filter(u=>u.hp>0);
const find=(s,id)=>[...s.party,...s.enemies].find(u=>u.id===id);
const fresh=()=>({screen:'roster',pick:[]});
function rand(s){let t=(s.rng=(s.rng+0x6D2B79F5)|0);t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;}
function pickOne(s,list){return list[Math.floor(rand(s)*list.length)];}
function shuffle(s,list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(rand(s)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function roster(ids){
 return ids.map(id=>({id,name:C[id][0],row:C[id][2],hp:C[id][3],max:C[id][3],st:{},cd:{},shield:0,pal:0,acted:false,up:[]}));
}
function buildMap(s){
 const rows=ROWS.map((R,ri)=>{
  if(R.fixed)return R.fixed.map(n=>({...n,r:R.r}));
  let types=shuffle(s,R.pool).slice(0,R.n);
  if(ri===1&&!types.includes('fight'))types[0]='fight';
  // Aynı sıradaki düğümler aynı düşman grubunu ya da aynı olayı taşımaz (seçim gerçek bir seçim olsun).
  const used=new Set(),fresh=(list,key)=>{const f=list.filter(x=>!used.has(key(x)));const x=pickOne(s,f.length?f:list);used.add(key(x));return x;};
  return types.map(type=>{
   const n={type,r:R.r};
   if(type==='fight'||type==='elite'){const g=GROUPS[R.r][type]||GROUPS[R.r].fight;n.foes=[...fresh(g,x=>x.join('+'))];}
   if(type==='event')n.event=fresh(EVENTS,x=>x.id).id;
   return n;
  });
 });
 rows.forEach((row,i)=>{
  const next=rows[i+1];if(!next)return;
  row.forEach((n,a)=>{
   const pa=row.length===1?.5:a/(row.length-1);
   n.links=next.map((m,b)=>[b,next.length===1?.5:b/(next.length-1)]).filter(([,pb])=>Math.abs(pa-pb)<=.55).map(([b])=>b);
   if(!n.links.length)n.links=[Math.round(pa*(next.length-1))];
  });
 });
 // her düğüme en az bir yoldan ulaşılabilsin
 rows.forEach((row,i)=>{if(!i)return;row.forEach((n,b)=>{if(!rows[i-1].some(p=>p.links.includes(b)))rows[i-1][Math.min(b,rows[i-1].length-1)].links.push(b);});});
 return rows;
}
function newRun(ids,seed){
 const sd=(seed??Math.floor(Math.random()*2147483647))|0;
 const s={screen:'battle',step:0,row:0,col:0,seed:sd,rng:sd,party:roster(ids),enemies:[],turn:1,phase:'player',bonus:{edge:0,ward:0,hex:0,bell:0,moss:0,purse:0},relics:[],route:'',rewards:[],combos:{},log:[],serial:0,fights:[],kor:0,visited:[[0,0]]};
 s.map=buildMap(s);
 enterNode(s);return s;
}
const node=s=>s.map[s.row][s.col];
function enterNode(s){
 const n=node(s);s.step=n.r;delete s.offer;delete s.stock;delete s.event;
 if(n.type==='fight'||n.type==='elite'||n.type==='boss'){startBattle(s);return;}
 if(n.type==='event'){s.event=n.event;s.screen='event';return;}
 if(n.type==='rest'){s.screen='rest';return;}
 if(n.type==='shop'){s.stock=[offerUp(s),offerRelic(s),{kind:'heal'}].filter(Boolean).map(o=>({...o,price:PRICE[o.kind]}));s.screen='shop';return;}
 if(n.type==='route'){
  s.route=n.route;
  if(n.route==='safe')alive(s.party).forEach(u=>heal(u,8+s.bonus.moss));else s.bonus.edge+=3;
  s.rewards.push(ROUTES[n.route][0]);s.screen='map';return;
 }
}
function startBattle(s){
 const n=node(s),ids=[...n.foes];
 if(n.name==='Kırık Kule'&&s.route==='risk')ids.push('widow');
 s.enemies=ids.map(id=>{
  const [name,row,max]=FOES[id],tr=FOES[id][8]||{},[mul,add]=SCALE[n.r]||SCALE[0];
  const hp=Math.round(max*mul*(n.type==='elite'&&id!=='root'?1.1:1))-(id==='root'&&s.route==='safe'?12:0);
  return {id,name,row,max:hp,hp,st:{},shield:tr.armor||0,pal:0,add};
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
  e.intent={target:pool[(s.turn-1)%pool.length]?.id,damage:(big?heavy:normal)+(e.add||0)*(big?2:1),big,cancel:false};
 }
}
function intentDamage(s,e){const i=e.intent;return Math.max(0,i.damage-(!i.big&&e.st.chill?RULE.chill:0)-(i.big?s.bonus.bell||0:0));}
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
function ability(u,k){
 if(k===2)return BASIC[u.row];
 const base=C[u.id][6+k],up=u.up&&(UPGRADES[u.id]||[]).find(x=>x[1]===k&&u.up.includes(x[0]));
 return up?{...base,...up[2],name:up[3],desc:up[4],upgraded:true}:base;
}
function valid(s,a,k){
 if(s.screen!=='battle'||s.phase!=='player'||!a||!s.party.includes(a)||a.hp<1||a.acted||a.cd[k]>0||![0,1,2].includes(k))return [];
 const b=ability(a,k);
 if(b.kind==='blood'&&a.hp<=(b.cost??RULE.bloodCost))return [];
 if(b.reach==='self')return [a];
 if(b.reach==='ally')return alive(s.party);
 const all=alive(s.enemies),front=all.filter(u=>u.row==='f');
 return b.reach==='range'?all:a.row==='f'?(front.length?front:all):[];
}
function strength(s,a,t,b){
 let p=b.power;if(b.kind==='execute'&&(t.st.mark||t.hp*2<t.max))p*=2;
 return p+s.bonus.edge+(a.st.totem||0)+(t.st.mark?s.bonus.hex:0);
}
function finish(s){
 if(!alive(s.party).length){s.screen='loss';return true;}
 if(!alive(s.enemies).length){
  s.fights.push(s.turn);
  const n=node(s);
  if(n.type==='boss'){s.screen='win';return true;}
  s.kor+=Math.round((KOR[n.type]||12)*(s.bonus.purse?1.5:1));
  s.offer=n.type==='elite'?[offerRelic(s),offerRelic(s,true),offerUp(s)].filter(Boolean):[offerUp(s),offerRelic(s),{kind:'heal'}].filter(Boolean);
  if(s.offer.length<3)s.offer.push({kind:'heal'});
  s.screen='reward';return true;
 }
 return false;
}
function act(s,aId,k,targetId,serial){
 const a=find(s,aId),t=find(s,targetId);
 if(s.serial!==serial||!valid(s,a,k).includes(t))return false;
 const b=ability(a,k),st=t.st,moss=s.bonus.moss||0;
 a.acted=true;a.cd[k]=b.cd?b.cd+1:0;s.serial++;
 if(b.reach==='range'||b.reach==='melee'){
  if(b.kind==='blood')a.hp-=(b.cost??RULE.bloodCost);
  const doubled=b.kind==='execute'&&(st.mark||t.hp*2<t.max)&&st.mark;
  if(b.kind!=='curse'){hit(s,t,strength(s,a,t,b),b.name);delete a.st.totem;}
  if(doubled)combo(s,3,t.name+' işaretliydi · '+b.name+' iki kat vurdu.');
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
    case 'mark':st.mark=b.markLen||2;break;
    case 'trap':st.trap=true;break;
    case 'poison':st.poison={left:RULE.poisonTurns,power:(b.dot||RULE.poison)+s.bonus.hex};log(s,t.name+' zehirlendi.');break;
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
   case 'shield':t.pal=Math.max(t.pal,Math.min(RULE.shieldCap,b.power));log(s,t.name+' · '+t.pal+' Muhafız kalkanı.','shield');break;
   case 'clean':delete st.burn;log(s,t.name+' · +'+heal(t,b.power+moss)+' can, Yanık temizlendi.','heal');break;
   case 'hot':st.hot={left:b.ticks||RULE.healTicks,power:b.power};log(s,t.name+' · iyileştirme tikleri hazır.','heal');break;
   case 'bark':t.shield=Math.max(t.shield,b.power);log(s,t.name+' · '+b.power+' kabuk kalkanı, +'+heal(t,RULE.barkHeal+moss)+' can.','shield');break;
   case 'totem':st.totem=b.power;log(s,t.name+' · sonraki vuruş +'+b.power+' hasar.');break;
  }
 }
 finish(s);return true;
}
function plannedCurse(s){
 for(const e of alive(s.enemies)){
  const c=e.st.curse;if(c){hit(s,e,c.power,'Lanet tiki');if(--c.left===0)delete e.st.curse;}
  const p=e.st.poison;if(p&&e.hp){hit(s,e,p.power,'Zehir tiki');if(--p.left===0)delete e.st.poison;}
 }
}
function openingHeal(s){
 for(const u of alive(s.party)){
  const h=u.st.hot;if(!h)continue;
  const gain=heal(u,h.power+(s.bonus.moss||0));log(s,u.name+' · Yosun Dikişi +'+gain+' can.','heal');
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
   hit(s,t,intentDamage(s,e),e.name);
   if(t.hp&&FOES[e.id][7])t.st.burn=true;
  }
  for(const e of alive(s.enemies)){
   const mend=FOES[e.id][8]?.mend;if(!mend)continue;
   const w=alive(s.enemies).filter(x=>x.hp<x.max).sort((x,y)=>(x.hp/x.max)-(y.hp/y.max))[0];
   if(w){const g=heal(w,mend);if(g)log(s,e.name+' · '+w.name+' +'+g+' can.','heal');}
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
/* ---------- teklifler ---------- */
function offerUp(s,exclude=[]){
 const pool=[];for(const u of s.party)for(const x of UPGRADES[u.id]||[])if(!u.up.includes(x[0])&&!exclude.includes(x[0]))pool.push({kind:'up',hero:u.id,id:x[0]});
 return pool.length?pickOne(s,pool):null;
}
function offerRelic(s,second){
 const owned=new Set([...s.relics,...(s.offer||[]).filter(o=>o.kind==='relic').map(o=>o.id)]);
 const pool=Object.keys(RELICS).filter(k=>!owned.has(k)&&!(second&&s._lastRelic===k));
 if(!pool.length)return null;const id=pickOne(s,pool);s._lastRelic=id;return {kind:'relic',id};
}
function offerLabel(o){
 if(o.kind==='relic')return RELICS[o.id];
 if(o.kind==='heal')return ['Kül Merhemi','Yaşayan kahramanlara +12 can.'];
 const x=UPGRADES[o.hero].find(y=>y[0]===o.id);return [x[3],C[o.hero][0]+' · '+x[4]];
}
function applyOffer(s,o){
 if(o.kind==='heal'){alive(s.party).forEach(u=>heal(u,12+(s.bonus.moss||0)));s.rewards.push('Kül Merhemi');return;}
 if(o.kind==='up'){const u=s.party.find(x=>x.id===o.hero);if(u&&!u.up.includes(o.id))u.up.push(o.id);s.rewards.push(offerLabel(o)[0]);return;}
 if(o.kind==='relic'&&!s.relics.includes(o.id)){
  s.relics.push(o.id);s.rewards.push(RELICS[o.id][0]);
  if(o.id==='edge')s.bonus.edge+=2;if(o.id==='ward')s.bonus.ward+=6;if(o.id==='hex')s.bonus.hex=2;
  if(o.id==='bell')s.bonus.bell=3;if(o.id==='moss')s.bonus.moss=3;if(o.id==='purse')s.bonus.purse=1;
 }
}
function reward(s,i){
 if(s.screen!=='reward'||!s.offer?.[i])return false;
 applyOffer(s,s.offer[i]);delete s.offer;s.screen='map';return true;
}
function skipReward(s){if(s.screen!=='reward')return false;delete s.offer;s.screen='map';return true;}
/* ---------- harita hareketi ---------- */
function choices(s){
 if(s.screen!=='map')return [];const n=node(s);return s.row+1<s.map.length?n.links:[];
}
function travel(s,col){
 if(s.screen!=='map'||!choices(s).includes(col))return false;
 s.row++;s.col=col;s.visited.push([s.row,col]);enterNode(s);return true;
}
/* ---------- olay, ocak, tüccar ---------- */
function eventDef(id){return EVENTS.find(e=>e.id===id);}
function hurtAll(s,n){for(const u of alive(s.party))u.hp=Math.max(1,u.hp-n);}
function canChoose(s,i){
 const e=eventDef(s.event),fx=e?.opts[i]?.[2];if(!fx)return false;
 if(fx==='buyrelic')return s.kor>=10&&Object.keys(RELICS).some(k=>!s.relics.includes(k));
 if(fx==='sharpen')return s.kor>=12;
 if(fx==='well')return !!offerUp(s);
 if(fx==='blood'||fx==='chime')return fx!=='chime'||!s.relics.includes('bell');
 return true;
}
function eventPick(s,i){
 if(s.screen!=='event'||!canChoose(s,i))return false;
 const fx=eventDef(s.event).opts[i][2],live=alive(s.party),moss=s.bonus.moss||0;
 const lowest=()=>live.slice().sort((a,b)=>a.hp-b.hp)[0];
 switch(fx){
  case 'blood':hurtAll(s,6);{const r=offerRelic(s);if(r)applyOffer(s,r);}break;
  case 'kor12':s.kor+=12;break;
  case 'loot':s.kor+=22;{const u=lowest();if(u)u.hp=Math.max(1,u.hp-5);}break;
  case 'heal8':live.forEach(u=>heal(u,8+moss));break;
  case 'well':{const o=offerUp(s);if(o)applyOffer(s,o);const f=live.find(u=>u.row==='f')||live[0];if(f)f.hp=Math.max(1,f.hp-8);}break;
  case 'buyrelic':s.kor-=10;{const r=offerRelic(s);if(r)applyOffer(s,r);}break;
  case 'ward3':s.bonus.ward+=3;break;
  case 'kor15':s.kor+=15;break;
  case 'revive':{const d=s.party.find(u=>!u.hp);if(d)d.hp=12;else{const u=lowest();if(u)heal(u,12+moss);}}break;
  case 'map':s.kor+=12;live.forEach(u=>heal(u,4+moss));break;
  case 'heal6':live.forEach(u=>heal(u,6+moss));break;
  case 'storm':hurtAll(s,4);s.kor+=26;break;
  case 'sharpen':s.kor-=12;s.bonus.edge+=1;break;
  case 'ward4':s.bonus.ward+=4;break;
  case 'chime':hurtAll(s,7);applyOffer(s,{kind:'relic',id:'bell'});break;
  case 'heal7':live.forEach(u=>heal(u,7+moss));break;
 }
 s.rewards.push(eventDef(s.event).title);delete s.event;s.screen='map';return true;
}
function rest(s,how){
 if(s.screen!=='rest')return false;
 if(how==='heal'){
  for(const u of s.party){if(u.hp)heal(u,14+(s.bonus.moss||0));else u.hp=10;}
  s.screen='map';return true;
 }
 if(how==='up'){
  const a=offerUp(s),b=a&&offerUp(s,[a.id]);
  if(!a)return false;
  s.offer=[a,b].filter(Boolean);s.screen='reward';return true;
 }
 return false;
}
function buy(s,i){
 const o=s.stock?.[i];
 if(s.screen!=='shop'||!o||o.sold||s.kor<o.price)return false;
 if(o.kind==='relic'&&s.relics.includes(o.id))return false;
 s.kor-=o.price;o.sold=true;applyOffer(s,o);return true;
}
function leaveShop(s){if(s.screen!=='shop')return false;delete s.stock;s.screen='map';return true;}
function tip(ids){
 const ice=['Shaman','Mage','Warrior'].every(id=>ids.includes(id)),pal=ids.includes('Paladin');
 if(ice&&pal)return 'Saldırıyı kesmek için Islat → Dondur → Kır zincirini deneyebilir veya hedefi kalkanla koruyabilirsin.';
 if(ice)return 'Ağır saldırıyı kesmek için aynı düşmana Islat → Dondur → Kır uygula.';
 if(pal)return 'Yemin Duvarı ile niyet kartında yazan hedefe 14 kalkan ver.';
 return 'Niyet kartı, düşmanın sıradaki hedefini ve tahmini hasarı gösterir. Önce hangi düşmanı indireceğine karar ver.';
}

'use strict';
// Kül Geçidi Boyu · hikâye verisi. Kurallara dokunmaz; yalnızca arayüzün gösterdiği metinler.
// Bkz. docs/Kul_Gecidi_Hikaye.md. Her replik en fazla iki cümle.
const BOY_KEY='kul-gecidi-boy-1';
const HIKAYE={
 ozan:{
  // Açılış, ozanın o ana kadar düzelttiği en ileri yere göre değişir.
  open:{
   none:'Bu boyu çok anlattım, hiç doğru anlatamadım. Dinle: dört yiğit Kül Geçidi’ne vardı.',
   forest:'Bu kez doğru anlatayım: çan şafakta değil, yıldızlar tepedeyken çaldı. Dört yiğit yine Kül Geçidi’ne vardı.',
   tower:'Kule’deki muhafız düşman değildi; bunu da bilin. Dört yiğit yine Kül Geçidi’ne vardı.',
   bell:'Yankı eve gitmek istiyordu, artık biliyorum. Dört yiğit son kez Kül Geçidi’ne vardı.'
  },
  act:{
   2:'Orman geride kaldı, kül peşlerini bırakmadı. Kırık Kule’de bir muhafız hâlâ aynı kapıyı bekliyordu.',
   3:'Çanın sesi artık uğultu değildi. İçinde biri ağlıyordu.'
  },
  fix:{
   forest:'Yok… öyle olmadı. Çan şafakta çalmamıştı.',
   tower:'Yok… öyle olmadı. Muhafız onlara saldırmak istemedi; bir şey söylemek istedi.',
   bell:'Yok… öyle olmadı. Yankı onlara düşman değildi; eve gitmek istiyordu.'
  },
  again:'Yok… yine olmadı. Baştan.'
 },
 // Olay ekranında gösterilen metin (kuraldaki metnin yerine, en fazla iki cümle).
 events:{
  altar:'Közleri hâlâ tüten bir sunak. Kanla yazılmış dua, bir köyün adını tekrar ediyor.',
  caravan:'Devrilmiş bir kervan; arabaların arasında biri inliyor. “Çan bizi çağırdı… eve gidiyorduk.”',
  well:'Kuyunun dibinde bir şey kızıl kızıl parlıyor. Sönmemiş bir ocaktan kalma bir kor bu.',
  totem:'Yosunlu bir totem fısıldıyor. Saydığı adlar, artık olmayan köylerin adları.',
  hunter:'Okları bitmiş bir avcı sana bir şişe uzatıyor. “Çan çaldı, sonra her şey kül oldu.”',
  hunterClue:'Okları bitmiş bir avcı şişesini uzatırken mırıldanıyor. “Şafak değildi; çan çaldığında yıldızlar hâlâ tepemizdeydi.”',
  storm:'Gökyüzü karardı, kül kar gibi yağıyor. Her tanesi bir zamanlar bir evdi.',
  smith:'Yaşlı bir usta, örsünü kor taşına vuruyor. “O çanı ben döktüm; ad söyleyene yol açsın diye.”',
  chime:'Rüzgâr, Kor Çanı’nın sesini getiriyor. Sesin içinde bir ad var; kulakların çınlıyor.'
 },
 // Düşman replikleri: [ne zaman, metin]
 foes:{
  root:{start:'Geri dönün. Çan ad istiyor; sizinkini de söyler.',fall:'Kırmayın. Susturun.'},
  bell:{start:'Bir ad söyle. Bir ev ver bize.',heavy:'Eve… eve…'},
  ash:{fall:'Yolu kapatmayın.'}
 },
 // Kadroda Kül Dokuyan yoksa itiraf, Kule’de muhafıza bıraktığı kayıttan duyulur.
 record:'Duvarda bir kayıt: “Köyümü kurtarmak için çaldım. Yangından önce yetişirler sandım.”',
 // Kahramanlar: borç (kadro kartında görünen kanca) ve perde başına açılan parçalar.
 // Parça sırası: 0 = Kül Ormanı'ndaki ilk savaş, 1 = Kırık Kule, 2 = Kor Çanı.
 heroes:{
  Warlock:{debt:'Avucunda bir yanık izi var.',parts:['Bu külü tanıyorum.','Bu el izi… avucuma tam oturuyor.','Köyümü kurtarmak için çaldım. Yangından önce yetişirler sandım.']},
  Warrior:{debt:'Kırık bir anahtar taşıyor; kimseye göstermiyor.',parts:['Anahtarı sorma. Kırık o.','O gece kapıyı ben kapattım. Dışarıda kimin kaldığını biliyordum.']},
  Hunter:{debt:'O gece kervana yol gösteren oydu.',parts:['Bu ok işareti benim. O gece buraya ben bırakmıştım.','İşaretim yangının geldiği yanı gösteriyor. Kestirmeyi ben seçtim.']},
  Mage:{debt:'Dedesinin döküm kaydını taşıyor; bir satırı kazınmış.',parts:['Dedemin kaydında bir satır kazınmış. Tam bu çanın satırı.','İşte satırın tamamı: sesleri salmak için yaşayan biri, onlara eve giden bir anı vermeli.']},
  Paladin:{debt:'Kırık Kule’nin son muhafızının çırağı.',parts:[null,'Usta… seni durdurmak bana düştü.']},
  Druid:{debt:'Köklerinin altındaki köyün sesini hâlâ duyuyor.',parts:['Köklerin altında bir köy hâlâ konuşuyor.']},
  Shaman:{debt:'O gece yağmuru çağıramadı.',parts:['O gece yağmuru çağıramadım. Bu kez çağıracağım.']},
  Rogue:{debt:'Çanı ilk çalan eli arıyor.',parts:[null,'Çanı ilk çalan el bu duvara dokunmuş.']}
 },
 pair:{Rogue:'Bu iz senin elin, değil mi?',Warlock:'Biliyorum.'}
};
function boyNew(){return {v:1,clue:{},parts:{}};}
function boyFix(b){return b&&b.v===1?Object.assign(boyNew(),b,{clue:Object.assign({},b.clue),parts:Object.assign({},b.parts)}):boyNew();}
const BOY_PLACES=['forest','tower','bell'];
function boyPlace(step){return step>=3?'bell':step===2?'tower':'forest';}
function ozanOpening(b){const top=[...BOY_PLACES].reverse().find(p=>b.clue[p]);return HIKAYE.ozan.open[top||'none'];}
// Yenilgide ozanın düzeltmesi: o yer için iz açılmadıysa açar.
function ozanLoss(b,step){const p=boyPlace(step);if(!b.clue[p]){b.clue[p]=true;return HIKAYE.ozan.fix[p];}return HIKAYE.ozan.again;}
function eventText(b,id,fallback){if(id==='hunter')return b.clue.forest?HIKAYE.events.hunterClue:HIKAYE.events.hunter;return HIKAYE.events[id]||fallback;}
// Bir anda (perde 0/1/2) kadrodaki kahramanların açılacak parçaları: [[id, metin]]
function heroBeats(b,ids,act){
 const out=[];
 for(const id of ids){const h=HIKAYE.heroes[id];if(!h)continue;const line=h.parts[act];if(!line)continue;
  const done=b.parts[id]||0;if(done>act)continue;out.push([id,line]);b.parts[id]=act+1;}
 if(act===1&&ids.includes('Rogue')&&ids.includes('Warlock')&&!b.pair){b.pair=true;out.push(['Rogue',HIKAYE.pair.Rogue],['Warlock',HIKAYE.pair.Warlock]);}
 return out;
}
function heroLore(b,id){const h=HIKAYE.heroes[id];return {debt:h.debt,parts:h.parts.filter(Boolean).slice(0,b.parts[id]||0),total:h.parts.filter(Boolean).length};}

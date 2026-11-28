'use strict';
// Kül Geçidi Boyu · hikâye verisi. Kurallara dokunmaz; yalnızca arayüzün gösterdiği metinler.
// Bkz. docs/Kul_Gecidi_Hikaye.md. Her replik en fazla iki cümle.
const BOY_KEY='kul-gecidi-boy-1';
const HIKAYE_TR={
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
 pair:{Rogue:'Bu iz senin elin, değil mi?',Warlock:'Biliyorum.'},
 // Final: çan sustuktan sonra. {ad} kahramanın adıyla değişir.
 final:{
  silence:'Çan sustu. Uğultunun içinden tek bir insan sesi yükseldi.',
  voices:{Warlock:'“Nazlı… sen misin?”',Warrior:'“Kapıyı açmadın. Şimdi aç.”',Hunter:'“İzini takip ettik, izci.”'},
  voiceNone:'“Eve… bizi eve götürün.”',
  line:'Döküm kaydının satırı: sesleri salmak için yaşayan biri, onlara eve giden bir anı vermeli.',
  lineMage:'Dedemin satırı burada bitiyor: yaşayan biri, onlara eve giden bir anı vermeli.',
  break:['Çanı kır','Geçit açılır, yeni köyler kurtulur. İçerideki sesler söner.'],
  free:['Sesleri bırak','Bir kahraman, evine dair en değerli anısını seslere yol olarak verir.'],
  pick:'Anısını kim verecek?',
  last:{
   Warlock:'Borcumu ben ödeyeyim. Nazlı’yı eve ben götüreyim.',
   Warrior:'Bu kez kapıyı ben açarım.',
   Hunter:'Yolu ben bilirim. Son kez göstereyim.',
   Mage:'Satırı ben buldum; bedelini de ben öderim.',
   Paladin:'Ustamın bekleyişi bitsin.',
   Druid:'Köklerim yolu tutar.',
   Shaman:'O gece gelmeyen yağmuru şimdi getireyim.',
   Rogue:'Aradığım eli buldum. Şimdi kendiminkini vereyim.'
  },
  endBreak:'Çan kırıldı, geçitte ilk şafak söktü. Geçit açıldı; türkü yarım kaldı.',
  endFree:'{ad} kendi kapısına vardı; içeriden biri onu adıyla çağırdı. Yüzünü tanıdı, birlikte yaşadıkları en güzel günü hatırlayamadı.',
  epilog:['Kurtarılan seslerden biri, o gece yarım kalan türküyü tamamladı. O ses, kızım Ilgın’ın sesiydi.','Bu boyu artık doğru anlattım.'],
  given:'Anısını seslere verdi. Kapısını buldu; o günü bulamadı.',
  titleBreak:'Geçit açıldı',titleFree:'Sesler eve döndü'
 },
 clues:{forest:'Aynı kül işareti… bu ormandaki her kapıda.',tower:'Yanık bir el izi. Avucun ortasında aynı kül işareti var.'},
 openDone:'Bu boyu artık doğru anlatıyorum. Dinle: dört yiğit Kül Geçidi’ne vardı.'
};
// İngilizce: aynı yapı. Adlar dil.js'teki sözlükle uyumlu.
const HIKAYE_EN={
 ozan:{
  open:{
   none:'I have told this tale many times, and never told it right. Listen: four heroes came to the Ash Pass.',
   forest:'Let me tell it true this time: the bell rang not at dawn, but under the stars. Four heroes came again to the Ash Pass.',
   tower:'The warden in the Tower was no enemy; know that too. Four heroes came again to the Ash Pass.',
   bell:'The Echo only wanted to go home, now I know. Four heroes came one last time to the Ash Pass.'
  },
  act:{
   2:'The forest fell behind, but the ash kept following. In the Broken Tower, a warden still guarded the same door.',
   3:'The bell no longer hummed. Someone inside it was weeping.'
  },
  fix:{
   forest:'No… that is not how it went. The bell had not rung at dawn.',
   tower:'No… that is not how it went. The warden never meant to fight them; he meant to tell them something.',
   bell:'No… that is not how it went. The Echo was no enemy; it wanted to go home.'
  },
  again:'No… wrong again. From the beginning.'
 },
 events:{
  altar:'An altar, its embers still smoking. A prayer written in blood repeats the name of a village.',
  caravan:'An overturned caravan; someone groans between the carts. “The bell called us… we were going home.”',
  well:'Something glows red at the bottom of the well. An ember from a hearth that never went out.',
  totem:'A mossy totem whispers. The names it counts are villages that no longer exist.',
  hunter:'A hunter out of arrows offers you a flask. “The bell rang, and then everything turned to ash.”',
  hunterClue:'A hunter out of arrows mutters as he offers his flask. “It was not dawn; the stars were still above us when the bell rang.”',
  storm:'The sky goes dark and ash falls like snow. Every flake was once a home.',
  smith:'An old master strikes his anvil on ember stone. “I cast that bell, so it would open the way for whoever spoke a name.”',
  chime:'The wind carries the toll of the Ember Bell. There is a name inside the sound; your ears ring.'
 },
 foes:{
  root:{start:'Turn back. The bell wants names; it will speak yours too.',fall:'Do not break it. Silence it.'},
  bell:{start:'Speak a name. Give us a home.',heavy:'Home… home…'},
  ash:{fall:'Do not close the road.'}
 },
 record:'A record on the wall: “I rang it to save my village. I thought they would make it before the fire.”',
 heroes:{
  Warlock:{debt:'There is a burn scar on her palm.',parts:['I know this ash.','This handprint… it fits my palm exactly.','I rang it to save my village. I thought they would make it before the fire.']},
  Warrior:{debt:'He carries a broken key and shows it to no one.',parts:['Do not ask about the key. It is broken.','I shut the gate that night. I knew who was left outside.']},
  Hunter:{debt:'She was the one guiding the caravan that night.',parts:['This arrow mark is mine. I left it here that night.','My mark points to where the fire came from. I chose the shortcut.']},
  Mage:{debt:'He carries his grandfather’s casting record; one line is scratched out.',parts:['A line is scratched out of my grandfather’s record. The line about this bell.','Here is the whole line: to free the voices, someone living must give them a memory that leads home.']},
  Paladin:{debt:'Apprentice to the last warden of the Broken Tower.',parts:[null,'Master… it falls to me to stop you.']},
  Druid:{debt:'Still hears the village beneath its roots.',parts:['Under the roots, a village is still talking.']},
  Shaman:{debt:'Could not call the rain that night.',parts:['I could not call the rain that night. This time I will.']},
  Rogue:{debt:'Hunts the hand that first rang the bell.',parts:[null,'The hand that first rang the bell touched this wall.']}
 },
 pair:{Rogue:'This print is yours, isn’t it?',Warlock:'I know.'},
 final:{
  silence:'The bell fell silent. From within the hum, a single human voice rose.',
  voices:{Warlock:'“Nazlı… is that you?”',Warrior:'“You never opened the gate. Open it now.”',Hunter:'“We followed your trail, scout.”'},
  voiceNone:'“Home… take us home.”',
  line:'The line from the casting record: to free the voices, someone living must give them a memory that leads home.',
  lineMage:'My grandfather’s line ends here: someone living must give them a memory that leads home.',
  break:['Break the bell','The pass opens and new villages are saved. The voices inside fade out.'],
  free:['Free the voices','A hero gives the voices their most precious memory of home as a road.'],
  pick:'Who will give their memory?',
  last:{
   Warlock:'Let me pay my debt. Let me take Nazlı home.',
   Warrior:'This time I will open the gate.',
   Hunter:'I know the road. Let me show it one last time.',
   Mage:'I found the line; I will pay its price.',
   Paladin:'Let my master’s vigil end.',
   Druid:'My roots will hold the road.',
   Shaman:'Let me bring the rain that never came that night.',
   Rogue:'I found the hand I was hunting. Now let me give my own.'
  },
  endBreak:'The bell broke, and the first dawn rose over the pass. The pass was open; the song stayed unfinished.',
  endFree:'{ad} reached their own door; someone inside called their name. They knew the face, but could not remember the best day they had shared.',
  epilog:['One of the freed voices finished the song left unfinished that night. That voice was my daughter Ilgın’s.','Now I have told this tale right.'],
  given:'Gave their memory to the voices. Found the door; never found that day.',
  titleBreak:'The pass is open',titleFree:'The voices went home'
 },
 clues:{forest:'The same ash mark… on every door in this forest.',tower:'A burned handprint. In the middle of the palm, the same ash mark.'},
 openDone:'Now I tell this tale right. Listen: four heroes came to the Ash Pass.'
};
const HIKAYE=(typeof LANG!=='undefined'&&LANG==='en')?HIKAYE_EN:HIKAYE_TR;
// Görünen kahraman adı (İngilizcede dil.js çevirir).
const heroName=id=>typeof trText==='function'?trText(C[id][0]):C[id][0];
function boyNew(){return {v:1,clue:{},parts:{},pieces:{},given:{},ends:{}};}
function boyFix(b){if(!b||b.v!==1)return boyNew();const n=boyNew();for(const k in b)n[k]=b[k]&&typeof b[k]==='object'?Object.assign({},b[k]):b[k];return Object.assign(boyNew(),n);}
const BOY_PLACES=['forest','tower','bell'];
function boyPlace(step){return step>=3?'bell':step===2?'tower':'forest';}
function ozanOpening(b){if(b.epilog)return HIKAYE.openDone;const top=[...BOY_PLACES].reverse().find(p=>b.clue[p]);return HIKAYE.ozan.open[top||'none'];}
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
function heroLore(b,id){const h=HIKAYE.heroes[id];return {debt:b.given[id]?HIKAYE.final.given:h.debt,parts:h.parts.filter(Boolean).slice(0,b.parts[id]||0),total:h.parts.filter(Boolean).length};}
// Ozan seslendirmesi: metin → ses anahtarı (src/ses/<anahtar>.mp3).
const VOICE_GROUPS={g1:['open_none','open_forest','open_tower','open_bell','open_done','act2','act3'],g2:['fix_forest','fix_tower','fix_bell','again','silence','end_break','epilog1','epilog2'],g3:['free_Warrior','free_Hunter','free_Warlock','free_Mage','free_Shaman','free_Paladin','free_Druid','free_Rogue']};
function voiceKey(text){
 const o=HIKAYE.ozan,f=HIKAYE.final,m={open_none:o.open.none,open_forest:o.open.forest,open_tower:o.open.tower,open_bell:o.open.bell,open_done:HIKAYE.openDone,act2:o.act[2],act3:o.act[3],fix_forest:o.fix.forest,fix_tower:o.fix.tower,fix_bell:o.fix.bell,again:o.again,silence:f.silence,end_break:f.endBreak,epilog1:f.epilog[0],epilog2:f.epilog[1]};
 for(const k in m)if(m[k]===text)return k;
 for(const id in HIKAYE.heroes)if(f.endFree.replace('{ad}',heroName(id))===text)return 'free_'+id;
 return null;
}
const PIECES=['chime','tower','bell'];
function pieceCount(b){return PIECES.filter(k=>b.pieces[k]).length;}
// Parça ekler; yeni ise true döner.
function addPiece(b,k){if(!PIECES.includes(k)||b.pieces[k])return false;b.pieces[k]=true;return true;}
// Finalde duyulan sesler: kadrodaki kahramanlara seslenenler, yoksa genel ses.
function finalVoices(ids){const v=ids.filter(id=>HIKAYE.final.voices[id]).map(id=>[id,HIKAYE.final.voices[id]]);return v.length?v:[[null,HIKAYE.final.voiceNone]];}
// Sonu kaydeder; ozanın söyleyeceği metinleri sırayla döndürür.
function finishBoy(b,end,hero,name){
 b.ends[end]=true;b.last=end;const out=[];
 if(end==='break')out.push(HIKAYE.final.endBreak);
 else{b.given[hero]=true;out.push(HIKAYE.final.endFree.replace('{ad}',name));
  if(pieceCount(b)>=3&&!b.epilog){b.epilog=true;out.push(...HIKAYE.final.epilog);}}
 return out;
}

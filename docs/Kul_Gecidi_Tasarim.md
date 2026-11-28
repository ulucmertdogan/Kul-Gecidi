# Kül Geçidi

Dört kahraman seç, kül ormanından geç ve Kor Çanı’nı sustur. Tek oyunculu, çevrimdışı seferin tasarım hedefi 8–12 dakika. İki normal savaşın ardından rota ayrımı, elit savaş ve boss gelir. İlk üç zaferde iki ödül arasından seçim yapılır. Hasar sabittir. Değişkenlik kadro, hedef sırası, rota ve ödüllerden gelir.

| Kural | Uygulama |
|---|---|
| Sıra ve hedef | Kahramanlar istenen sırada, tur başına bir kez hareket eder. Yakın dövüş ön saftan yapılır ve düşmanın ön safı boşalana dek oraya ulaşır. Menzilli hamleler iki safa ulaşır. |
| Onay | Yetenek, hedef önizlemesi, ayrı onay. Her onayda sıra, eylem hakkı ve hedef tekrar doğrulanır. |
| Hasar | Kalkan hasarı önce emer. Sıfır can birimi düşürür. Geçersiz düşman hedefi yaşayan en öndeki kahramana döner ve günlüğe yazılır. |
| İlk tehdit | Taş Nöbetçi 14 hasarlık ilk vuruşu ilan eder. Yemin Duvarı 14 hasarı emer. Islat → Dondur → Kır niyeti iptal eder. |
| Etki sırası | Lanet düşman aşaması başında işler. Islak ve Donmuş düşman aşaması sonunda biter. Druid tikleri sonraki oyuncu turlarının başında işler. |
| Sinerjiler | Donmuş ağır niyeti ancak Kırma Hamlesi ile keser. İşaret, yeni lanete planlanmış iki tike ek bir anlık tik verir. Gerçek Druid iyileşmesi aktif Paladin kalkanına en fazla +3 ekler. Kalkan tavanı 18. |
| Sefer | Savaşlar arasında kalan can ve sefer bonusları taşınır. Her tur geçişi tek kayıt işlemiyle tamamlanır. Zafer ve yenilgi, gerçekleşen komboları listeler. |

## Sunum katmanı (3D sürüm)

| Konu | Uygulama |
|---|---|
| Mimari | `rules` betiği kuralların tek kaynağıdır, DOM'dan bağımsızdır ve test edilir. `scene` (Three.js) yalnızca durumu çizer. `ui` önce motoru çalıştırır, sonra kaydedilen olayları sahnede sırayla oynatır. Kayıt, oynatma başlamadan yapılır. |
| Okunurluk | Niyet kartı düşmanın üstündedir. Hedefe kadar zeminde iz akar: ağır saldırıda kırmızı, normal saldırıda soluk. Saldırı kahramanı düşürecekse "Ölümcül" uyarısı çıkar. Hedef seçilince can barında hasar önizlenir. |
| His | Atılma ve büyü pozları, darbe sarsıntısı, uçan sayılar. Kombolarda yavaşlama ve kamera yakınlaşması var, ağır vuruşta kamera hedefe kayar. |
| Ton | Kadroda sevimli/tıknaz (Druid, Mage, Shaman) ve sert/karanlık (Warrior, Warlock, Hunter) karakterler bir arada, Paladin kahramanca. Düşmanlarda da iki ton karışıktır. |
| Tempo | Normal hızda bir eylem yaklaşık 1,1 sn, kombo 2,4 sn, düşman aşaması yaklaşık 2,4 sn. Hızlı modda 2,5 kat hızlı ve yavaşlama yok. |
| Menü | Açılış sineması, ardından Devam et / Yeni sefer (onaylı) / Ayarlar / Nasıl oynanır. Ayarlar: Ses, Hızlı, Hareketi azalt, İpuçlarını sıfırla. |

## Harita ve sefer içi gelişim (ozellik/harita-ve-yukseltmeler)

| Konu | Uygulama |
|---|---|
| Harita | 3 perde, 11 sıra. Seed ile üretilir; aynı seed aynı haritayı verir. Sabit düğümler: Taş Eşik (ilk savaş), yol ayrımı (Sisli Patika / Kor Köprüsü), Kırık Kule (elit), Son Ocak, Kor Çanı. Diğer sıralarda savaş, elit, olay, Ocak ve Tüccar karışık gelir. |
| Görünürlük | Tüm düğüm türleri baştan görünür. Düşman grubu ve olay adı yalnızca bir sonraki sırada açılır. Kor Çanı haritanın tepesinde hep görünür. |
| Ödül | Her zaferden sonra 3'ten 1 seçilir: yetenek yükseltmesi (her sınıfa 2, toplam 16), kalıntı (6) ya da Kül Merhemi (+12). Elitlerde iki kalıntı seçeneği çıkar. |
| Kor | Savaş +12, elit +25 (Kül Kesesi ile %50 fazla). Tüccar fiyatları: yükseltme 30, kalıntı 45, merhem 18. |
| Ocak | Dinlen: yaşayanlar +14 can, düşmüşler 10 canla kalkar. Güçlendir: iki yükseltmeden biri seçilir. |
| Olay | 8 kısa Türkçe olay, her birinde riskli ve güvenli bir seçim. Sonuç bantta gösterilir. |
| Rogue | Arka saf. Zehirli Hançer (6 hasar ve 3 tur × 3 Zehir), Gölgeden Vuruş (9; İşaretli ya da yarı canın altındaki hedefe iki kat). İşaretli hedefte "Gölge Avı" kombosu sayılır. |
| Yeni düşmanlar | Taş Böceği (8 kalkanla başlar), Kule Okçusu (arka safa, 3 turda bir ağır atış), Kor Elçisi (her tur en yaralı müttefikine +6). |
| Ölçek | Perde başına düşman canı ×1,2 / ×1,3 / ×1,4 ve normal hasar +1 / +2 / +3 (ağır saldırıda iki katı). İlk perde ve ilk savaş değişmez. |
| Paylaşım | Sonuç ekranında harita kodu, Paylaş düğmesi (`?seed=` bağlantısı) ve "Aynı haritayla yeniden". |

## Görsel ve müzik (ozellik/muzik-ve-gorsel)

| Konu | Uygulama |
|---|---|
| Netlik | Piksel oranı 2,5'e kadar, MSAA'lı görüntü hedefi. Kare hızı düşerse kalite kendiliğinden düşer: 1,5 → 1, en düşükte bloom, kontur ve gölge kapanır. |
| Işık | UnrealBloom ile kor, büyü, göz ve mangal ışıkları parlar. Gölge haritası 2048. |
| Doku | Taş, ahşap ve toprak için kodla üretilen renk ve kabartma dokuları. |
| Modeller | Karakterlerde kapsül uzuvlar, pürüzsüz gölgelendirme ve ters gövde kontur. Kor Çanı ve Taş Nöbetçi bilinçli olarak köşeli kaldı. Çevre low-poly. |
| Müzik | ElevenLabs ile üretilmiş, Anadolu çalgılı orkestra 5 parça: açılış (ney, bağlama, çan), keşif (ney, kanun, def), savaş (bağlama, davul), elit (kemençe, zurna, koro), boss (davul, kemençe, koro, çan). Hepsi 58,5 sn dikişsiz döngü. Ağır saldırı hazırlanırken savaş ve elit temalarının üstüne hafif düm-tek katmanı biner. Ses varsayılan açık, 🔊 ile susturulur; Ayarlar'da ayrı Müzik anahtarı var. |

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

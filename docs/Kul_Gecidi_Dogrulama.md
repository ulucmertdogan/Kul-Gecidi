# Kül Geçidi — 3D sürüm doğrulama raporu

## Açılış

`index.html` dosyasını tarayıcıda açın. Dosya tek parça ve 727 KB. Ağ, harici görsel, font, ses veya paket gerektirmez; Three.js r187 (MIT) dosyanın içine gömülüdür.

Akış şöyle ilerler:

1. Açılış sineması oynar: kamera kor kıvılcımları arasında Kor Çanı'na süzülür ve çan gonglanır. Dokunarak geçilebilir.
2. Ana menüde şu seçenekler var:
   - **Devam et:** yalnızca süren bir sefer varsa görünür, nerede kalındığını gösterir.
   - **Yeni sefer:** süren sefer varsa önce onay ister.
   - **Ayarlar**
   - **Nasıl oynanır**
3. Ardından kadro, savaşlar, yol ayrımı, Kırık Kule ve Kor Çanı gelir. Sonuç ekranında Ana menü ve Yeni sefer düğmeleri vardır.

Oyun sırasında üst çubuktaki ☰ ana menüye döner (sefer kayıtlı kalır), ⏩ Hızlı animasyonu açar.

GitHub Pages için `manifest.webmanifest` ve `ikon/` klasörü hazır. Ana ekrana eklendiğinde Kor Çanı ikonuyla tam ekran açılır.

## Sınıflar ve 14 yetenek

Kurallar motoruna dokunulmadı. Sayılar önceki sürümle aynıdır.

| Sınıf | Ton | Birinci yetenek | İkinci yetenek | Özel poz |
|---|---|---|---|---|
| Warrior | Sert | Siper Yemini · 16 kalkan | Kırma Hamlesi · 13 yakın, Donmuş'u tüketip ağır niyeti keser | Çekiçle atılıp vurma |
| Hunter | Sert | Karga İzi · 8 hasar, 2 aşama İşaret | Kök Kapanı · 9 hasar, normal saldırıyı durdurur | Yay germe, omzunda karga |
| Warlock | Sert | Damar Koru · 4 can karşılığında 20 hasar | İs Mührü · 2 × 5 Lanet, İşaretliyse anlık +5 | Havalanma, yörünge küresi |
| Mage | Sevimli | Dondur · 5 hasar, Islak ise Donmuş, değilse Soğumuş | Cam Yağmuru · 17 menzilli | İki kol yukarı, kristal fırtınası |
| Shaman | Sevimli | Çiy Çağrısı · 4 hasar ve Islak | Yankı Kazığı · ilk doğrudan vuruşa +6 | Asa kaldırma, bulut yağmuru hızlanır |
| Paladin | Kahramanca | Yemin Duvarı · 14 Paladin kalkanı, tavan 18 | Gün Işığı · 10 iyileştirme, Yanık temizler | Kule kalkanını kaldırma |
| Druid | Sevimli | Yosun Dikişi · iki tur başında en fazla 7 | Kabuk Postu · kendisine 12 kalkan ve 5 can | Yapraklar içinde dönme |

Düşmanlarda da iki ton var. İs Güvesi ve Bataklık Feneri sevimli-ürkütücü. Taş Nöbetçi, Köz Tazısı, Taş Kök, Kor Dokumacı ve Kül Yankısı sert. Kor Çanı boss olarak sert tondadır: yüzlü, zincirli, ağız kenarı damlayan bir çan. Ağır saldırı hazırlarken gövdesi geriye yaslanır, damarları ve çekirdeği nabız gibi parlar.

## Üç sinerji

| Sinerji | Sonuç | Sahnedeki karşılığı |
|---|---|---|
| Buz Kırığı | Islat → Dondur → Kır, ağır saldırıyı keser | Yavaşlama, kameranın hedefe yaklaşması, cam kırılma sesi, isim ve "14 hasar önlendi" bandı. Niyet kartı anında "✕ Saldırı iptal edildi" olur. |
| İs Yankısı | İşaretli hedefe yeni Lanet bir anlık tik verir, planlı iki tik korunur | Mor sayılar ve kombo bandı |
| Yosunlu Yemin | Druid tiki gerçekten iyileştirirse aktif Paladin kalkanına +3'e kadar ekler, tavan 18 | Yükselen yapraklar, yeşil sayı ve kombo bandı |

## İki kadronun sonuçları

**Node motoru, tekrarlanabilir senaryo**

| Kadro | Rota ve ödüller | Tur sayıları | Kalan canlar | Sonuç |
|---|---|---|---|---|
| Warrior, Paladin, Druid, Hunter | Sisli Patika · Kül Merhemi, Geçit Muskası, Kule Ocağı | 2, 3, 2, 5 | 33, 37, 38, 29 | Zafer |
| Hunter, Warlock, Mage, Shaman | Kor Köprüsü · Kor Bileği, Yağmur Sarnıcı, Kızıl Kehribar | 2, 2, 2, 3 | 0, 26, 23, 39 | Zafer, İs Yankısı ×3 |

**Chrome, 3D ve animasyonlar açık, arayüz düğmelerine tıklanarak, basit otomatik oyuncuyla**

| Kadro | Ekran | Tur sayıları | Kalan canlar | Sonuç |
|---|---|---|---|---|
| Önerilen (Shaman, Mage, Warrior, Paladin) | 390 px, normal hız | 3, 2, 2, 4 | 32, 36, 32, 34 | Zafer. 40 eylem, animasyon süresi yaklaşık 77 sn. |
| Warrior, Paladin, Druid, Hunter | 1366 px masaüstü | 3, 2, 2, 4 | 46, 31, 29, 30 | Zafer |
| Hunter, Warlock, Mage, Shaman | 390 px, Hızlı | 3, 3, 2, 4 | 3, 28, 8, 39 | Zafer, İs Yankısı ×4 |
| Önerilen, WebGL kapalı | 390 px | 3, 2, 2, 4 | 32, 36, 32, 34 | Zafer. 3D yerine düz zemin ve plakalarla oynanabilir. |

Tarayıcı koşularında sayfa hatası yok ve 390 px'te yatay taşma yok (her eylemden sonra ölçüldü).

## Doğrulama tablosu

| Kontrol | Yöntem | Sonuç |
|---|---|---|
| Buz zinciri 4 + 5 + 13 = 22, Taş Nöbetçi 20/42, ağır saldırı 0 | Node ve Chrome | Geçti. Chrome'da Warrior 46/46, kombo 2,4 sn. |
| Paladin 14 kalkan, "Kalkan 14 hasar emdi", can 46/46 | Node ve Chrome | Geçti, sahnede mavi "⛨ 14" ve altın rün kubbesi |
| Tek başına Donmuş ağır saldırıyı kesmez (14 hasar) | Node | Geçti |
| Lanet sınırları, yenileme ve JSON geri yükleme | Node | Geçti |
| Druid tavanları (17, 18, 18, 0, 0) | Node | Geçti |
| Çift hedef dokunuşu eylem yapmaz, çift onay tek kez işler | Node ve Chrome | Geçti. Onay ve oynatma süresince girdi kilitli. |
| Pas geçerek yenilgi, sonuç ekranında savaş girdisi kapalı | Node | Geçti |
| Oynatma katmanı motor sonuçlarını değiştirmez | Node (yeni) | Sarmalayıcılarla iki tam sefer birebir aynı, 185 olay |
| Tek dosya, dış bağlantı yok, 1 MB altı | Node (yeni) | 727 KB |
| Devam et, Yeni sefer onayı, Ayarlar, Nasıl oynanır | Chrome ekran görüntüsü | Görüldü (`ekran/01`, açılış) |
| Kadro, ilk savaş, önizleme, kombo, kalkan, boss, ödül, sonuç | Chrome, 390 × 844 | `ekran/02–09` |
| Savaş ve boss, masaüstü | Chrome, 1366 × 800 | `ekran/10–11` |

## Bu sürümdeki görsel ve oynanış katmanı

- **Dört bölge, her biri üç derinlik katmanlı:** uzak silüetler, savaş zemini, ön plan kayaları.
  - Taş Eşik: gün batımı ve taş geçit
  - Kül Ormanı: düşen kül ve yanık ağaçlar
  - Kırık Kule: mor alacakaranlık ve mangallar
  - Kor Çanı: kor kıvılcımları ve obsidyen sivriler
- **Niyet okunurluğu:** Düşman kartında hedef ve hasar yazar. Ağır saldırı kırmızı "⚠ AĞIR" olarak görünür. Hedefe kadar zeminde noktalı bir iz akar, ağır saldırıda iz kırmızı ve belirgindir. Saldırı kahramanı düşürecekse kartta "☠ ÖLÜMCÜL" çıkar.
- **Önizleme:** Hedef seçilince can barında gelecek hasar çizgili olarak görünür, "42 → 26" gibi. İyileşme yeşil önizlenir.
- **Dört efekt dili:**
  - Vuruş: kıvılcım, beyaz parlama ve kırmızı sayı
  - Kalkan: altıgen rün kubbesi ve mavi ⛨ sayı
  - İyileşme: yükselen yapraklar ve yeşil sayı
  - Kombo: yavaşlama, kamera yakınlaşması ve isimli sonuç bandı
- **Sıralı düşman aşaması:** Önce Lanet tikleri gelir. Sonra her düşman sırayla saldırır: ön saftakiler atılır, arka saftakiler mermi fırlatır. Ardından Yanık ve iyileşme tikleri gelir. Can barı vuruş anında düşer.
- **Ses:** Kod içinde sentezlenir: vuruş, ağır vuruş, kalkan, iyileşme, kombo, iptal, çan gongu, zafer, yenilgi ve bölgeye göre ortam uğultusu. Varsayılan kapalıdır, Ayarlar'dan açılır.
- **Erişilebilirlik ve performans:**
  - "Hareketi azalt" ayarı ve sistemin prefers-reduced-motion tercihi desteklenir.
  - Dokunma alanları en az 44 px, iPhone çentiği için güvenli alan boşluğu var.
  - Kare hızı düşerse çözünürlük ve gölgeler kendiliğinden azalır.
- **Eylemden sonra sıradaki hazır kahraman kendiliğinden seçilir.**

## Ortam

- **Motor testi:** Node.js, `node Kul_Gecidi_Test.cjs`
- **Tarayıcı:** Google Chrome for Testing 153, headless, WebGL SwiftShader (yazılımsal), 390 × 844 portre (DPR 2) ve 1366 × 800. Test betiği `Kul_Gecidi_Tarayici_Test.py` (Playwright).
- **Kontrol edilmeyenler:** Fiziksel iPhone Safari, gerçek GPU performansı, iOS'ta ses ve titreşim davranışı, ana ekrana ekleme.

## Sınırlamalar

- **İlk oyuncu süresi ölçülmedi.** 8–12 dakika tasarım hedefidir. Otomatik oyuncuyla normal hızda yalnızca animasyon süresi yaklaşık 77 sn ölçüldü. Bu, okuma ve düşünme süresini içermez.
- **Pumpz A.Ş. ile yan yana görsel karşılaştırma yapılmadı.** Kalite, şartnamedeki somut ölçütlerle değerlendirildi: üç derinlik katmanı, bölgeye özgü ışık, silüet ayrımı, efekt dili ve mobil hiyerarşi. Pumpz'u geçtiği iddiası doğrulanmamıştır.
- **Ekran görüntüleri yazılımsal grafikle alındı.** Gerçek cihazda ışık ve gölgeler farklı görünebilir. Eski iPhone'larda kare hızı ölçülmedi.
- **Modeller kodla üretilmiş low-poly geometriler.** Hazır asset ya da iskelet animasyonu kullanılmadı.

## Gözleme dayanan sonraki üç adım

1. **Gerçek iPhone'da kare hızı ve dokunma ölçümü.** Özellikle Kor Çanı sahnesinde nokta ışıklar ve gölgeler en ağır yük. Uyarlanır kalite tetikleniyor mu, bakılmalı.
2. **İlk kez oynayan birkaç kişiyle süre ve kararsızlık gözlemi.** Önizleme ve ölümcül uyarısının hedef → Onayla arasındaki duraksamayı kısaltıp kısaltmadığı ve Buz Kırığı'nın ipucusuz keşfedilip keşfedilmediği gözlenmeli.
3. **Agresif ekip boss'ta kırılgan.** Tarayıcı koşusunda Hunter 3, Mage 8 canla bitirdi; Node senaryosunda Hunter düştü. Ağır vuruşa karşı Warlock ve Mage için ek bir savunma aracı veya ödül seçeneği denenmeli.


## Harita sürümü (ozellik/harita-ve-yukseltmeler)

**Botla otomatik seferler (Node, 20 seed, `npm test`):**

| Kadro | Zafer |
|---|---|
| Warrior · Paladin · Druid · Hunter | 20/20 |
| Hunter · Warlock · Mage · Shaman | 13/20 |
| Shaman · Mage · Warrior · Paladin | 20/20 |
| Rogue · Hunter · Warrior · Paladin | 20/20 |

Test, şartnamedeki iki kadronun 20 seed içinde en az 10 zafer almasını şart koşar. Bot basit bir oyuncudur; insan oyuncunun oranı farklı olabilir. Paladin içeren ekipler bilinçli olarak rahattır; zorluk kademeleri (Kor Seviyesi) ayrı bir dalda planlanmıştır.

**Chrome, 390 px, 3D ve animasyonlar açık, arayüze tıklanarak tam haritalı sefer:**

| Kadro | Savaş | Eylem | Sonuç |
|---|---|---|---|
| Shaman · Mage · Warrior · Paladin | 5 | 65 | Zafer |
| Rogue · Hunter · Warrior · Paladin | 6 | 84 | Zafer |
| Rogue · Warlock · Druid · Paladin | 7 | 116 | Zafer |
| Warrior · Paladin · Druid · Hunter | 5 | 56 | Zafer |
| Hunter · Warlock · Mage · Shaman | 6 | 76 | Zafer, İs Yankısı ×6, iki kahraman düştü |

Bu koşuların hiçbirinde sayfa hatası ya da 390 px'te yatay taşma olmadı. İlk savaşın iki 14 hasar çözümü, üç kombo sınırı, kayıt ve geri yükleme testleri değişmeden geçiyor. Kayıt anahtarı `kul-gecidi-2` oldu. Eski sürümde yarım kalan bir sefer varsa menüde bildirilir ve yeni sefer başlar.

**İlk oyuncu süresi ölçülmedi.** Haritalı sefer için tasarım hedefi yaklaşık 15 dakikadır.

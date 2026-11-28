# Kül Geçidi — Claude için çalışma kuralları

Türkçe, mobil öncelikli, sıra tabanlı taktik roguelite. Three.js ile 3D, tek dosya olarak yayınlanır.
Canlı adres: https://ulucmertdogan.github.io/Kul-Gecidi/ (GitHub Pages, `main` dalının kökündeki `index.html`).

## Yapı

| Yol | Ne |
|---|---|
| `src/rules.js` | Savaş motoru ve veri (sınıflar, düşmanlar, ödüller). DOM'dan bağımsız. Testlerin okuduğu tek kaynak. |
| `src/scene.js` | 3D sahne: bölgeler, modeller, pozlar, efektler, kamera. Yalnızca durumu çizer, kural içermez. |
| `src/ui.js` | Menü, paneller, oynatma katmanı (motoru çalıştırır, olayları sahnede sırayla oynatır), ses. |
| `src/style.css` | Arayüz stili, 390 px portre öncelikli. |
| `src/vendor/three.min.js` | Kırpılmış three.js r187 + bloom için post-processing (`npm run three` ile yeniden üretilir). |
| `src/music/` | ElevenLabs ile üretilmiş 5 parça: `acilis` (menü), `kesif` (harita/olay/Ocak/Tüccar/kadro), `savas` (normal savaş), `elit` (elit ve Kırık Kule), `boss` (Kor Çanı). Dikişsiz döngü, 56 kbps mono, derlemede base64 gömülür. Ağır saldırı hazırlığında üstüne `ui.js`'teki kod müziğinden düm-tek katmanı biner; parça yoksa Hicaz makamında kod müziği çalar. Döngü üretimi: 1,5 sn çapraz geçiş + loudnorm −18 LUFS. |
| `src/hikaye.js` | Hikâye metinleri (ozan, olaylar, replikler, final) ve hikâye ilerlemesi (`kul-gecidi-boy-1`). Kurala dokunmaz. Bkz. `docs/Kul_Gecidi_Hikaye.md`. |
| `src/ses/` | Ozanın sesi: ElevenLabs Kaan, eleven_multilingual_v2. Satır başına bir mp3 (32 kbps mono), derlemede `KG_VOICE` olarak gömülür. |
| `build.cjs` | `src/` içinden kökteki `index.html` dosyasını üretir. **index.html elle düzenlenmez.** |
| `tests/motor.test.cjs` | Motor testleri + oynatma katmanının motoru değiştirmediği testi. |
| `tests/tarayici_test.py` | Playwright + Chrome ile tam sefer (390 px). |
| `docs/` | Şartname, tasarım, doğrulama raporu, ekran görüntüleri. |

## Her değişiklikte

1. Kaynağı `src/` altında değiştir, sonra `npm test` çalıştır. Bu komut derleme yapar ve motor testlerini koşturur.
2. Oynanış veya arayüz değiştiyse `npm run test:tarayici` çalıştır. 390 px'te yatay taşma ve sayfa hatası olmamalı.
3. Derlenmiş `index.html` dosyasını kaynakla birlikte commit et, çünkü Pages bu dosyayı yayınlar.

## Değişmez kurallar

- `docs/Kul_Gecidi_Claude_Prompt.md` içindeki kesin savaş kuralları korunur:
  - İlk savaşın 14 hasarlık iki çözümü
  - Üç kombonun sınırları
  - Kayıt ve geri yükleme
  - İki kadroyla (Warrior/Paladin/Druid/Hunter ve Hunter/Warlock/Mage/Shaman) seferin tamamlanabilirliği
- Kural değişikliği yalnızca `src/rules.js` içinde yapılır ve testi aynı commit'te güncellenir.
- Tek dosya, çevrimdışı çalışır. Dış CDN, font veya görsel bağlantısı eklenmez. Dosya 5 MB altında kalır (test denetler).
- Ses ve müzik varsayılan açıktır (iOS için ilk dokunuşta başlar); üst çubuktaki ve açılıştaki 🔊 düğmesi tek dokunuşla susturur.
- Arayüz metinleri Türkçedir. Dokunma alanları en az 44 × 44 px. `prefers-reduced-motion` ve "Hareketi azalt" ayarı desteklenir.
- Oyuncunun gördüğü sınıf adları Türkçe unvanlardır (`C[id][0]`: Kara Kalkan, Şafak Muhafızı, Kök Bekçisi, Diken İzci, Kül Dokuyan, Kırağı Yazarı, Yağmur Çağıran, Kül Gölgesi). İç kimlikler (`Warrior` vb.) kod ve testler içindir, arayüzde gösterilmez.
- three.js MIT lisans metni Ayarlar → Hakkında ve lisanslar ekranında durur; kaldırılmaz.
- Karakter tonu karışıktır: sevimli/tıknaz ve sert/karanlık bir arada. Tek tipe indirgenmez.
- Kayıt anahtarları (`kul-gecidi-2`, `kul-gecidi-ipucu-1`, `kul-gecidi-ayar`, `kul-gecidi-boy-1`) değişirse eski kayıtlar için geçiş ya da bildirim yazılır.
- Hasar her zaman öngörülebilirdir. Rastgelelik yalnızca harita, olay ve ödüllerde, `s.rng` üzerinden (seed'li) kullanılır; `Math.random` motorda yalnızca yeni seed üretmek için çağrılır.
- Dengeyi değiştiren her commit, `npm test` çıktısındaki 20 seed kazanma oranlarını commit mesajında belirtir.

## Çalışma biçimi

- Kullanıcı, işi aşama aşama ilerletmeyi sever. Uygulamadan önce tasarım sorularını sor, her aşamadan sonra 390 px ekran görüntüsüyle onay al.
- Bakış açısı: 15–20 yıllık deneyime sahip bir oyun tasarımcısı. Okunurluk, oyun hissi, tempo ve tekrar oynanabilirlik ön planda.
- Özellikler ayrı dallarda (`ozellik/...`) geliştirilir ve PR ile `main`'e alınır.
- Bu repo bağımsızdır. Pumpz (Pompa-Oyun) reposuna dokunulmaz.

## Yol haritası

- `ozellik/kor-seviyesi`: Ascension tarzı zorluk kademeleri (Paladin'li ekipler fazla rahat).
- Kalıcı ilerleme ("Kor Mirası"), Günün Geçidi (günlük seed).

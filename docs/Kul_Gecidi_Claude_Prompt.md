# Claude için tek parça üretim promptu — Kül Geçidi

Sen kıdemli oyun tasarımcısı, piksel sanat yönetmeni, frontend oyun geliştiricisi ve QA sorumlususun. Kül Geçidi’ni Türkçe, mobil öncelikli, çevrimdışı oynanabilen sıra tabanlı bir taktik roguelite olarak tasarla, geliştir, dengele ve doğrula. Bir sayfayı geçmeyen tasarım özeti ve kural tablosuyla başla. Sonra onay beklemeden tam oynanabilir sürümü bitir. Ekli prototip varsa kuralları ve çalışan akışı oradan doğrula, görselleri daha ileri taşı. Dosya yoksa aşağıdaki şartname tek başına yeterlidir. Çelişki halinde bu promptun kesin savaş kuralları geçerlidir.

## Oyuncu deneyimi ve sefer

- İlk açılış doğrudan sınıf seçimi. Yedi sınıf kartında rol, saf ve iki yetenek kısa açıklamayla görülsün. Dört farklı sınıf seçilir. Önerilen ekip her zaman Shaman, Mage, Warrior ve Paladin. Warrior ve Paladin önde, diğer ikisi arkada. Warrior seçilen her ekipte önde. Savaş sırasında saf değişimi gerekmez.
- Sefer sırasıyla Taş Eşik ve Kül Ormanı adlı iki normal savaş, iki risk/ödül seçeneği olan yol ayrımı, Kırık Kule’de elit ve Kor Çanı boss’undan oluşur. Sisli Patika +8 can ve daha zayıf tek elit verir. Kor Köprüsü ek düşman karşılığında doğrudan vuruşlara sefer boyunca +3 verir. Her ilk üç zaferden sonra iki ödülden biri seçilir. Havuzda grup iyileşmesi, vuruş gücü, savaş başı kalkan ve Lanet/İşaret hasarı gibi seçenekler olsun. Sefer boyunca aktif bonusları açıkça göster.
- Zafer ve yenilgide Yeni sefer, kazanılan savaş sayısı ve tetiklenen komboların adetleri gösterilsin. Hasar öngörülebilir olsun. Çeşitlilik kadro, öncelik, yol ve ödüllerden gelsin. Boss ağır saldırısı önceden ilan edilsin. Keserek, savunarak veya saldırı gerçekleşmeden boss’u indirerek karşılanabilsin. Herhangi bir sınıfı zorunlu kılma.

## Savaş kuralı ve arayüz

- Izgara yok. Canlı kahramanlar istenen sırada, her tur birer eylem yapar. İki özgün yetenek ve daima bir temel saldırı vardır. Bekleme sürelerini açık göster. Yakın dövüş sadece yaşayan ön saf kahramanından yapılır. Ön safta yaşayan düşman varken sadece orayı, boşalınca arka safı hedefler. Menzilli hasar ve durumlar iki safa ulaşır. Destek becerileri canlı müttefikleri ya da kurala göre yalnızca kendisini hedefler. Arka saf, ön saftaki herkes düşünce menzilli ve destek eylemlerine devam edebilir.
- Düşman niyeti tur başında hedefi, hasarı ve ağır saldırı göstergesini içerir. Geçersiz hedefte yeni hedefi deterministik seç, gerçek hedefi ve etkiyi görünür bildir. Kalkanlar önce hasarı emer. Can sıfırsa birim düşer, eylem yapamaz. Son düşman veya son kahraman düşer düşmez yeni savaş girdisini kapat.
- Yetenek → geçerli hedefi vurgula → hedef dokunuşunda sayısal önizleme → ayrı Onayla düğmesi. Önizleme, can hasarı veya iyileşme, kalkan ve oluşacak/tüketilecek durumları söyler. Onaya dek hedef değişebilir ve Geri çalışır. İki hedef dokunuşu eylem yapmaz. İlk geçerli onay düğmeyi kilitler. Aynı hamle kimliği tekrar harcanamaz. Uygulamadan hemen önce aşama, yaşayan kahraman, eylem hakkı, bekleme ve geçerli hedef yeniden kontrol edilir.
- Oyuncu tur bitirir. Düşman aşaması başında Lanet tikleri, ardından yaşayan düşmanların eylemleri işlenir. Islak ve Donmuş tüketilmediyse uygulandıkları turun düşman aşaması sonunda silinir. Druid tikleri uygulamayı izleyen oyuncu turlarının başında, eylemlerden önce işlenir. Kalan tikleri, durumları, aşamayı ve işlenen hamleleri tek tutarlı kayıt olarak sakla. Yenileme, aynı tiki iki kez uygulamasın veya sıradaki tiki atlamasın.

## Sınıflar ve başlangıç dengesi

| Sınıf | İlk yetenek | İkinci yetenek |
|---|---|---|
| Warrior | Siper Yemini · hedef müttefike 16 kalkan | Kırma Hamlesi · 13 yakın hasar, Donmuş tüketimi ve ağır niyet kesme |
| Hunter | Karga İzi · 8 hasar, 2 düşman aşaması İşaret | Kök Kapanı · 9 hasar, normal niyeti engeller |
| Warlock | Damar Koru · 4 kendi canı ile 20 hasar, en az 5 can gerekir | İs Mührü · 2 × 5 Lanet, İşaret ile ekstra tik |
| Mage | Dondur · 5 hasar, Islak hedefi Dondurur, diğer hedefi Soğutur ve normal vuruşunu 3 azaltır | Cam Yağmuru · 17 menzilli hasar |
| Shaman | Çiy Çağrısı · 4 hasar, Islak | Yankı Kazığı · müttefikin bu turdaki ilk doğrudan vuruşuna +6 |
| Paladin | Yemin Duvarı · 14 Paladin kalkanı | Gün Işığı · 10 cana kadar iyileştirme, Yanık temizleme |
| Druid | Yosun Dikişi · sonraki iki oyuncu turunda en fazla 7 can/tik | Kabuk Postu · kendisine 12 kalkan, 5 cana kadar iyileştirme ve görünür kabuk biçimi |

## Üç değişmez sinerji ve sabit ilk savaş

1. **Buz Kırığı.** Islak → Dondur aynı hedefte Islak’ı tüketir. Kırma Hamlesi Donmuş’u tüketir ve varsa o tur hazırlanmış ağır niyeti keser. Donmuş tek başına ağır niyeti kesmez. Hedef ayaktayken kart hemen “Saldırı iptal edildi” olur ve düşman aşaması sonuna dek görünür. İlk Taş Nöbetçi ön safta, örneğin 42 can. İlk turda önerilen ekipte Warrior’a 14 hasar hazırlar ve bu düşman aşamasının ilk vuruşudur. Üç beceri açılışta hazır bulunur. Zincir 22 hasar verir, düşman 20 canda kalır ve ağır saldırı 0 hasar verir.
2. **İs Yankısı.** İşaretli hedefe her yeni Lanet uygulamasında bir normal tik kadar anlık hasar bir kez işlenir. Bu, planlı iki tike eklenir. Sonradan İşaret eklemek anlık hasar yaratmaz. Yenilenen Lanet eski tik planını değiştirir ve kendi anlık koşulunu bir kez değerlendirir.
3. **Yosunlu Yemin.** Druid tiki gerçekten can verirse ve aktif Paladin kalkanı varsa +3’e kadar kalkan ekler. Mutlak Paladin kalkan tavanı 18’dir. 17 → 18, 18 → 18, tam can → artış 0 ve tükenmiş kalkan → artış 0. İyileşme normal işler. Kalkan başına ayrı +6 sınırı yoktur.

Aynı ilk karşılaşma ayrı kalkan denemesinde, Paladin ilan edilen hedefe 14 kalkan verir. Ağır vuruştan önce bu kalkanı tüketen başka olay yoktur. Vuruş gerçekleşir, kalkanın tamamı gider, hedefin canı sabit kalır ve “Kalkan 14 hasar emdi” yazılır. İlk savaş iki çözüm olmadan da kazanılabilir.

İlk savaşın ilk turunda başlangıç kadrosuna bak. Zincirin üç sınıfı ve Paladin varsa “Saldırıyı kesmek için Islat → Dondur → Kır zincirini deneyebilir veya hedefi kalkanla koruyabilirsin.” göster. Yalnızca zincir mümkünse zinciri, yalnızca Paladin varsa kalkanı açıkla. İkisi de yoksa niyet kartındaki hedef ve tahmini hasarın nasıl okunacağını anlat. Elle kurulan kadro için kural aynıdır. Bir ilk kullanım ipucunu gördüğünü yerel olarak kaydet. Kombo anında adı ve sayısal sonucu göster.

## Sanat yönetimi — görsel hedef Pumpz A.Ş.’nin üzerinde

Pumpz A.Ş. benim görsel kalite kıstasım. Referans adresi https://ulucmertdogan.github.io/Pompa-Oyun/ . Erişebiliyorsan ekli ekran görüntüleri veya yayınla yan yana incele. Karşılaştırmayı sahne derinliği, çizim ayrıntısı, animasyon okunabilirliği ve mobil görsel hiyerarşi üzerinden yap. Erişimin yoksa aşağıdaki somut ölçütleri kullan ve karşılaştırmayı doğrulanmamış olarak belirt. Dünyayı, karakterleri, yaratıkları, sesleri ve arayüzü özgün üret. World of Warcraft sınıf isimleri yalnızca fantastik rol arketiplerini belirtir.

- Köz, taş ve orman yeşili ana palet. Dört bölgenin her biri kendi arka planına, ışık sıcaklığına ve çevre unsuruna sahip olsun. Sahneyi uzak silüetler, savaş zemini ve ön plan detayları olarak en az üç derinlik katmanında kur. Sahneye gömülü niyet okunurluğu, ağır saldırı işareti ve net can göstergeleri.
- Her sınıfa özgün, renk ayrımından bağımsız tanınan silüet ve en az bir özel poz/animasyon ver. Ön ve arka saf hem sahnede hem kartta anlaşılır olsun. Taş Nöbetçi, İs Güvesi, elit ve boss’un silüetleri farklı olsun. Kor Çanı’nın ağır hazırlığı gövde ışığı, gölge ve belirgin bir niyet göstergesiyle hissedilsin.
- Dört ayrı efekt dili kur. Vuruşta kısa darbe ve hasar sayısı. Kalkanda rune çemberi ve emilen sayı. İyileşmede yükselen yapraklar ve kazanılan can. Komboda neden-sonuç görülebilsin, özellikle Taş Nöbetçi’nin niyet kartının kesmeye verdiği anlık tepki. Erişilebilir ses aç/kapat ve prefers-reduced-motion desteği ver.
- 390 px portrede öncelik niyet, can, hedef ve eylemlerde. Ayrıntıları açılır panelde göster. En az 44 × 44 CSS px dokunma alanı ve yatay taşmasız akış. Efektler düğmeleri ve niyetleri örtmesin. Dekoratif parıltı ve animasyonların okunabilirlikle çakıştığı yerlerde arayüzü koru. Kadro, ilk savaş, kombo ve boss ekranlarının 390 px ve masaüstü görüntülerini üretip incele.
- Önce seferi tamamlanabilir yap, sonra görsel ve işitsel katmanı tamamla. Görsel kaliteyi değerlendirmede tek bir ekranla yetinme. Kadro ekranı, savaş sahnesi, kombo anı ve boss silüetinin her biri kalite eşiğini karşılasın.

## Teknik teslim ve ölçüm

- Bağımsız index.html ve açılabilir önizleme teslim et. Dış bağlantıya bağımlı olmayan sanat ve ses varlıkları kullan. Sınıflar, yetenekler, düşman niyetleri, ödüller ve durum değerleri veri olarak tanımlansın. Savaş motoru DOM’dan bağımsız test edilebilsin. Aktif sefer ve ipuçları yerel saklansın. Yeni sefer önceki sefer durumunu temizlesin.
- Oyunu iki kadroyla baştan sona doğrula. Savunma ekibi Warrior, Paladin, Druid ve Hunter. Agresif ekip Hunter, Warlock, Mage ve Shaman. Yol, ödüller, savaş tur sayıları, kalan canlar, boss tepkisi ve sefer sonucunu kaydet.
- İlk tehdit için aynı başlangıçtan kombo ve kalkan denemeleri yap. Zafer, yenilgi, ödül, kayıt ve geri yükleme, tiklerin yeniden uygulanmaması, çift hedef dokunuşu, çift onay, kapanan savaş girdisi ve üç sinerjinin yukarıdaki sınırları için tekrarlanabilir testler ekle.
- 390 px portrede kadro, savaş, önizleme, Onayla, ödül ve sonuç ekranını test et. Ortamı tam yaz. Gerçek iPhone Safari test edilemediyse kullanılan tarayıcı ve görünümle birlikte belirt.
- İlk kez oynayan bir kişiyle süre ölçebiliyorsan kadro seçiminden sonuç ekranına kadar ölç. Okuma, düşünme, hedef ve ödül seçme süresi dahildir. Sonucu ve süreyi birlikte raporla. Otomatik test ve geliştirici süresini ayrı tut. İlk kez oynayan kişiyle ölçüm yoksa tam olarak “İlk oyuncu süresi ölçülmedi” yaz. 8–12 dakikayı tasarım hedefi olarak belirt.
- Teslimde açılış yolu, 7 sınıf ve 14 yetenek tablosu, 3 sinerji özeti, iki kadronun sonuçları, doğrulama tablosu, ortam, sınırlamalar ve gözleme dayanan en fazla üç sonraki geliştirme olsun. Çalışan oyunu bitir, test et, sorunları düzelt ve dosyaları teslim et.

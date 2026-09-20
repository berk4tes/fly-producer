# Kaynak karşılaştırması ve inceleme kapsamı

[Dizin](index.md) · [Araştırma yöntemi](arastirma-yontemi.md) · [Kararlar](kararlar.md)

**Sonuç:** ilk motor için Fly Lab'ın küçük alt ağı; canlı panel tasarımı için CyberFly'ın hesaplama/görsel ayrımı; anatomik görsel için Fly Brain Atlas ve Neuroglancer yararlı. FlySweeper tam ağ deneyi için daha sonraki aday. Tetris ve FlyGCL aynı tür biyolojik simülatörler değil.

## Paylaştığın 11 ana bağlantı

| Kaynak | Ne incelendi? | Projemize katkısı | Karar |
|---|---|---|---|
| [Neuroglancer belgesi — S01](sources/S01.md) | Görüntüleme ve Python kullanım anlatımı | Hazır anatomik sahneyi açma; ileride katman kontrolü | Başvuru ve açıklayıcı çekim |
| [Google Neuroglancer — S02](sources/S02.md) | README ve ilgili veri/Python bağlantıları | Büyük hacim, mesh ve iskelet görüntüleme | İlk MIDI motorunun bağımlılığı değil |
| [Eon embodied emulation — S03](sources/S03.md) | Teknik anlatım ve temel model referansları | Girdi, sinir modeli ve beden kontrolünün ayrı kurulması | Mimari ve bilimsel sınır |
| [Google sentetik nöronlar — S04](sources/S04.md) | Ana yazı ve MoGen proje tanıtımı | Beyin haritalama için sentetik morfoloji | Müzik motoruna ekleme |
| [Google FFN yazısı — S05](sources/S05.md) | Ana yazı ve araç rolleri | Mikroskop verisinden harita çıkarma aşamasını açıklar | Arka plan |
| [Google innovations — S06](sources/S06.md) | FFN, Neuroglancer, SegCLR ve veri kataloğu | Araştırmayı doğru araç ailesine yöneltir | Kaynak bulma dizini |
| [CyberFly / Spectacles — S07](sources/S07.md) | README, mimari/protokol, seçili motor ve bildirimler | Simülasyondan istemciye etkinlik aktarımı | Protokol fikri yararlı; gözlük gerekmiyor |
| [Fly Tetris — S08](sources/S08.md) | README ve motor kodu | Panel/sunum fikri | Gerçek connectome motoru olarak kullanma |
| [Fly Brain Atlas — S09](sources/S09.md) | README, veri kökeni ve sahne/veri düzeni | Ölçülmüş anatomiyi kaliteli gösterme | 3B kaynak adayı |
| [FlySweeper — S10](sources/S10.md) | README, WebGPU açıklaması ve seçili veri/görsel kodu | Gerçek MaleCNS hesaplaması, karşılaştırmalı deney fikri | Daha sonra tam ağ adayı |
| [FlyGCL — S11](sources/S11.md) | README, biyolojik deney açıklaması ve veri örnekleme kodu | Biyolojiden esinlenen öğrenme yaklaşımı | İlk simülatör değil |

Tablonun “müzik motoruna ekleme” gibi kararları bu proje için kapsam seçimidir; araştırmanın bilimsel değerine ilişkin olumsuz hüküm değildir.

## Kodda çıkan önemli ayrımlar

**Fly Tetris:** incelenen sürümün brain.mjs dosyası 128 hücreli sentetik devre kurduğunu açıkça söylüyor. Hareket hedefi dışarıdan geliyor. Dolayısıyla bu örnekteki hareketli nöron görünümü, ölçülmüş tüm sinek ağının Tetris'i keşfettiğinin kanıtı değil. [İncelenen motor kodu](https://github.com/SLuke115/fly-tetris/blob/b7dbcab684efb57b1b12d27eb3f442a1e092485a/brain.mjs).

**FlySweeper:** gerçek veri kullanımı, yardım olmadan oyunu öğrenmiş olmakla aynı şey değil. Yazarın raporunda eğitilmiş sistemin kullandığı özellikleri oyun mantığı yardımcısı hazırlıyor. Başarı tablosunu burada yeniden üretmedik. Bize yararlı olan, yardımcı olmadan/yardımla ve donmuş/eğitilmiş koşulları açıkça karşılaştırma yaklaşımı. [Proje ve sınırlar](sources/S10.md).

**FlyGCL:** biyolojik deneyde PN–KC bağlantıları gözlenen yoğunluk ve ağırlık dağılımından yeniden örnekleniyor. Bu, tek bir ölçülmüş specimen'ın bütün bağlantı grafiğini çalıştırmakla aynı işlem değil. Veri üretimi ayrımı [S11](sources/S11.md) kartında ve [incelenen dosya listesinde](kod-inceleme-kapsami.md) bulunur.

**CyberFly:** model hesaplamasını ekrandan ayırması bizim uygulamaya uygun bir fikir. Koddaki Gemini iç sesi yorum katmanıdır; sineğin ölçülmüş düşüncelerinin çevirisi değildir. Metal motoru seçilirse Apple Silicon Mac gerçek bir teknik avantaj sunabilir. İlk küçük devre için Windows kararını değiştirecek bir gereklilik yok. [Mimari açıklaması](https://github.com/PtPavloTkachenko/fly-brain-spectacles/blob/20413b4bb888f7ced63d42451250539a55d9e625/docs/ARCHITECTURE.md).

## Dark lab ile bizim farkımız

[Fly Lab / Dark lab](sources/S12.md) bu alanın müzik öncüllerinden biri. Kullandığı biyolojik alt ağ sabitken müzikal hareketlerin seçimini yapan küçük katman öğreniyor. Bu proje, “önceden kimse yapmadı” iddiasını desteklemiyor.

Bizim ilk sorumuz daha dar ve gösterilebilir: aynı notaları çalan synth'in tınısını devre çıkışına bırakınca ne oluyor? Ardından benzer rastgele modülasyonla kıyaslayabilir, tercih öğrenmeyi ve notaları ayrı aşamalarda ekleyebiliriz. Bu fark bir araştırma önceliği/artist yaklaşımıdır; dünya çapında yenilik iddiası değil.

Fly Lab'ın “hazır extension” yolu bir tarayıcı eklentisini Windows'a takmak kadar basit değil. Projede web arayüzü, macOS MIDI köprüsü ve Ableton Extensions entegrasyonu birlikte var. Mevcut Live sürümünde kendi standart MIDI hattımızı kurma kararı bu bağımlılığı kaldırır. [Live entegrasyon mimarisi](mimari.md).

## Bağlı ve tamamlayıcı kaynaklar

| Grup | Kartlar | Neyi çözmek için bakıldı? |
|---|---|---|
| Veri ve bilimsel temel | [S13 MaleCNS](sources/S13.md), [S14 Shiu](sources/S14.md), [S15 MoGen](sources/S15.md), [S16 veri kataloğu](sources/S16.md) | Verinin kapsamı, modelin rolü, koordinatlar; haritalama ile simülasyonu ayırma |
| Reels resmî açıklamaları | [S17 dağıtım](sources/S17.md), [S18 Trial](sources/S18.md), [S19 watch time](sources/S19.md), [S20 retention](sources/S20.md) | Hesap dönüşü, özgünlük ve ölçüm yaklaşımı |
| OBS | [S21 encoder](sources/S21.md), [S22 kayıt](sources/S22.md), [S23 biçimler](sources/S23.md), [S24 ses yakalama](sources/S24.md) | Kayıt profili ve ses dosyasını gerçekten doğrulama |
| Ableton / MIDI | [S25 Remote](sources/S25.md), [S26 loopMIDI](sources/S26.md), [S28 Extensions](sources/S28.md), [S29 Web MIDI](sources/S29.md), [S32 ses yönlendirme](sources/S32.md) | Beta gerektirmeyen kontrol ve Windows sesi |
| Bilgi mimarisi | [S27 Karpathy](sources/S27.md) | Ham malzeme, sentez ve bakım katmanları |
| Yardımcı bağlam | [S30 ikincil IG haberi](sources/S30.md), [S31 transkript](sources/S31.md) | Birincil kaynağa dönülecek iddialar ve anlatı analizi |
| Yeni 3B görsel araştırması | [S35 Reddit tartışmaları](sources/S35.md), [S36 EPFL fly-svg-maker](sources/S36.md), [S37 viral tarayıcı demoları](sources/S37.md), [S38 yerel video analizi](sources/S38.md) | Sosyal anlatıyı teknik kanıttan ayırma; Three.js'i canlı kontrol/doğrulama, Blender'ı ana karakter ve stüdyo sahnesi olarak konumlandırma |

## Neyi yapmadık?

11 ana bağlantının tamamını konu ve proje kapsamıyla değerlendirdik; ilgili bilimsel/model, veri, entegrasyon ve ürün kaynaklarına ilerledik. **İnternetteki bütün bağlantıları sonsuza kadar takip eden bir tarama veya tüm depoların her satırını güvenlik/işlev açısından denetleme yapılmadı.** GitHub incelemesi sabit sürümlerde README, ilgili belgeler ve seçili çekirdek dosyalarla sınırlı. [Dosya bazında inceleme kapsamı](kod-inceleme-kapsami.md).

Depoların dosya envanteri saklandı; envanterde görünmek o dosyanın okunmuş olduğu anlamına gelmez. Üçüncü taraf kodu ve eğitim deneyleri çalıştırılmadı; GPU hızları ve oyun başarıları yazar iddiası olarak kaldı. Makalelerin bütün ek verileri, dev mikroskop hacimleri, model ağırlıkları ve bütün lisans zincirleri ayrıntılı olarak denetlenmedi.

Instagram'ın bazı yardım/orijinal gönderi sayfaları 429 erişim hatası verdi. Hesaba özel Trial uygunluğu, erişim durumu ve ölçümler bilinmiyor. loopMIDI resmî sayfasının dizin açıklaması görüldü; doğrudan açılış başarısız olduğu için yerel kurulumun çalıştığı ileri sürülmüyor. Eksikler [açık sorulara](acik-sorular.md) işlendi.

## Kod ve görsel alırken

İncelenen Fly Lab, CyberFly ve FlySweeper uygulamalarında MIT lisansı bulunuyor; Atlas uygulama, biyolojik veri ve dış beden için farklı lisansları ayrı listeliyor. Kodun lisansı veri/asset lisansının yerine geçmez. Gerçekten kullanacağımız dosyalar seçildiğinde onların bildirimleri projeye taşınır. Tetris uygulamasında genel lisans netleşmeden kodu doğrudan yeniden kullanma kararı alınmadı. Bu, görsel düzeninden fikir almayı engellemez.

Atıf için bir credits dosyası ve video caption'ında kısa kaynak satırı yeterli başlangıç düzenidir; kesin metin kullanılan model/veri seçilince tamamlanır. Başka videoyu örnek göstermek, o videonun görüntülerini yeniden yayımlama izniyle aynı şey değildir; kendi deney görüntülerimiz temel malzeme olacak.

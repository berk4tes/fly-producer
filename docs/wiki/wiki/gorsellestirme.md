# 3B görüntü ve Neuroglancer

> **14 Eylül 2026 güncellemesi:** Başlangıç uygulandı. İlk yol Windows + aynı JS çekirdeği + AbletonOSC oldu; sanal MIDI sürücüsü gerekmedi. Güncel kurulum ve Fable düzeltmeleri [burada](../../FABLE-REVIEW-2026-09-14.md), test sonuçları [burada](../../SETUP-RESULTS.md). Aşağıdaki 13 Eylül planında MIDI/Python veya henüz kurulum yapılmadığını söyleyen bölümler tarihsel öneridir.


[Dizin](index.md) · [Mimari](mimari.md) · [OBS](obs-kayit-plani.md)

3B görüntü projeye uygun ve video açısından yararlı. İlk sürümde canlı etkinliği gösteren hafif bir panel yapıp ayrıntılı anatomiyi açıklayıcı çekimlerde kullanmak önerilir. Neuroglancer müzik bağlantısının zorunlu parçası değildir.

## Üç ayrı görsel türü

| Görsel | Verisi | Ekrandaki doğru ifade |
|---|---|---|
| Anatomik model | Gerçek segmentasyon, bölge mesh’i veya nöron iskeleti | Ölçülmüş anatomiden 3B model |
| Aktivite görüntüsü | Simülatörde hesaplanan değerler, mümkünse aynı nöron kimlikleri | Simüle edilmiş aktivite |
| Dekoratif sinek, parçacık veya dalga | Tasarlanmış animasyon | Temsili görselleştirme |

Anatomik bir yüzeyin müziğe göre parlaması tek başına nöron simülasyonu değildir. Nöron kimliklerinin karşılığı varsa gerçek model etkinliğini renklendirebiliriz. Kimlikler eşleşmiyorsa resmi yalnız temsili olarak sunarız.

## 16 Eylül: Viral 3B sinek görüntüleri neyle yapılıyor?

Paylaşılan `meliwat.lifts` videoları son ürünü gösteriyor fakat gönderi açıklaması yalnız “Comment ‘fly’ to learn how” diyor; halka açık açıklamada motor, depo veya proje dosyası belirtilmiyor. Bu nedenle tek bir kareden “kesin Blender”, “kesin Unity” veya “kesin MuJoCo” demek mümkün değil.

İki görüntüde doğrulanabilen ayrım şu:

| Görüntü | Güvenle söylenebilen | En olası üretim sınıfı |
|---|---|---|
| Sineğin bench üzerinde split squat yapması | Eklemli 3B gövde, sahne nesneleri ve prosedürel/önceden hazırlanmış hareket var | NeuroMechFly/MuJoCo benzeri fizik gövdesi veya aynı tür rig'in bir oyun motorunda oynatılması |
| Kulaklıklı sineğin DJ deck kullanması | Özel aksesuarlar, ışıklandırma, deck varlıkları ve ayrı HUD katmanı var | Three.js/Unity/Unreal gibi gerçek zamanlı bir istemci ya da Blender'da render edilip web arayüzüyle birleştirilen sahne |

Eon'un kendi sistemi için araç zinciri kesin: beden [NeuroMechFly](https://neuromechfly.org/) ve fizik motoru MuJoCo; model, micro-CT tabanlı 3B mesh ile 87 bağımsız eklem kullanıyor. Beyin ve beden 15 ms aralıklarla senkronlanıyor. Eon ayrıca sinir çıkışlarının doğrudan bütün eklemleri sürmediğini; seçilmiş descending-neuron sinyallerinin elle belirlenmiş eşlemeler ve alt seviye hareket kontrolcüleri üzerinden eklem torku veya yörüngesine çevrildiğini açıklıyor. Kaynak: [S03](sources/S03.md).

Bu, viral sahnelerin önemli noktasını açıklıyor: beyin modeli karar veya düşük boyutlu kontrol sinyali üretiyor; 3B motor bu sinyali inandırıcı bedensel harekete çeviriyor. Piyano tuşuna erişme, bacağın bükülmesi, temas ve kamera ışığı ayrıca tasarlanıyor. Görsel motor kullanmak deneyi sahte yapmaz; hangi kısmın sinir modelinden, hangi kısmın hareket kontrolcüsünden geldiğini doğru adlandırmak gerekir.

### Yerel video doğrulaması

Kullanıcının sağladığı dört ekran kaydı zaman boyunca örneklenerek incelendi. Bira fabrikası videosundaki resmî canlı site doğrudan kontrol edildi: Three.js 0.160.1 ve WebGL canvas kullanıyor. Bu örnek üretken AI videosu veya Unity kaydı değil; tarayıcıda çalışan gerçek zamanlı 3B uygulama. Geometry Dash, split squat ve shawarma kliplerinde de sabit mesh topolojisi, rig hareketi, grid ve kontrol paneli bunların kare-kare AI üretimi yerine 3B uygulama kaydı olduğunu güçlü biçimde gösteriyor. Bu üç klibin kesin motoru görünür kaynakla doğrulanmadı; Three.js/WebGL en güçlü aday, Unity WebGL olasılığı tamamen dışlanamaz. Ayrıntılı kanıt ve sınırlar: [S38](sources/S38.md).

## Seçilen yol: Three.js canlı sahne + isteğe bağlı Blender render

16 Eylül'de ek kaynak incelemesi önceki Blender önceliğini değiştirdi. EPFL'nin resmî [fly-svg-maker](sources/S36.md) projesi, NeuroMechFly bedenini tarayıcıda Three.js ile çiziyor; gövdenin kinematik ağacını, forward/inverse kinematics kodunu ve lisanslı STL mesh'lerini birlikte sağlıyor. Güncel viral sinek demolarının bir bölümü de açıkça tarayıcı + Three.js + WebGPU kullandığını belirtiyor; bu gözlem [S37](sources/S37.md) kartında sınırlarıyla kaydedildi. Paylaşılan belirli döner/DJ/squat videolarının motoru ise doğrulanmış değil.

Bu nedenle ana yayın ve canlı demo yolu, mevcut `127.0.0.1:4318` arayüzünü gerçek 3B sahneye dönüştürmek. Var olan 2B görünüm zamanlama/debug modu olarak korunacak. İlk sürümde kararlı Three.js WebGL renderer kullanılacak; deneysel WebGPU renderer ancak ölçüm ve uyumluluk testi sonrası değerlendirilecek. Blender yalnız seçilmiş bir take için daha sinematik yakın plan gerekirse aynı olay kaydını yeniden çizen ikinci araç olacak.

```text
sinir simülasyonu → pitch/start/duration/velocity + aktivite günlüğü
                  ├→ AbletonOSC → Live/Operator → WAV
                  └→ canlı performans durumu → Three.js sahne
                                           ├→ NeuroMechFly mesh + JS IK
                                           ├→ ayrı piyano tuşları
                                           └→ OBS → video

seçilmiş take → performans.json → isteğe bağlı Blender replay
```

Nota başlangıcı beat cinsindeyse canlı sahne temas zamanını Live'ın gerçek `playing_position` değerinden alır. Offline Blender replay gerekirse 30 FPS temas karesi şöyle hesaplanır:

```text
frame = round(startBeat × 60 / BPM × FPS)
releaseFrame = round((startBeat + durationBeat) × 60 / BPM × FPS)
```

Three.js sahnesinde uygulanacak sıra:

1. `fly-svg-maker` içindeki NeuroMechFly model tanımı, STL mesh'leri ve gerekli FK/IK parçaları sabit bir commit'ten alınır; MIT ve Apache-2.0 bildirimleri korunur.
2. Gövde root'u ile altı bacağın eklem zincirleri Three.js sahnesine yüklenir. Her bacak ucuna ayrı IK hedefi bağlanır.
3. Her piyano tuşu ayrı nesne olur ve MIDI numarasıyla adlandırılır: `KEY_060`, `KEY_061` gibi.
4. Mevcut uygulamadaki Live klip konumu, aktif notalar ve bacak atamaları aynı tarayıcı durumundan sahneye verilir. Ses analiziyle nota tahmini yapılmaz.
5. IK hedefi nota başlangıcından hemen önce ilgili tuşa yaklaşır; `start` anında ayağın ve tuşun teması başlar; `duration` sonunda ikisi birlikte bırakılır.
6. Geniş akorlarda gövde erişilebilir bölgeye kaydırılır. Aynı bacağı çakışan iki notaya göndermemek için atama önceden çözülür.
7. 1080×1920 kamera, PBR malzemeler, gölge, stüdyo ışığı ve sade HUD eklenir. İlk kabul testi güzellikten önce nota/temas eşleşmesidir.
8. `Live` ve `Replay` modları ekranda ayrılır. Offline yeniden çizilen görüntü kullanılırsa videoda `Activity replay` denir.

## Alternatif 3B yollar

| Araç | Güçlü yanı | Eksisi | Bu proje için yeri |
|---|---|---|---|
| Three.js + NeuroMechFly varlıkları | Mevcut web paneline doğrudan bağlanır; resmî JS FK/IK ve gerçek sinek mesh'i var | Sahne ışığı, piyano ve performans cilası bize ait | Ana canlı ve Reels yolu |
| Blender | Ücretsiz, sinematik ışık/render, Python ile kesin kare üretimi | Ayrı rig/aktarım ve render süresi | Gerekirse seçilmiş take için sinematik ikinci aşama |
| Unity + Animation Rigging | WebSocket ile canlı veri, IK ve etkileşimli kamera | Proje/asset/rig kurulumu Blender replay'den büyük | Canlı yayın veya indirilebilir uygulama sonrası |
| Unreal + Control Rig | En yüksek gerçek zamanlı görsel kalite, güçlü full-body IK | Kurulum ve donanım yükü daha yüksek | Sinematik seri büyürse |
| NeuroMechFly + MuJoCo | Anatomik, eklemli fizik gövdesi ve gerçek temas kuvvetleri | Piyano davranışının kontrolcüsü hazır değil; görünüm sinematik değil | Bilimsel/fizik temelli ikinci sürüm |

Unity'nin resmî Animation Rigging paketi, hedefleme ve dünya etkileşimi için IK constraint'leri sağlıyor. Unreal'ın resmî Control Rig ve Full Body IK sistemi de rig'i oyun motoru içinde prosedürel olarak sürmeye uygun. MuJoCo tarafında NeuroMechFly'ın masaüstü viewer'ı ve video renderer'ı hazır; fakat “piyano çal” motor programını bizim tasarlamamız gerekiyor.

İlk 3B kabul ölçütü görüntünün güzelliği değil, şu dört eşleşmedir: doğru MIDI perdesi, doğru temas anı, nota süresi boyunca basılı tuş ve bırakmada temasın bitmesi. Akorlarda en çok altı eşzamanlı hedefin çakışmadan çözülmesi de test edilir. Bunlar geçtikten sonra gövde salınımı, anten, kanat, kulaklık, synth/piyano prop'ları ve kamera hareketi eklenir.

## İncelenen projelerden ne alınabilir?

**Fly Brain Atlas:** bölge ve hücre geometrileri, veri kökeni kaydı, seçme/izole etme yaklaşımı. Uygulamadaki 1.712 iskelet tam nüfus değildir. Yaklaşık 125 MB bölge geometrisini her performansta yüklemek zorunda değiliz; seçilmiş bölgeler veya sadeleştirilmiş çizimler kullanılabilir. Kaynak: [README ve provenance](sources/S09.md).

**CyberFly:** hesaplama ayrı süreçte, görsel ayrı istemcide; örneklenmiş 16 bin nöronun aktivitesi verimli biçimde aktarılıyor. Bu bizim MIDI motoru, panel ve OBS işlerini ayırmamız için iyi bir örnek. Spectacles cihazı gerekmiyor; onun arayüzünü doğrudan tarayıcı bileşeni sanıp kopyalayamayız. Kaynak: [mimari](https://github.com/PtPavloTkachenko/fly-brain-spectacles/blob/20413b4bb888f7ced63d42451250539a55d9e625/docs/ARCHITECTURE.md).

**FlySweeper:** etkinlik verisi gerçekten simülatörden geliyor. İncelenen brainmap.js bir 2B Canvas soma izdüşümü çiziyor; ekrandaki parlak beyin görüntüsünü hazır döndürülebilir 3B sahne diye tanımlamamak gerekir. Bu örneği 3B yapmak için XYZ konumlarını ayrıca taşıyıp bir 3B renderer ekleriz. Kaynak: [brainmap.js](https://github.com/ASHR12/FlySweeper/blob/1e3f2f85e2eae6c7da7c7e63b6ed40ca9990fcc9/web/js/brainmap.js).

**Fly Tetris:** şematik sinek ve panel tasarımı fikir verebilir; bu görüntünün gerçek anatomi olduğunu iddia edemeyiz. Kaynak: [S08](sources/S08.md).

## Neuroglancer’ı nasıl kullanırız?

1. [MaleCNS resmî indirme sayfasındaki](https://male-cns.janelia.org/download/) Neuroglancer sahnesini aç.
2. Kullanılan veri sürümünü not et. İlgili hücreyi veya birkaç bölgeyi seç, 3B görünümü düzenle.
3. Seçili hücre kimliklerini ve sahne bağlantısını deney notuna kaydet. İlk günden tüm mikroskop hacmini indirme.
4. Anatomiyi açıklamak için yavaş bir dönüş/zoom çekimi al. Ekranda bu görüntünün anatomik referans olduğunu belirt.
5. Daha sonra canlı aktivite istenirse simülasyon kimliklerini segment kimlikleriyle eşleyen bir adaptör yaz. Renk ve görünürlük güncellemeleri uygulama işidir; Neuroglancer’da “Ableton’a bağlan” düğmesi yok.

Başlangıç rehberi [Connectomics Neuroglancer belgesinde](https://connectomics.readthedocs.io/en/latest/external/neuroglancer.html); görüntüleyicinin kendisi [Google deposunda](https://github.com/google/neuroglancer). Tarayıcıda var olan sahneyi açmak, canlı simülasyonla senkronize etmekten çok daha küçük bir iştir.

## Canlı 3B için önerilen yol

Kendi Three.js panelimiz, video kadrajını kontrol etmek için daha esnek bir seçenek. İlk devrede gerçek soma konumlarını noktalar halinde gösteririz; bunların zengin dallanan hücre yüzeyleri olmadığını belirtiriz. Alt ağ VNC motor devresiyse onu sessizce tam beyin gibi çizmeyiz. Anatomik bütün referans olarak arkada gösteriliyorsa etkin alt ağ ve referans ayrı açıklanır.

Bağlantı sırası:

1. Aynı veri sürümündeki nöron ID listesiyle konum tablosunu eşleştir.
2. Koordinat birimi, eksenler, aynalama ve ölçek dönüşümünü tek dosyada tanımla. Female FlyWire ile MaleCNS ID’lerini eşit sayma.
3. Eksik konumu olan hücreleri say ve görsel kapsamda belirt; rastgele konum atayıp ölçülmüş gibi gösterme.
4. Aktiviteyi örneklemeli gönder. Öneri: kontrol/telemetri 10–20 Hz, görsel çizim 30 FPS; bunlar performans testinin başlangıç değerleri.
5. Güncel nöron aktivitesi, MIDI değeri ve synth düğmesini aynı zaman çizgisine bağla. Model zamanı ve gerçek geçen zaman farklıysa ekranda ayır.
6. Aynı günlükten tekrar oynat. Yeni çekim sırasında hesaplamayı yeniden çalıştırmak zorunda kalmadan kamera açısını değiştirebil.

MaleCNS’nin SWC iskeletleri 8 nm biriminde, precomputed iskeletleri 1 nm birimindedir; farklı uzaya dönüştürülmüş varyantlar da vardır. Eşleştirmeyi yanlış ölçekle yapmak kolaydır. [Resmî biçim ve koordinat belgesi](https://male-cns.janelia.org/download/).

## Zorluk ve öncelik

| İş | Göreli zorluk | İlk çekim için gerekli mi? |
|---|---|---|
| Var olan Neuroglancer sahnesini açıp kaydetmek | Düşük | İsteğe bağlı |
| Üç parametre ve aktivite çubuğu göstermek | Düşük–orta | Evet |
| Gerçek soma konumlarını 3B nokta bulutu yapmak | Orta | İlk ses testinden sonra |
| Atlas geometrisini aynı ID’lerle canlı renklendirmek | Orta–yüksek | Hayır |
| Tam anatomiyi yüksek kare hızında OBS ile çizmek | Donanıma bağlı, daha yüksek | Hayır |
| 3B sineği kinematik olarak nota olaylarıyla sürmek | Orta | Evet; seçilen ana görsel yol |
| 3B sinek bedenini MuJoCo fiziğiyle sürmek | Ayrı büyük çalışma | İlk video için gerekmiyor |

Bu seviyeler mühendislik tahmini; kurulum süresi taahhüdü değildir. Sayısal darboğaz GPU’da olabilir; Ableton eklentileri, OBS encoder’ı ve 3B sahne birlikte ölçülür.

## Reels için görünüm

9:16 kadrajda üstte kısa soru/sonuç, ortada aktivite ve en fazla üç belirgin kontrol, altta duyulan sonucun adı ve küçük Ableton kesiti önerilir. Bütün masaüstünü dikeye küçültmek yerine izleyicinin görebileceği kadar az öğe kullan. Renk bir iş taşısın: girdi, devre çıkışı ve sese giden kontrol tutarlı renklerle ilişkilensin.

Anatomi başlangıçta 1–2 saniyelik açıklayıcı çekim olabilir. Asıl kanıt, örneğin aktivite artarken filtre değerinin ve duyulan sesin birlikte değişmesi. Gerçekçi parıltı tek başına bu ilişkiyi anlatmaz.

## Nota zamanlamasına bağlı sinek-piyano animasyonu

> **16 Eylül 2026 durumu:** İlk 2B zamanlama rig'i panelde çalışıyor. Gerçek Live testinde `15.45 s · pressing A♭5` karesinde bacak A♭5 tuşuna temas etti; take sonunda temas bırakıldı. Bu, nihai karakter tasarımı değil, aynı MIDI olaylarının doğru zamanda görsele aktarıldığının kabul prototipidir.

Neuroglancer bu karakter için gereken araç değildir. Neuroglancer mikroskop ve connectome verisini incelemek için bir görüntüleyicidir; rig'li gövde, eklem, piyano fiziği veya nota zaman çizgisine bağlı animasyon sağlamaz. Anatomiyi anlattığımız kısa çekimde işe yarar. “Sinek gerçekten çalıyor” sahnesi için ayrı bir karakter renderer'ı gerekir.

İnandırıcılık için görsel, sesi tahmin etmeye çalışmayacak; Live'a yazılan ve geri okunan aynı MIDI notalarını kullanacak. Her nota olayı `pitch`, `start`, `duration` ve `velocity` taşır. Görsel zaman, duvar saatinden değil klibin gerçek `playing_position` değerinden ilerler. Böylece ses ile tuş basımı aynı kaynağa bağlı olur.

Uygulama sırası:

1. Piyano aralığını ve her MIDI perdesinin tuş merkezini tanımla. Siyah/beyaz tuş yüksekliği ve temas noktası ayrı olsun.
2. Aynı anda çalan notaları hesapla. Tek sineğin altı bacağı olsa da sahnede güvenilir erişim sınırı koy; erişilemeyen geniş akorlarda gövdeyi kaydır veya notayı görsel olarak anten/kanat hareketine verme.
3. Her nota başlangıcından kısa süre önce uygun bacağı hedefe taşı; tam `start` anında tuşu aşağı indir; `duration` sonunda kaldır. Velocity, tuş derinliği yerine küçük vuruş hızı ve gövde tepkisini etkileyebilir.
4. İlk kabul testinde sinek yerine renkli bacak uçları kullan. Videoyu kare kare inceleyip tuş olaylarıyla karşılaştır; zamanlama geçmeden estetik karaktere yatırım yapma.
5. Rig'li sinek modelini aynı kemik hedeflerine bağla. Gövde dönüşü, kanat titreşimi ve göz hareketi ikincil animasyon olsun; nota doğruluğunu değiştirmesin.
6. OBS için 1080×1920 kamera, okunur büyük tuşlar ve en fazla birkaç bilgi etiketi hazırla. Canlı mod ve kaydedilmiş take yeniden çizimi ayrı etiketlensin.

İlk yayın görseli web panelinde Three.js ile yapılacak. Daha sinematik sonuç gerekirse aynı olay dosyası Blender'a aktarılabilir; Blender animasyonu canlı değildir ama doğru notaları kare zamanlarına dönüştürebilir. Reels için ana yol: Three.js sahnesinde senkronu kanıtla, Live performansını ve 3B karakteri tek OBS kaydında göster. Offline render kullanılırsa “Activity replay” olarak etiketle.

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

## Seçilen yol: canlı kontrol için Three.js + ana Reel sahnesi için Blender

16 Eylül'de bulunan EPFL [fly-svg-maker](sources/S36.md) projesi, NeuroMechFly bedenini tarayıcıda Three.js ile çizmek için kinematik ağaç, forward/inverse kinematics kodu ve lisanslı STL mesh'leri sağladı. Bu nedenle Three.js canlı zamanlama, devre aktivitesi ve kontrol paneli için korunur. Güncel viral sinek demolarının bir bölümü de açıkça tarayıcı + Three.js + WebGPU kullandığını belirtiyor; bu gözlem [S37](sources/S37.md) kartında sınırlarıyla kaydedildi.

18 Eylül'de yaratıcı hedef netleşti: tarayıcıdaki sahne yararlı fakat tek başına istenen karakter animasyonu ve stüdyo kalitesine ulaşmıyor. Bu nedenle Blender artık ana Reel görüntüsü, karakter rig'i, doğal geçiş animasyonları, ışık, kamera ve çevre üretim aracıdır. Mevcut `127.0.0.1:4318` arayüzü bağlantı, deney kontrolü, canlı telemetri ve zamanlama doğrulama yüzeyi olarak kalır. Blender görüntüsü rastgele bir kurgu değil; web uygulamasının kaydettiği aynı nota, aktivite, synth seçimi ve durum değişikliği olaylarını yeniden oynatır.

```text
sinir simülasyonu → pitch/start/duration/velocity + aktivite günlüğü
                  ├→ AbletonOSC → Live/Operator → WAV
                  ├→ canlı performans durumu → Three.js kontrol/doğrulama
                  └→ seçilmiş take → performance.json → Blender sahnesi
                                                       ├→ rig'li sinek
                                                       ├→ piyano + synth + bilgisayar
                                                       ├→ nöral aktivite ışıkları/HUD
                                                       └→ render + Live WAV → Reel
```

Nota başlangıcı beat cinsindeyse canlı sahne temas zamanını Live'ın gerçek `playing_position` değerinden alır. Offline Blender replay gerekirse 30 FPS temas karesi şöyle hesaplanır:

```text
frame = round(startBeat × 60 / BPM × FPS)
releaseFrame = round((startBeat + durationBeat) × 60 / BPM × FPS)
```

Hibrit sahnede uygulanacak sıra:

1. `fly-svg-maker` içindeki NeuroMechFly model tanımı, STL mesh'leri ve gerekli FK/IK parçaları sabit bir commit'ten alınır; MIT ve Apache-2.0 bildirimleri korunur.
2. Three.js sahnesinde nota/temas zamanlaması ve olay kaydı doğrulanır; bu görünüm operatör/debug aracı olarak kalır.
3. Aynı gövde Blender'da temiz bir armature'a bağlanır. Altı bacak, baş, abdomen, anten ve kanatlar ayrı kontrol kemiklerine sahip olur.
4. Her piyano tuşu ayrı nesne olur ve MIDI numarasıyla adlandırılır: `KEY_060`, `KEY_061` gibi. Synth ve bilgisayar ekranındaki seçenekler de kararlı kimlik taşır.
5. `performance.json` içindeki olaylar Blender Python içe aktarıcısıyla keyframe'lere çevrilir. Ses analiziyle nota tahmini yapılmaz.
6. IK hedefi nota başlangıcından hemen önce ilgili tuşa yaklaşır; `start` anında ayağın ve tuşun teması başlar; `duration` sonunda ikisi birlikte bırakılır. Ease-in/out, anticipation, follow-through ve küçük gövde ağırlık aktarımı robotikliği azaltır.
7. İlk çevre tek oda içinde piyano/synth, bilgisayar masası, ekran, kablolar ve bilimsel laboratuvar ışıklarından oluşur. Kamera sabit bir en-boy oranına kilitlenmez; kayıt kadrajı daha sonra seçilir.
8. `Live` ve `Replay` modları ekranda ayrılır. Offline yeniden çizilen görüntü kullanılırsa videoda `Activity replay` denir.

## Davranış ve animasyon katmanı

Sineğin piyano çaldıktan sonra bilgisayara gidip synth seçmesi mümkündür. İnandırıcı sistem iki katmandan oluşur:

1. **Karar katmanı:** `PLAY_PIANO`, `LISTEN`, `GO_TO_COMPUTER`, `CHOOSE_SYNTH`, `RETURN_TO_KEYS` gibi yüksek seviyeli durumları seçer. İlk sürümde bu seçim anlaşılır kurallar ve devre ölçümleriyle yapılır. Daha sonra birkaç preset arasından ödüle göre seçim yapan küçük bir bandit/pekiştirmeli öğrenme katmanı eklenebilir.
2. **Hareket katmanı:** yürüme, dönme, ekrana bakma, tuşa uzanma ve bilgisayar kontrolüne dokunma gibi klipleri Blender rig'i, IK ve geçiş animasyonları üretir. Sinir modeli her eklemi tek tek sürmek zorunda değildir.

İlk müzik prodüksiyonu akışı: sinek bir motif çalar → kısa süre dinler → aktivite/ödül durumuna göre bilgisayara döner → gerçek bir preset veya synth seçimi olayı gönderir → ekranda seçim görünür → sinek klavyeye dönüp aynı motifi yeni sesle çalar. Böylece izleyici neden-sonuç zincirini sözlü açıklama olmadan da anlayabilir.

“Öğrendi” kelimesi ancak seçim ağırlıkları birden çok denemede ödülle değişiyorsa kullanılır. İlk kural tabanlı sürüm için doğru cümle “I gave the fly a rule: if the reward drops, change the synth.” olur. Rig animasyonlarının elle hazırlanmış olması, üst seviye kararın modelden gelmesine engel değildir.

## Alternatif 3B yollar

| Araç | Güçlü yanı | Eksisi | Bu proje için yeri |
|---|---|---|---|
| Three.js + NeuroMechFly varlıkları | Mevcut web paneline doğrudan bağlanır; resmî JS FK/IK ve gerçek sinek mesh'i var | Karakter oyunculuğu ve sinematik çevre daha zahmetli | Canlı kontrol, telemetri ve zamanlama doğrulama |
| Blender | Ücretsiz, sinematik ışık/render, güçlü rig/IK/NLA ve Python ile kesin kare üretimi | Ayrı rig/aktarım ve render süresi | Ana Reel karakteri ve stüdyo sahnesi |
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

Blender sahnesi başlangıçta 9:16'ya kilitlenmez. Kamera daha geniş güvenli alanla kurulup performans yüksek çözünürlükte alınır; yatay, kare veya dikey kadraj kayıt/edit aşamasında seçilir. Önemli piyano, sinek, bilgisayar ekranı ve aktivite göstergesi merkezdeki kırpılabilir bölgede tutulur. Renk bir iş taşısın: girdi, devre çıkışı ve sese giden kontrol tutarlı renklerle ilişkilensin.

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
6. Geniş ve kırpılabilir bir ana kamera ile gerekirse ayrı yakın plan kameraları hazırla. En-boy oranı render sırasında seçilebilsin; okunur tuşlar ve en fazla birkaç bilgi etiketi kullan. Canlı mod ve kaydedilmiş take yeniden çizimi ayrı etiketlensin.

Three.js paneli senkronu ve canlı durumu kanıtlamak için kalır. Ana Reel karakter görüntüsü, aynı olay dosyasını kullanan Blender stüdyosundan alınır; doğru notalar kesin karelere dönüştürülür ve Live'dan kaydedilmiş WAV ile birleştirilir. Offline render kullanılırsa “Activity replay” etiketi görünür tutulur.

## Blender görsel ortam kilometre taşı — 18 Eylül 2026

İlk statik stüdyo sahnesi üretildi: geniş ve sonradan kırpılabilir hero kamera,
NeuroMechFly gövdesi, fiziksel synth tuşları, bilgisayar istasyonu, neural/audio
duvar ekranı, performans platformu ve sıcak-soğuk stüdyo ışığı aynı kompozisyonda
yer alıyor. Kaynak sahne `blender/projects/fly_studio_environment_v01.blend`,
önizleme ise `blender/renders/environment_hero_v01.png` dosyasıdır. Sahne
`scripts/blender/build_visual_environment.py` ile sıfırdan yeniden üretilebilir.

Bu kare animasyon veya canlı nöron bağlantısı kanıtı değildir. Ekran grafikleri
bu aşamada yalnızca görsel yer tutucudur. Kabul sırası bilinçli olarak sabitlendi:
önce statik çevre ve görüntü, sonra doğal karakter animasyonu, en son aynı olay
günlüğünden gelen nöron/müzik verisinin rig ve ekranlara bağlanması.

Kullanıcı değerlendirmesinden sonra v02 sadeleştirildi. Fiziksel bilgisayar ve
neural duvar ekranı ilk Reel'den çıkarıldı; yalnız sinek, synth, iki hoparlör,
platform ve yumuşak arka plan ışığı bırakıldı. İlk videonun okunma hedefi artık
tek cümledir: sinek tuşlara gerçekten basıyor. Bilimsel bağlam kısa ekran yazısı
ve caption ile verilecek; çevre dekoruyla yarışmayacaktır.

V03'te dekoratif platform halkaları ve sineğin arkasındaki ışık halkası da
kaldırıldı. Bunlar veri veya işlev göstermiyordu; final anlatıda yalnız sinek,
synth ve iki stüdyo monitörü görsel öncelik taşıyor.

İlk Blender hareket kanıtı `fly_studio_animation_v01.blend` içinde üretildi.
4,8 saniyelik klip 30 FPS'te 145 kare içeriyor. Test edilmiş altı-bacak IK
çözücüsü dört destek ayağını zeminde tutarken ön iki bacağı minimum-jerk
yaklaşma, temas, basma ve bırakma yollarıyla tuşlara götürüyor; ilgili fiziksel
tuş da aşağı iniyor. Baş, iki anten, abdomen, kanatlar ve gövdeye düşük genlikli,
asimetrik ikincil hareket eklendi. Dışa aktarılan en yüksek IK hedef hatası
yaklaşık `0.00064 mm`.

Bu klip yalnız hareket kalitesi kanıtıdır; nota veya nöron günlüğünden gelmez.
Hareket yönü kabul edildikten sonra aynı rig sabit bir referans MIDI zaman
çizelgesiyle uzatılacak, gerçek devre olayları ise ayrı son aşamada bağlanacaktır.

Aynı animasyona dört kayıt kamerası eklendi: geniş stüdyo, ayak/tuş makrosu,
önden performans ve üstten deney görünümü. 4,8 saniyelik kısa kanıtta hızlı kurgu
yerine 1, 55 ve 105. karelerde geniş, makro ve ön kamera arasında üç plan
kullanılıyor; üst kamera daha uzun kurgu için hazır tutuluyor. Kamera değişimi IK veya nota
hareketini yeniden hesaplamıyor; bütün açılar aynı yetkili animasyonu izliyor.
Dört destek bacağı gövdenin küçük ağırlık aktarımlarını taşırken zeminde kalıyor;
ilk piyano kanıtında yalnız ön çift nota çalıyor. Çok bacaklı müzik rolleri,
hareketin daha kolay okunacağı davul sahnesine bırakıldı.

Basılan beyaz tuşlara yalnız temas süresince aynı düşük doygunluklu buz mavisi
vurgu veriliyor. Renk karışımı yüzde 30 ile, ışık yayımı da düşük bir
değerle sınırlandı; amaç notayı izlettirmek, klavyeyi ışık gösterisine çevirmek
değil.

Blender render'ı ile nöron arayüzü Blender içinde değil, mevcut web düzeninde
buluşacak. Render büyük ana sahneyi kaplarken mevcut beyin/motor devresi görünümü
sağ rayda kalacak. İkisi de ortak saat olarak video oynatma konumunu kullanan tek
bir kayıtlı take'i tekrar oynatacak. Canlı ve senaryosuz çalışma Three.js görünümü
ile devam edecek; çevrimdışı Blender tekrarının canlı simülasyon gibi sunulmaması
için arayüzde `ACTIVITY REPLAY` etiketi bulunacak.

### V04 oda ve v02 uzun hareket kanıtı

V04 çevrede performansı gölgelemeyen oda ipuçları eklendi: dikdörtgen stüdyo
halısı, iki süpürgelik, tek karanlık pencere ve mevcut geniş akustik paneller.
Sinek, synth ve iki monitör dışındaki öğeler yalnız arka plan ölçeğinde tutuldu.

V02 hareket kanıtı 12,5 saniye / 376 kareye uzatıldı. Üç kısa çalma ifadesinin
arasında dinleme durakları; daha yavaş ağırlık aktarımı; doğrudan tuştan tuşa
ön ayak geçişleri; ayrı baş, anten, abdomen ve cümle sonu kanat hareketleri var.
Varsayılan zaman çizelgesi tek sabit geniş kamerayı kullanıyor; otomatik kesme
yok. Tuş makrosu, ön ve üst kameralar yalnız elle kadraj veya ayrı render seçeneği
olarak dosyada tutuluyor. En yüksek IK hedef hatası yaklaşık `0,018 mm` ölçüldü.

Nöral senkronizasyonun yetkili kaynağı render dosyasının kendisi değildir. Önce
tek bir kayıtlı take içinde notalar ve örneklenmiş nöral kareler sabitlenir.
Blender aynı notalardan karelerini üretir; web arayüzü oynatma sırasında
`video.currentTime` değerini aynı take içindeki nöral kare indeksine dönüştürür.
Bu nedenle ekranda gösterilen beyin, Blender videosunu üreten deneyle aynıdır.
Başka bir take seçilirse Blender videosu da yeniden üretilmelidir; senaryosuz
canlı koşuda ise video yerine Three.js kullanılır.

### V05 açık önlü oda ve ilk veri-bağlı Blender take'i — 19 Eylül 2026

Stüdyo artık kamera tarafında duvar taşımıyor. Arka duvar sineğin arkasında,
ikinci duvar sineğin sağında; sabit geniş kamera açık önden bakıyor. Bu düzen
ileride elle seçilecek yakın kadrajları engellemiyor.

`export_neural_take_pose.mjs`, doğrulanmış bir kayıtlı kompozisyonun notalarını
ve altı motor aktivitesini tek poz önbelleğine dönüştürüyor. İlk kabul girdisi
Circuit / Raw / seed 1337 oldu: 24 saniye, 721 kare ve 53/53 nota ataması.
`build_neural_take_preview.py` bu önbelleği aynı v05 odaya bağlayarak
`fly_studio_neural_take_v01.blend` dosyasını üretti. Poz önbelleğindeki her kare,
kaynak take içindeki `neuralFrameIndex`, altı aktivite değeri ve normalize
özellikleri taşır. Sonraki iş bu dosyadan video render almak ve web replay
oynatıcısının saatini aynı neural kare indeksine bağlamaktır.

Web yerleşiminde Blender performansı geniş sol ana sahneyi, beyin/devre yolu ve
altı motor çıkışı ise sabit sağ bilgi panelini kaplar. Eski kinematik Three.js ve
2B çizim yalnız `debug` görünümü olarak seçilebilir. Veri-bağlı Blender dosyası
artık GLB olarak tarayıcıya yükleniyor; hero kamera, 160 mesh ve 165 nesne
animasyonu Three.js içinde gerçek zamanlı çiziliyor. Sol animasyon ile sağ panel
aynı kayıtlı take ve ortak tekrar saatini kullanıyor; panel bu saatten 480 nöral
kare arasındaki karşılığı seçiyor. Önceki 640×360 GIF yalnız tarihsel fallback
ve render karşılaştırmasıdır, ana arayüz değildir. Yeni veya farklı bir take için
GLB animasyonu ayrıca üretilmelidir; mevcut GLB keyfi canlı üretimin görseli gibi
sunulmaz.

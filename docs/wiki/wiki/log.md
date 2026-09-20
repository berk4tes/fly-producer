# Wiki değişiklik günlüğü

[Dizin](index.md) · [Kararlar](kararlar.md) · [Bakım](../SCHEMA.md)

## 2026-09-13 — Araştırma ve ilk uygulama planı

Paylaşılan 11 ana kaynağın rolü değerlendirildi; bağlı model/veri ve resmi OBS, Ableton, Meta kaynakları kaynak kartlarına işlendi. Altı proje için commit ve dosya envanterleri kaydedildi. Seçili kaynak kodu incelemesi ile yazarın çalışma raporu ayrıldı; üçüncü taraf kodu çalıştırılmadı.

Windows + mevcut Live + standart MIDI başlangıcı önerildi. Mac'in CyberFly Metal yolunda somut avantaj sağlayabileceği koşulu eklendi. Gerçek küçük devre, tam ağ ve sentetik devre ayrımı açıklaştırıldı. Neuroglancer'ın görüntüleme rolü ile canlı simülasyon bağlantısı ayrı ele alındı.

Kullanıcı İngilizce anlatım ve uluslararası kitleyi seçti. @atesisme için pilot, altı bölümlük seri önerisi, İngilizce zaman kodlu senaryolar, OBS/ses yönlendirme ve kayıt/ölçüm şablonları oluşturuldu. Kaydedilmiş gerçek veriden sonradan görsel üretme iş akışı eklendi.

Karpathy'nin ham kaynak, sentez ve bakım katmanlarından esinlenen bağlantılı Markdown wiki düzeni kuruldu. Başlangıç deneyi yalnız plan olarak kaydedildi; kurulum, gerçek müzik deneyi veya Instagram yayını yapılmış gibi gösterilmedi.

## 2026-09-14 — İlk çalışan prototip

Fable incelemesi işlendi; ilk kontrol yolu OSC, motor değişmeden JS oldu. Sabitlenen alt ağ ve lisanslar vendor altında korundu. AbletonOSC kuruldu, Live 12.4.3 ile Operator parametreleri test edildi. Gerçek aktivite + komut + geri okuma günlüğü ve 3B panel çalıştı. Kullanıcı UR12 kartının yanında olmadığını belirtti. OBS/WAV yakalama ve ilk video hâlâ yapılacak. Bu depo içindeki wiki güncel kopyadır; önceki outputs arşivi tarihsel olarak korunur.

## 2026-09-16 — Neural Free Run kabul testi

Claude'un eklediği Neural Free Run ve kontrol koşulları incelendi. Oynatma Live'ın gerçek klip konumuna bağlandı, tam MIDI geri okuma denetimi ve kayıtlı kompozisyonu geri kurma eklendi. Eski Raw kayıtlarındaki yanlış akor metadatası temizlendi. Gerçek Live testinde desteklenmeyen `is_triggered` listener'ı bulundu; sorgu tabanlı klip takibiyle düzeltildi. Circuit + Raw + seed 1337 take'i 53 nota ve üç Operator otomasyonuyla tek tur geçti, otomatik durdu ve değerleri geri yükledi. Nota zamanlamasına bağlı sinek-piyano görseli ile davul/jungle VST yol haritası wikiye eklendi.

İlk sinek-piyano zamanlama prototipi de aynı gün eklendi. Hazırlanan notalar tarayıcıya salt okunur performans verisi olarak aktarılıyor; piyano ve altı bacak Live'ı izleyen aynı zamanla çiziliyor. A♭5 temas karesi ve take sonunda güvenli bırakma gerçek Live oynatmasında kontrol edildi.

Viral 3B sinek örnekleri yeniden değerlendirildi. Eon'un doğrulanmış NeuroMechFly + MuJoCo hattı ile sosyal medya gönderilerindeki özel sahne/HUD katmanı ayrıldı; tek kareden kesin render motoru çıkarılamayacağı kaydedildi. Mevcut 2B rig debug aracı olarak korundu. Yayın kalitesi için performans JSON'unu Blender'a aktaran, altı bacak IK ve ayrı piyano tuşlarıyla doğru notayı doğru karede çizen offline replay yolu seçildi. Bu Windows kurulumunda Blender'ın henüz kurulu olmadığı doğrulandı.

Kullanıcının gönderdiği altı Reddit tartışması ayrıca incelendi. Gönderiler trendin anlatı ve yanlış anlaşılmalarını gösterdi ancak kullanılan 3B motoru veya kaynak kodu doğrulamadı; yorumlar teknik otorite sayılmadı. Ardından EPFL'nin resmî `fly-svg-maker` deposunda NeuroMechFly gövdesi, Three.js canlı önizleme, JavaScript FK/IK ve açık lisanslı varlık zinciri bulundu. Güncel bazı viral demoların tarayıcı + Three.js + WebGPU kullandığını açıkça belirtmesiyle önceki Blender önceliği değiştirildi: Three.js canlı sahne ana üretim yolu, Blender isteğe bağlı sinematik replay oldu. Önceki kayıt kararın nasıl değiştiğini göstermek için korundu.

3B kod uygulaması bu oturumda kullanıcı isteğiyle başlatılmadı. Fable'ın mevcut çalışan motoru ve 2B zamanlama kanıtını bozmadan ilerleyebilmesi için seçilen upstream commit, lisans zinciri, aşamalar, bilimsel etiketler ve kabul ölçütlerini içeren [devir notu](../../FABLE-3D-HANDOFF-2026-09-16.md) eklendi.

Kullanıcının dört yerel viral video kaydı kareler boyunca incelendi. Bira fabrikası projesinin canlı resmî sitesinde Three.js 0.160.1 ve WebGL canvas doğrudan doğrulandı. Diğer üç klibin sabit topoloji, rig, sahne ve UI sürekliliği üretken AI video yerine gerçek zamanlı 3B uygulamayı güçlü biçimde destekliyor; görünür kaynak olmadığı için kesin motor adı verilmedi. Kanıt sınırları [S38](sources/S38.md) kartına işlendi.

## 2026-09-17 — Apple Silicon macOS geçiş yolu

Windows'ta doğrulanmış Node/OSC motorunun platforma özel native bağımlılığı olmadığı kontrol edildi. Apple Silicon MacBook için LF satır sonlu başlatıcı, sabit commit ve SHA-256 doğrulamalı AbletonOSC kurucusu, güvenli Operator config oluşturma komutu ve platform doktor kontrolleri eklendi. Live setleri, take'ler ve kişisel mapping'ler Git dışında kalmaya devam ediyor; Mac'te yeni Operator seti kurulacak. Bu değişiklik kod ve kurulum desteğidir; gerçek macOS Live geri okuması henüz yapılmadı.

## 2026-09-18 — Blender stüdyosu ve anlaşılır davranış anlatısı

Web 3B sahnesi canlı kontrol ve zamanlama doğrulama rolüne alındı; Blender, ana Reel karakteri ve stüdyo çevresi için seçildi. İlk sahne tek rig'li sinek, piyano/synth ve bilgisayar içerir. İlk davranış zinciri piyano çalma, sonucu dinleme, bilgisayara gitme, gerçek synth/preset seçimi yapma ve aynı motifi yeni sesle tekrar çalmadır. Doğal beden hareketleri Blender rig/IK ve hazırlanmış geçişlerden, yüksek seviye karar olayları ise uygulama günlüğünden gelir. Sahne 9:16'ya kilitlenmez; nihai kadraj daha sonra seçilir.

Nikotin fikri sonraki aşamaya eklendi. İlk yaratıcı anlatımda her nefes açıkça `SIMULATED DOPAMINE` olarak etiketlenen bir vekil sinyali yükseltip müziği değiştirir; akademik farmakoloji veya geniş kontrol deneyi ilk Reel için zorunlu değildir. Gerçek öğrenme iddiası ancak seçim ağırlıkları ödülle güncellendiğinde kullanılacaktır.

İlk Blender görsel ortamı aynı gün tamamlandı ve yeniden üretilebilir betiği
eklendi. 1600×900 statik hero karede sinek, synth, bilgisayar ve neural/audio
laboratuvar ekranı birlikte okunuyor. STL köşe kaynakları birleştirilerek sineğin
üçgen yüzey izi giderildi. Sahnedeki ekran değerleri canlı veri değil, açıkça
sonraki veri-bağlama aşamasında değiştirilecek görsel yer tutuculardır.

İlk görsel değerlendirmeden sonra ortam v02'de sadeleştirildi. Bilgisayar ve
büyük neural ekran kaldırıldı; synth, iki hoparlör ve nötr stüdyo fonu korundu.
Bu seçim, ilk bakışta “sinek çalıyor” hareketini okunur kılmayı dekor ayrıntısının
önüne koyuyor.

V03 değerlendirmesinde veri anlamı taşımayan dairesel platform ve halo çizgileri
de kaldırıldı. Temel kompozisyon sinek, synth ve iki monitöre indirildi.

İlk hareket-only Blender rig kanıtı eklendi. Modelin 69 parçalı gerçek eklem
hiyerarşisi sahneye taşındı; mevcut test edilmiş IK ile dört ayak sabitlenip ön
iki ayak tuşlara sürüldü. 145 karelik sessiz önizlemede tuş basımı, gövde ağırlık
aktarımı ve asimetrik anten/baş/abdomen/kanat ikincil hareketleri bulunuyor.
Devre veya müzik verisi bu aşamada animasyona bağlanmadı.

Aynı animasyona dört kayıt kamerası ve zaman çizelgesi kesmeleri eklendi: geniş
stüdyo, ayak/tuş makrosu, önden performans ve üstten deney görünümü. Yakın plan
kameraları hoparlörlerin görüşü kapatmayacağı şekilde doğrulandı. Blender görüntüsü
ile mevcut beyin/motor devresi panelini aynı Reel arayüzünde birleştirmek için
ortak saat olarak kaydedilmiş take + video playhead yaklaşımı seçildi; bu veri
bağlantısı animasyon kabulünden sonraki aşamadır.

Tuş temasını yakın planda okunur kılmak için basılan beyaz tuşlara ortak, yumuşak
buz mavisi vurgu atandı. Vurgu yalnız basınç varken görünür ve bırakıldığında
normal fildişi rengine döner; koyu veya yüksek parlaklıklı bir efekt kullanılmadı.

V04 çevre sürümünde sade oda hissi için dikdörtgen halı, süpürgelikler ve tek
karanlık pencere eklendi; performans çevresine küçük dekorlar doldurulmadı. V02
hareket kanıtı 12,5 saniye ve 376 kareye uzatıldı. Üç ifade arasındaki dinleme
durakları, doğrudan tuş geçişleri ve daha yavaş ağırlık dönüşü eklendi. İlk çoklu
kamera denemesinden sonra otomatik kesmeler kaldırıldı; varsayılan çekim tek sabit
geniş kamera oldu, diğer kameralar yalnız elle kullanım için korundu. Tam kare render kontrolünde bulunan ani gövde
merkezleme ve tuş bırakma geçişleri yumuşatıldı. Son poz önbelleğinde maksimum IK
hatası yaklaşık `0,018 mm` oldu.

Blender ile nöral panelin senkronunun kayıt sırası netleştirildi: önce tek take
dosyasında nota olayları ve nöral kareler dondurulacak, ardından Blender aynı take
ile render edilecek. Web sayfasında video zamanı aynı kaydın nöral karelerini
seçecek. Böylece önceden render kullanmak farklı bir beyin hareketi göstermeyecek;
ancak yeni veya canlı bir take, yeni render ya da Three.js canlı modu gerektirecek.

## 2026-09-19 — İlk neural take–Blender köprüsü ve sade operatör arayüzü

Oda v05'te yeniden yönlendirildi: arka duvar sineğin arkasına, yan duvar sağına
alındı ve ana kameranın bulunduğu ön taraf açık bırakıldı. Hoparlörler önden
kadrajda sinek ile tuşları kapatmayacak şekilde geriye ve iki yana taşındı.

İlk kayıtlı-take Blender köprüsü çalıştırıldı. Doğrulanmış Circuit / Raw / seed
1337 kompozisyonundaki aynı nota ve altı motor aktivitesi 30 FPS'te 721 poz
karesine örneklendi; 53 notanın tamamı erişilebilir bir bacağa atandı. Ön, orta
ve arka bacaklar nota veya destek/denge hareketine katılıyor. Üretilen hareket
insan tasarımı sinematik eşlemedir; biyolojik hareket rekonstrüksiyonu değildir.
`fly_studio_neural_take_v01.blend` bu veri kaynağını dosya özelliklerinde taşır.

Web operatör düzeni sadeleştirildi. Normal akış Connect → Prepare → Enable →
Play durumlarını ayrı bir düğme yığını yerine tek bağlama duyarlı `Next action`
düğmesinde gösteriyor. Manuel stimulus, tek tek workflow düğmeleri, routing ve
referans cümlesi kapalı gelişmiş bölümlerde korunuyor. Blender performansı geniş
sol ana sahneyi, beyin/devre yolu/altı motor çıkışı ise sabit sağ bilgi panelini
kaplıyor. Three.js artık varsayılan değil, yalnız canlı debug seçeneği. Veri-bağlı
Blender take 640×360 / 15 FPS / 360 karelik GIF olarak render edildi; toplam GIF
süresi kümülatif centisecond zamanlamasıyla tam 24,00 saniye. Sol animasyon ile
sağdaki 480 neural örnek aynı take ve ortak tekrar saatini kullanıyor. Sonraki MP4
yalnız pause/seek kontrolünü iyileştirecek. Sandbox dışında UDP/HTTP testleri
dahil 63 otomatik test geçti.

Arayüz için Ableton Learning Synths, Virtual Fly Brain, FlyBrainLab, Visuell ve
Sound Machine gerçek tarayıcı görünümleri karşılaştırıldı. Kullanıcı, Visuell'in
büyük performans yüzeyi + dar sağ kontrol sütunu şemasını seçti. Yeni düzen ana
sahneyi solda baskın tutuyor; sağ sütunda kendi ölçülmüş soma koordinatlarımızdan
çizilen beyin görünümü ve her zaman erişilebilir tek `Next step` kontrolü var.
Virtual Fly Brain'den veri veya görsel varlık kopyalanmadı; yalnız bilimsel bilgi
hiyerarşisi örnek alındı. Ableton örneğinden de panel şablonu değil, rengin işlev
anlamı taşıması ilkesi alındı. Gelişmiş ayarlar iki kapalı çekmecede tutuldu ve
63 otomatik test yeniden geçti.

Blender take daha sonra tarayıcıya gerçek GLB sahnesi olarak taşındı; önceki GIF
ve video katmanı ana görünümden çıkarıldı. Resmî Three.js r169 `GLTFLoader` ve
`BufferGeometryUtils` modülleri sabitlenip kaynak hash'leri kaydedildi. Temiz bir
Blender içe aktarımında 160 mesh, dört kamera ve 165 animasyon kanalı doğrulandı.
Tarayıcı kabulünde sol stüdyo ile sağ nöral panelin zamanı aynı anda ilerledi,
önizleme durdurma/devam ettirme çalıştı ve GLB güvenli statik dosya testinden
geçti. Ana arayüz üç duruma sadeleştirildi: Ableton, Music, Perform.

İlk ses yönü karanlık, yavaş gelişen pad + yumuşak transient olarak seçildi.
Kullanıcının istediği `Reward`, `Reject`, `Generate variation` düğmeleri gelecek
tercih öğrenmesi aşamasına kaydedildi; mevcut devre hâlâ ödülle veya ses
dinleyerek öğrenmiyor.

20 Eylül'de kayıt arayüzü görsel okunabilirlik için yeniden düzenlendi. Ana yüzey
açık ve tek turkuaz vurgu rengine geçti; sağ sütunda yalnız nöral aktivite kaldı,
Ableton bağlantısı ve ayarlar sahnenin altına taşındı. Aktif nota sırasında ilgili
bacak, fiziksel tuş, motor satırı ve `Left front → F6` biçimindeki kısa açıklama
aynı renkle eşleşiyor. Video başlığı arayüze eklenmedi; kullanıcı bunu kurguda
ekleyecek.

Aynı gün ikinci görsel kontrolde tarayıcı GLB sahnesine sıcak sarı ana ışık, amber
dolgu ve daha açık oda malzemeleri eklendi. Üst marka yalnız `ATĒŞ · 001` olarak
sadeleştirildi ve sahne içindeki `Saved take` etiketi kaldırıldı. VFB'nin şeffaf
anatomik bağlam yaklaşımı örnek alındı; mevcut panel kendi 880 ölçülmüş soma
konumunu daha büyük ve daha kontrastlı gösteriyor, bunu tam beyin yerine açıkça
motor-devre alt kümesi olarak etiketliyor. VFB varlığı kopyalanmadı.

Sahne hareketinde gövdeyle birlikte kayan destek ayakları kaldırıldı. Orta ve
arka bacaklar gövde sağa-sola ilerlerken iki çapraz çift halinde adım atıyor;
baş bakışı, antenler ve abdomen ikincil hareketleri görünür olacak kadar
güçlendirildi. Tarayıcı kamerası sürükleme ve yakınlaştırmaya açıldı, başlangıç
kadrajı hafifçe genişletildi ve bir sıfırlama düğmesi eklendi. Görsel kabul take'i
Circuit / Scored sürümüne geçti: görünen 25 tuş içinde 11 çoklu-nota anında ön ve
orta bacaklar akorları paylaşırken arka bacaklar ağırlıklı olarak destek rolünde
kalıyor. Ableton'daki bas partisi duyuluyor fakat kompakt klavyede çalınıyormuş
gibi gösterilmiyor.

## 2026-09-20 — Dark Neural ilk müzik üretim paketi

İlk Reel müzik üretimi için `Scored` yol eski serbest C minör akor yatağından
sekiz ölçülük D minör merkezli `dark-neural-v1` profiline geçirildi. Bölümler
anchor, explore, tension, release ve home olarak sabit; bölüm içindeki izinli
akor nöral gerilim ortalamasına göre seçiliyor. Her akor vuruşu dört görünür
fiziksel tuş kullanıyor. Bas ve yalnız yüksek tension + burst birleşiminde çıkan
beşinci gerilim sesi Ableton MIDI'sinde var fakat animasyonda görünmez; sahte ayak
teması üretilmiyor. Seed 1337 yerel erişim raporu 49 fiziksel olayın 45'ini bir
bacağa atadı; önceki scored rapordaki büyük oktav sıçramalarını kaldırmak için
motif iki oktavlık kompakt performans aralığına alındı.

Synth otomasyonuna parametre başına `smooth` eğrisi ve zaman sabiti eklendi.
Varsayılanlar energy 450 ms, left/right 700 ms, hind/front 1200 ms. Bu katman
MIDI zamanlamasını değiştirmiyor; yalnız OSC parametre hareketini yumuşatıyor.
Yeni MIDI, eşik, fiziksel/görünmez nota ve smoothing davranışı otomatik testlere
eklendi. Mac'te Live ve seçilecek synth ile işitsel kabul henüz yapılmadı.

Beyin paneli için sonraki görsel karar da kaydedildi: lisansı doğrulanmış bir
tam-beyin referans hacmi soluk arka plan olabilir; projenin ölçülmüş motor alt
ağı ön planda kalır ve rengi simüle aktiviteyle değişir. Bu iki katman etiketle
ayrılacak, motor alt ağ tam beyin diye sunulmayacaktır.

## 2026-09-20 — AI devralma ve ilk Reel çalışma sırası

Kullanıcının kısa usage bütçesi nedeniyle yeni ChatGPT/Codex/Claude oturumlarının
sohbet geçmişine bağlı kalmadan devam edebilmesi için
`docs/AI-HANDOFF-2026-09-20.md` oluşturuldu. Dosya kirli çalışma ağacını koruma
uyarısını, zorunlu okuma sırasını, bilimsel sınırları, Dark Neural MIDI
kurallarını, Live senkronunu, eski 24 saniyelik GLB ile yeni sekiz ölçülük take
ayrımını, doğrulama durumunu ve kopyalanabilir başlangıç promptunu içeriyor.

İlk Reel için kayıt biçimi tek seferlik sekiz ölçü olarak korundu; uygulama Live
klibinde loop'u kapatıyor ve sekizinci ölçüde duruyor. Sürekli loop ancak neural
replay saatini de açıkça tekrar ettiren ayrı bir özellik olarak eklenecek. Nihai
synth yolu Serum'u Ableton Instrument Rack içindeki üç sabit makroya bağlamak
olarak seçildi: Neural Timbre, Neural Motion ve Neural Space. Preset ve macro
derinlikleri kullanıcıyla gerçek dinleme sırasında kabul edilecek; mevcut kişisel
Operator config dosyası otomatik ezilmeyecek.

## 2026-09-20 — Apple Silicon Live kabulü

Push sonrasında gerçek Mac Live 12.2 kabulü tamamlandı. Live 104 BPM, 4/4 ve D
minor olarak ayarlandı; yerleşik Operator `Analog Slow Sweep Pad` ile Circuit +
Dark Neural + seed 1337 klibi üretildi. Klip 54 MIDI notası içerdi, Live'dan tam
geri okundu ve 32 beat sonunda loop etmeden durdu. Energy → Osc-B Level,
left/right → Filter Freq ve hind/front → Filter Res eşlemelerinin yazma/geri
okuma testleri geçti; değerler tur sonunda geri yüklendi.

Set yerel ve Git dışında `ableton/EXP-001 Project/Fly Producer Reel 001
Project/Fly Producer Reel 001.als` konumuna kaydedildi. Live'ın Plug-Ins listesi
boştu; Serum bu Mac'te kurulu veya taranmış görünmedi. Bu nedenle Operator testi
teknik uçtan uca kabul sayılır, nihai Reel tını kabulü sayılmaz.

# Proje kararları

[Dizin](index.md) · [Açık sorular](acik-sorular.md) · [Günlük](log.md)

13 Eylül 2026 değerlendirmesi. Kullanıcının bildirdiği tercihler ile araştırmadan çıkan öneriler aşağıda ayrıdır. Öneriler henüz çalıştırılmış özellikler değildir.

| Karar | Statü | Gerekçe / ne değiştirir? |
|---|---|---|
| İngilizce anlatım, uluslararası kitle | Kullanıcı tercihi | Senaryo ve ekran dili İngilizce; çalışma notları Türkçe |
| Live 12.4.3; Suite beta kurulmayacak | Kullanıcı kısıtı | Extensions bağımsız MIDI yolunu gerektiriyor |
| İlk ortam Windows | Öneri | Mevcut Live ile tek bilgisayarda çalışabilir; Mac'e MIDI taşıma aşaması yok |
| Mac'i Metal motoru seçilirse değerlendir | Koşullu öneri | CyberFly Apple Silicon'a özel hesaplama yolu sunuyor |
| İlk model küçük ölçülmüş motor alt ağı | Aday | Daha küçük entegrasyon işi; kapsam videoda doğru açıklanmalı |
| Önce sound design, ardından notalar | Öneri | Sabit nota cümlesi tınıdaki katkıyı anlaşılır kılar |
| İlk kontrol MIDI CC | Öneri | Suite/Max for Live gerektirmeyen temel yol; parametre erişimi test edilecek |
| 3B panel ve gerçek etkinlik bağlantısı | Tasarım hedefi | Video ve teknik kanıt aynı kayıt verisinden beslenir |
| Neuroglancer açıklayıcı anatomi kaynağı | Öneri | İlk müzik bağlantısını bloklamaz |
| Mevcut @atesisme hesabı | Öneri | Artist kimliği ve deney serisi birlikte büyüyebilir; hesap durumu bilinmiyor |
| Tek büyük lansman yerine küçük seri | Öneri | Aynı süreç malzemesinden birden çok öğrenme fırsatı |
| OBS + WAV + durum/komut günlüğü | Tasarım hedefi | Sonuç sesi korunur, süreç ve yeni kamera açıları kaybolmaz |
| İlk/yaşayan/bilinçli/öğrendi iddiaları koşullu | Araştırma sonucu | Müzik öncülü ve simülasyon/öğrenme ayrımı var |

Yeni kanıtla karar değişirse ilgili satıra tarih ekle ve [log](log.md) içinde gerekçeyi sakla. Eski koşulları sessizce unutturma.

## 14 Eylül 2026 — Uygulanan güncelleme

Önceki MIDI CC başlangıç önerisi değiştirildi: Windows, Node.js, değişmeden alınmış Fly Lab çekirdeği ve AbletonOSC kullanıldı. Beta veya sanal MIDI sürücüsü gerekmiyor. Gerçek üç parametre testi geçti. Operator seti Suite gerektirir; köprü başka synth ile normal Live sürümlerinde de kullanılabilir. UR12 şu anda yok. Detaylar: [Fable incelemesi](../../FABLE-REVIEW-2026-09-14.md), [yerel sonuçlar](../../SETUP-RESULTS.md), [S33](sources/S33-abletonosc.md), [S34](sources/S34-windows-midi.md).

## 16 Eylül 2026 — Reels için 3B üretim kararı

Mevcut 2B sinek-piyano görünümü zamanlama doğrulama aracı olarak kalacak; yayın görseli sayılmayacak. İlk incelemede Blender replay ana yol seçilmişti. Aynı gün bulunan EPFL `fly-svg-maker` projesi, NeuroMechFly mesh'lerini ve JavaScript FK/IK sistemini doğrudan Three.js içinde sunduğu için karar güncellendi: mevcut web arayüzündeki canlı Three.js sahne ana yol, Blender ise isteğe bağlı sinematik replay olacak. İlk renderer kararlı WebGL yolunu kullanacak; WebGPU daha sonra ölçülecek. Bu karar 18 Eylül'de aşağıdaki yaratıcı öncelikle yeniden daraltıldı. NeuroMechFly + MuJoCo fizik tabanlı ikinci sürüm adayıdır. [Güncel 3B iş akışı](gorsellestirme.md#seçilen-yol-canlı-kontrol-için-threejs--ana-reel-sahnesi-için-blender), [S36](sources/S36.md), [S37](sources/S37.md).

## 18 Eylül 2026 — Blender karakter ve stüdyo önceliği

Canlı Three.js görünümü bağlantı, telemetri ve zamanlama doğrulama aracı olarak korunur. Ana Reel görseli için Blender seçildi: ilk sahne rig'li tek sinek, piyano/synth, bilgisayar ve bilimsel-müzikal bir stüdyo içerir. Kaydedilmiş nota, aktivite ve synth seçim olayları Blender'a aktarılır; beden hareketleri rig/IK ve hazırlanmış geçiş animasyonlarıyla doğal hâle getirilir. İlk davranış akışı piyano çalma, dinleme, bilgisayara geçme, synth/preset seçme ve yeni sesle geri dönmedir. Çoklu sinek grubu, davul/gitar ve nikotin/dopamin metaforu sonraki aşamadır. [Güncel 3B iş akışı](gorsellestirme.md#seçilen-yol-canlı-kontrol-için-threejs--ana-reel-sahnesi-için-blender).

## 19 Eylül 2026 — Performans odaklı web arayüzü

Ana web düzeni Visuell'deki performans önceliğini izler: geniş Blender/3B sahnesi
solda, dar neural activity ve çalışma akışı sütunu sağdadır. Ableton Learning
Synths'ten yalnız anlam taşıyan renk kullanımı, Virtual Fly Brain'den yalnız
bilimsel katman hiyerarşisi alınır; üçüncü taraf beyin görseli veya UI varlığı
kopyalanmaz. Sağdaki beyin görünümü projenin kendi 880 ölçülmüş soma konumunu ve
simüle aktivitesini çizer. Normal kullanıcı akışı tek `Next step` düğmesinde
kalır; mapping, stimulus ve tanılama kontrolleri varsayılan olarak kapalıdır.

## 19 Eylül 2026 — Canlı GLB stüdyosu, ilk ses ve ertelenen ödül akışı

İlk Reel'in ana web görüntüsü artık Blender videosu veya GIF'i değildir.
`fly_studio_neural_take_v01.blend` sahnesi GLB olarak dışa aktarılır ve mevcut
Three.js r169 renderer'ında canlı oynatılır. Blender'ın hero kamerası, 160 mesh
ve 165 nesne animasyonu korunur. Sol sahne ile sağdaki 480 nöral kare aynı
24 saniyelik kayıtlı take saatini izler; bu, başka bir take'in animasyonunun
kendiliğinden üretildiği anlamına gelmez.

İlk synth karakteri kısa pluck yerine yavaş gelişen, karanlık bir pad olacaktır.
Tuş temasını duyulur tutmak için pad'in başında yumuşak ve kısa bir transient
korunur. İlk 3–4 saniyede yalnız sineğin motifinin duyulması, ardından insan
yapımı davul ve basın girmesi planlanır.

`Reward`, `Reject` ve `Generate variation` kontrolleri gelecek aşamaya kaydedildi;
ilk Reel'i bloklamaz. Bu kontroller önce kullanıcının seçtiği varyasyonları
saklayan bir tercih katmanını yönetecektir. Ses geri beslemesi, değişen sinaptik
ağırlıklar ve doğrulanmış öğrenme ölçütü eklenmedikçe sistem biyolojik öğrenme
veya dopamin öğrenmesi olarak adlandırılmayacaktır.

## 20 Eylül 2026 — İlk Reel için Dark Neural müzik profili

İlk kayıt `Scored` modunda sekiz ölçü, 4/4 ve önerilen 104 BPM olarak sabitlendi.
Normal akor dört fiziksel/görünür tuştan oluşur. Armonik yol insan yazımı sınırlı
bir durum grafiğidir; her bölümdeki seçim, simüle nöral `hindFront`, `energy` ve
`burst` özelliklerinden hesaplanan gerilime en yakın izinli akordur. Gerilim ve
burst sabit eşikleri birlikte aşarsa düşük velocity'li beşinci ses Ableton'da
duyulur fakat sineğin basmadığı açıkça `physical:false` ve `visible:false` olarak
kaydedilir. Bas partisi de aynı nedenle işitsel arka katmandır.

Velocity sınırları insan tasarımıdır: akor 56–82, motif 62–104, bas 46–70,
gerilim sesi 28–52. Nöral onset zamanları scored modda sekizlik grid'e alınır;
akor vuruşu sırasında beşinci fiziksel temas oluşturulmaz. Energy, left/right ve
hind/front synth kontrollerinin canlı hareketleri sırasıyla 450, 700 ve 1200 ms
ile yumuşatılır. Aralıklar synth parametresi başına yapılandırılır; Serum/başka
VST için kesin makro hedefleri gerçek ses kabulünde seçilecektir.

Sağ nöral görünümde ileride tam-beyin **referans anatomisi** arka katman,
mevcut 880 konumlu motor-alt-ağ nöronu ise aktiviteye göre renk değiştiren ön
katman olacaktır. Renk kırmızıya sabitlenmez. Referans veri ve lisans
doğrulanmadan bu katman tam beyin verisiymiş gibi gösterilmeyecektir.

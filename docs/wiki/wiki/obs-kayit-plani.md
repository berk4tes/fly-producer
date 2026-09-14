# OBS — süreç, ses ve Reels kayıt planı

> **14 Eylül 2026 güncellemesi:** Başlangıç uygulandı. İlk yol Windows + aynı JS çekirdeği + AbletonOSC oldu; sanal MIDI sürücüsü gerekmedi. Güncel kurulum ve Fable düzeltmeleri [burada](../../FABLE-REVIEW-2026-09-14.md), test sonuçları [burada](../../SETUP-RESULTS.md). Aşağıdaki 13 Eylül planında MIDI/Python veya henüz kurulum yapılmadığını söyleyen bölümler tarihsel öneridir.


[Dizin](index.md) · [Senaryolar](reels-senaryolari.md) · [Deney günlüğü](deney-ve-kayit.md)

İlk günden kayıt al; bütün çalışma gününü en yüksek kalitede çekmek zorunda değilsin. Tekrarı olmayan ilk tepkileri ve hataları süreç kaydıyla, paylaşılacak temiz performansı ayrı çekimle sakla. Aşağıdaki profil öneridir; GPU, ses kartı ve OBS sürümün henüz bilinmiyor.

## Başlangıç profili

OBS'de ayrı bir profil ve sahne koleksiyonu oluştur: Fly Producer. Mevcut yayın ayarlarını bu deneyin ayarlarıyla karıştırmamak için kopyadan başlamak pratik olur.

| Ayar | İlk öneri |
|---|---|
| Kayıt türü | Yerel kayıt; Output Mode: Advanced, Recording: Standard |
| Canvas / Output | Monitörün 1440p ise 2560×1440; değilse doğal çözünürlükten 1920×1080 gibi uygun bir boyut |
| FPS | Süreç için 30; 3B yakın çekimde ancak birlikte performans testi geçerse 60 |
| Biçim | MKV; editöre almadan File → Remux Recordings ile MP4 |
| Encoder | Donanım destekliyorsa H.264; aşağıdaki GPU seçeneği |
| Ses | 48 kHz, stereo; OBS ile Live/ses kartında mümkünse aynı örnekleme hızı |
| Ses kayıt izleri | 1: dinleme karışımı, 2: Ableton, 3: mikrofon |
| Sıkıştırılmış kayıt sesi | AAC 320 kbps/iz başlangıç önerisi; temiz müzik ayrıca WAV |
| SDR renk | Normal SDR iş akışı; HDR'ı sırf kalite için açma. NV12, Rec.709, limited başlangıç önerisi |

1080p ekranı 1440p'ye büyütmek ayrıntı üretmez. Uzun süreç çekimi yatay olabilir. Reels için editörde **1080×1920** ayrı kadraj oluştur; tüm yatay masaüstünü küçültüp dikeye koyma. Temiz görsel paneli ayrıca dikey çekmek de mümkün. Standart OBS kaydında her görüntü kaynağı otomatik ayrı video dosyasına kaydedilmez; sonradan yüzünü bağımsız taşımak istiyorsan ayrı telefon kaydı veya önceden planlanmış kaynak kaydı gerekir.

MKV ve remux için [OBS kayıt rehberi](https://obsproject.com/kb/standard-recording-output-guide). Yeni OBS sürümlerindeki Hybrid MP4 da kesintilere dayanıklılık amacıyla tasarlanmıştır; “her MP4 kaydı bozulur” genellemesi doğru değil. Burada MKV seçimi alışılmış editör akışı içindir. [Biçim karşılaştırması](https://obsproject.com/kb/audio-video-formats-guide).

## Encoder seçimi

NVIDIA varsa NVENC H.264 ile CQP **20** başlangıcını dene. Keyframe 2 saniye, P5, High Quality, Two Passes / Quarter Resolution, High profile, Look-ahead kapalı, Adaptive Quantization açık, B-frames 2. Menüler sürüme göre farklı adlandırılabilir. AMD'de H.264/CQP 20 ve Quality; Intel Quick Sync'te ICQ 20/TU4 başlangıcı kullanılabilir. Bunlar OBS'nin kalite aralıklarından seçilmiş önerilerdir. [Resmî encoder tabloları](https://obsproject.com/kb/advanced-recording-settings-guide).

Donanım encoder'ı yoksa Simple moddaki kayıt kalite önayarını veya ölçerek x264 veryfast/CRF 20'yi dene. Ses işlemcisine yük binerse 1080p30'a dön. CQP/CRF küçüldükçe kalite ve dosya boyutu artar. Yayınlar için verilen sabit düşük bitrate değerlerini masaüstü arşiv kaydına otomatik taşıma.

Simülasyon WebGPU kullanıyorsa OBS ve 3B panel aynı GPU'nun kaynaklarını paylaşır. Ses takılırsa önce sahneyi sadeleştir, nokta sayısını azalt, 60'tan 30 FPS'e geç. Bu adımlar yetmezse encoder ayarını hafiflet veya canlı panel yerine kayıt verisini sonradan çiz. Müzik için önemli olan kesintisiz ses ve doğru zamanlamadır.

## Ses yönlendirme: önce hangi yol çalışıyor?

1. Live'da kısa bir loop çal. OBS'de bir Application Audio Capture kaynağına Live'ı seç veya sürüm destekliyorsa Window Capture içindeki audio seçeneğini dene.
2. 30 saniye gerçekten kaydet ve dosyayı açıp dinle. Kulaklığında Ableton duyman, OBS dosyasında ses olduğu anlamına gelmez.
3. Bu kaynak işe yarıyorsa aynı sesi Desktop Audio ile ikinci kez toplama. Mikrofonu ayrı kaynak yap. [OBS uygulama sesi belgesi](https://obsproject.com/kb/application-audio-capture-guide).
4. ASIO çıkışında ses gelmiyorsa ses kartının **loopback** özelliğini kontrol et. Varsa Live çıkışını onun loopback çiftine yönlendirip OBS'de ilgili giriş kaynağını seç. Kanal adı ses kartına göre değişir.
5. Loopback yoksa uygun bir uygulamalar arası ses köprüsünü seçmek gerekir. Ableton, VoiceMeeter gibi sanal yönlendirme yollarını belgeliyor; kesin kurulum ses kartı ve mevcut sürücü öğrenildikten sonra seçilecek. Windows ses karıştırıcısında seçilen her sanal kablonun ASIO master'ı otomatik yakalayacağını varsayma. [Ableton yönlendirme rehberi](https://help.ableton.com/hc/en-us/articles/360010526359-How-to-route-audio-between-applications).

OBS-ASIO gibi bir giriş eklentisini eklemek de her ASIO çıkışını otomatik erişilebilir yapmaz; giriş/loopback rotası hâlâ gerekir. Şimdilik eklenti satın almak veya sürücüyü değiştirmek başlangıç koşulu değil. Ses kartının modeli bu seçimi netleştirecek.

## Ayrı ses izlerini kurmak

Output → Recording'de 1, 2, 3 izlerini etkinleştir. Advanced Audio Properties içinde şu matrisi uygula:

| Kaynak | İz 1 | İz 2 | İz 3 |
|---|---|---|---|
| Ableton / loopback | Açık | Açık | Kapalı |
| Mikrofon | Açık | Kapalı | Açık |

İz 1 hızlı izleme için karışım, iz 2 ve 3 kurgu için ayrık seslerdir. Editörde karışım ile ayrık izleri aynı anda çalma; müzik ve konuşma iki kez duyulur. Bazı medya oynatıcıları yalnız seçili tek izi çalar; testte hem editörde hem oynatıcıda kontrol et.

Konuşmada yaklaşık -12 ile -6 dBFS peak payı başlangıç olabilir; sabit kalite standardı değildir. Müzikte clipping oluşmasın. Karşılaştırmalarda daha yüksek sesin tercih yaratmasını azaltmak için algılanan seviyeleri yaklaştır; hangi gain değişikliğini yaptığını not et. İzleme dönüşünü loopback'e tekrar göndererek yankı/feedback oluşturma.

Ableton içinde ayrıca bir ses kanalına Resampling veya uygun iç yönlendirmeyle performansı gerçek zamanda kaydet. Geri besleme yaratmayacak monitor/routing seç. 48 kHz / 24-bit WAV dışa aktarımı temiz müzik kaydı için önerilir. Sonradan “yeniden çal ve export et” aynı stokastik çıktıyı garanti etmez; asıl canlı take'i sakla.

## Üç sahne yeterli

- **WORK:** kod/deney paneli veya Ableton, mikrofon; uzun süreç kaydı. İlgili pencere yakalama ile gereksiz masaüstü alanını azalt.
- **PROOF:** aktivite paneli, üç büyük parametre ve küçük synth bölümü. Canlı model/karşılaştırma koşulu okunur.
- **PERFORMANCE:** sonuç sesi ön planda; 3B ve değerler, okunabilir temiz kadraj. Uzun anlatım yok.

Başlat/durdur, mikrofon sustur ve sahne değişimi için Live kısayollarıyla çakışmayan tuşları seç. Replay Buffer'ı istersen 120–180 saniye başlangıcıyla dene; RAM sınırı yüksek hareketli sahnede gerçek tutulabilen süreyi azaltabilir. Önce dene. Buffer kaydetme tuşuna basılmadan içerik kalıcı dosya değildir. Önemli oturumlarda normal kayıt ana kaynak olsun.

## Her oturumda uygulanacak plan

**Başlangıç:** Deney kimliğini sesli söyle ve ekranda göster. Hedefini bir cümlede kaydet. Live'dan kısa, keskin bir sync sesi çal; görüntüde olay işareti de görünür olsun. Bu işaret OBS, WAV ve telemetri zamanlarını eşleştirmeye yardımcı olur.

**Çalışırken:** İlk bağlantı, ilk bozuk ses, ilk iyi sonuç ve değişen varsayım anlarını kaydet. Önemli anda “marker: first filter response” gibi kısa bir not söyle veya oturum şablonuna dosya zamanını yaz. Her tuş vuruşunu montaja taşımak gerekmiyor.

**Biterken:** 30–60 saniye sonuç değerlendirmesi, ardından 2–3 kısa temiz performans çekimi. Dosyaları deney kimliğiyle ilişkilendir. Kesintisiz kaynak take ile kesilmiş sosyal video ayrı kalsın.

## İlk 20 dakikalık doğrulama

Süre bizim test önerimizdir: Live, simülasyon ve görsel birlikte açıkken kayıt al. Başında ve sonunda aynı sync işaretini üret. Dosyada sesin varlığını, stereo kanalları, ayrık izleri, çatırdama ve zaman kaymasını kontrol et. OBS Stats'ta render/encoding lag'ı izle; varsa önce yükü azalt. Görüntü iyi görünürken Ableton sesi bozulabilir, ikisini birlikte dinle.

Kayıt boyutunu bu testten ölç. Örneğin gerçek ortalama bitrate 25 Mbps olursa yaklaşık 11,25 GB/saat video çıkar; CQP'de bitrate sabit değildir. Büyük kayıtlar için yerel yeterli boş alan ve oturum sonrası ikinci kopya planla. OBS profilini ve sahne koleksiyonunu başarılı testten sonra dışa aktarıp sakla.

Reels export için H.264/AAC, 1080×1920, kaynakla uyumlu 30 FPS başlangıç seçimi uygundur. Nihai metni telefonda izle; müziği telefon hoparlörü ve kulaklıkta dinle. Yükleme kalitesi seçeneği hesabında varsa kontrol et. Caption, ses etiketi ve kapak tamamlanmadan yayın testini gerçek yayınla karıştırma.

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

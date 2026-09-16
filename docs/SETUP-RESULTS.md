# Yerel kurulum ve doğrulama

16 Eylül 2026. Bu sayfa tamamlanan işi ve kalan sınırları kaydeder.

| Parça | Sonuç |
|---|---|
| Sistem | Windows 11 25H2, build 26200; Node 24.11.1 |
| Live | 12.4.3 Suite; mevcut Realtek ASIO, 48 kHz |
| AbletonOSC | User Library/Remote Scripts altında kuruldu, Live'da seçildi; localhost'a bağlandı |
| Parametre testi | Osc-B Level hedefleri 0.53 / 0.65 / 0.77; gerçek geri okuma ile üçü de geçti |
| Canlı simülasyon | 33.85 model saniyesi; 1626 parametre komutu, 933 geri okuma kaydı |
| Üç kontrol | Osc-B Level, Filter Freq, Filter Res; hepsinde değişen geri okuma mevcut |
| Kayıt | EXP-001_2026-09-14T06-43-27-718Z; kapanış kaydı var: true |
| Ekran | Gerçek soma konumları, aktivite çubukları, zaman, spike, seçilmiş parametreler tarayıcıda görüldü |
| Live seti | ableton/EXP-001 Project/EXP-001.als; Operator ve 16 sabit nota; çalma ve durdurma doğrulandı |
| Ses | Live'da nota döngüsü oynadı; sesin estetik kalitesi dinleyerek değerlendirilmedi |
| OBS/WAV | Henüz kaydedilmedi; ses yakalama doğrulaması gerekiyor |
| Neural Free Run | Circuit + Raw + seed 1337; 12 ölçü / 24 s / 53 nota; gerçek Live konumuyla tek tur geçti |
| Otomatik bitiş | waiting → playing → off; synth değerleri başlangıca döndü, hata boş |

[Parametre testi](evidence/connection-test.json), [canlı deney özeti](evidence/live-run-summary.json), [yalnız model benchmark'ı](evidence/model-benchmark.json). Tam telemetri takes/ içinde yereldir; GitHub'a büyük kayıtlar gönderilmez.

Otomatik testler veri hash'i, ham sinaptik temas sayısı, zaman adımı tutarlılığı, girdinin devreyi etkilemesi, OSC paketleri/UDP yanıtı/zaman aşımı/port kurtarma ve parametre sınırlarını kapsar. Bunlar bir biyolojik modelin doğruluğunu veya müzikal yararlılığını kanıtlamaz.

Son entegrasyon kontrolünde üç parametrenin tamamı ayrı ayrı tarandı ve geri okumayla geçti. Dolu klibi koruma, kayıtlı eşlemeyi geri yükleme, dış Origin isteğini reddetme, sabit kontrol koşulu, yeni take'in model zamanını sıfırlaması ve etkinleştirilmeden Live'a çıkış vermeme doğrulandı. [Entegrasyon kanıtı](evidence/integration-check.json). Sekiz otomatik test de geçti; bunlardan biri sabitlenen motor/veri/lisans dosyalarının tamamının hash'ini denetler.

Sonraki doğrulama: OBS + WAV senkronu ve gerçek müzikal A/B. Durmuş/bağlantısı kapalı model ile panelin hazır bırakılması normaldir.

16 Eylül kabul testinde üç eşleme tekrar ayrı ayrı geçti. Neural Free Run'da 93 aktivite örneği işlendi; üç otomasyon p5–p95 aralığı kendi eşleme pencerelerinin yaklaşık %66–73'ünü kullandı. İlk deneme, bu AbletonOSC sürümünde bulunmayan `is_triggered` listener'ını ortaya çıkardı; klip durumu desteklenen sorgularla izlenecek şekilde düzeltildi ve aynı test başarıyla tekrarlandı. Ayrıntı: [entegrasyon incelemesi](INTEGRATION-REVIEW-2026-09-16.md), [makinece okunur kanıt](../evidence/neural-free-run-live-check.json).

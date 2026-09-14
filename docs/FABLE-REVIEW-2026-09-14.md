# Fable incelemesi ve uygulanan kararlar

Tarih: 14 Eylül 2026. Girdi: kullanıcının gönderdiği 13 Eylül tarihli analiz. Bu sayfa önceki wiki'nin başlangıç mimarisini günceller; eski kaynak notları tarihsel kayıt olarak korunur.

## Kabul edilen iyileştirmeler

1. **Önce ses parametreleri, AbletonOSC üzerinden.** [Resmî depo](https://github.com/ideoforms/AbletonOSC) Live 11+ desteğini, kontrol yüzeyi kurulumunu ve cihaz parametre API'sini belgeliyor. Windows ve kullanıcının Live 12.4.3 sürümünde yerel bağlantı testi geçti. Beta Extensions SDK veya Max for Live gerekmiyor.
2. **JS çekirdeğini yeniden kullan.** [Fly Lab'ın sabitlenen sürümü](https://github.com/Apolotary/fly-lab/tree/631ada7f1e074581ac986e91c7e68ad7074fedb1) içindeki brain.js, locomotor.js ve legdynamics.js değişmeden alındı. Fable'ın “tek 7 KB dosya” ifadesi bağımlılıklar ve uyarım katmanı nedeniyle eksik. Python portu ek doğrulama maliyeti getirirdi; şimdi yapılmadı.
3. **Ölç, kaydet, sonra anlat.** Gönderilen değer ile Ableton'ın geri okuduğu değer ayrı loglanır. İlk test melodisi sabit tutulur; devrenin etkisi parametrelerde aranır. İlk sürümde fixed/circuit koşulları var.
4. **Kısa bir ilk video hedefle.** İleri tam ağ ve öğrenme işlerini ilk ses denemesinin ön koşulu yapma. Kesin trend kapanış tarihi veya görüntülenme garantisi çıkarma.

## Düzeltilen veya ertelenen noktalar

- **Windows MIDI Services:** [Microsoft'un dağıtım ve sorun notları](https://devblogs.microsoft.com/windows-music-dev/windows-midi-services-rollout-known-issues-and-workarounds/) uyumluluk sorunlarının sürüme göre değiştiğini gösterir. “loopMIDI artık herkeste bozuk” sonucunu genelleştirmiyoruz. İlk sürüm sanal MIDI portuna ihtiyaç duymuyor. Nota çıkışı eklenince [resmî ücretsiz MIDI araçları](https://microsoft.github.io/MIDI/get-latest/) ve [loopback rehberi](https://microsoft.github.io/MIDI/kb/how-to-create-loopback-endpoints-using-tools/) kontrol edilecek. Sırf ihtimal üzerine sürücü veya Windows servisi değiştirilmedi.
- **UR12:** Kullanıcı kartın şu an yanında olmadığını belirtti. Mevcut Realtek ASIO ile bağlantı kuruldu. OBS ses yakalama rotası ayrıca doğrulanmalı; UR12 loopback mevcut kabul edilmiyor.
- **OSC hassasiyeti:** Mesajın float olması her synth parametresinin sürekli veya 0–1 olduğunu göstermez. Gerçek min/max okunur; quantized parametreler seçime sunulmaz. VST tarafında görünmeyen parametreler yine Live Configure gerektirebilir.
- **Kur yapma şarkısı devresi:** İlgi çekici ikinci araştırma kolu. Davranışın biyolojik olarak var olması, elimizdeki genel LIF modelinin doğal şarkıyı ürettiğini veya beste yaptığını kanıtlamaz. Gerekli devre seçimi, bağlantı kaynağı, dinamikler ve davranış ölçütleri henüz doğrulanmadı.
- **Tam ağ, neuPrint, neuVid, WSL/CUDA:** İlk deneme için gerekmediğinden kurulmadı. Yeni kaynaklar incelendi etiketiyle sırf Fable söyledi diye wiki'ye eklenmedi.
- **Python eşdeğerliği:** Toplam spike sayısının ±%5 uyuşması tek başına yeterli doğrulama olmazdı. Aynı JS çekirdeğiyle port gereğini ortadan kaldırdık; veri hash'i, zaman adımı tutarlılığı ve girdi etkisi test edildi.
- **Viral tarih/sayı iddiaları:** Fable'ın MaleCNS/trend tarihleri, 22 milyon görüntülenme ve “5 gün” penceresi bu kurulumda bağımsız doğrulanmış bulgu sayılmadı. Yayın takvimi bunlara bağlı değil.
- **Sosyal platformlar:** Reels için içerik hazırlanacak. Diğer platformlarda hesap açılmadı veya yayın yapılmadı.

## Güncel bağlantı

Node worker → üç sınırlı parametre → UDP/OSC → AbletonOSC → Operator. Panel SSE üzerinden gerçek simülasyon telemetrisi gösterir. HTTP ve OSC alıcısı yalnız 127.0.0.1'e bağlanır. AbletonOSC'nin indirilen kaynak kodunda tek yerel değişiklik, varsayılan dinleme adresinin 0.0.0.0 yerine 127.0.0.1 yapılmasıdır. Bu değişiklik simülasyon motoruna dokunmaz.

[Başlangıç rehberi](../README.md) · [Yerel sonuçlar](SETUP-RESULTS.md) · [Wiki](wiki/wiki/index.md)

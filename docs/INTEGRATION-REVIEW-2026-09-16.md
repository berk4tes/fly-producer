# Claude sonrası entegrasyon incelemesi — 16 Eylül 2026

Claude'un devraldığı Neural Free Run yaklaşımı doğru yöndeydi: notalar ve otomasyon aynı önceden hesaplanmış devre zaman çizgisinden geliyor; Circuit, Shuffled, matched Random ve Fixed kontrolleri ayrılmış; Raw ve Scored üretim mevcut. İncelemede güvenilir tekrar oynatma ve Live güvenliği için ek düzeltmeler yapıldı.

## Düzeltilenler

- Oynatma süresi komutun gönderildiği duvar saatinden değil Ableton klibinin gerçek `playing_position` değerinden ilerliyor. Quantized launch sırasında devre zamanı ilerlemiyor.
- Live'a yazılan MIDI yalnız nota sayısıyla değil perde, başlangıç, süre, velocity ve mute alanlarının tamamıyla geri okunup karşılaştırılıyor.
- Kaydedilmiş kompozisyonlar güvenli bir dosya listesiyle yeni oturumda geri kurulabiliyor.
- Çıkış açıkça etkinleştirilmeden Neural Free Run başlamıyor. Klip bitince veya kullanıcı durdurunca synth parametreleri yakalanan başlangıç değerlerine dönüyor.
- Tek değerli ve tam sıralı quantile hesabındaki enterpolasyon hatası düzeltildi.
- Eski Raw kayıtlarında kalmış Scored akor metadatası temizleniyor; Raw mod yanlış biçimde akor üretmiş görünmüyor.
- Bu bilgisayardaki AbletonOSC `is_triggered` listener'ı desteklemediği için klip durumu desteklenen sorgularla izleniyor.

## Gerçek Live kabul testi

- Set: Live 12.4.3 Suite, `EXP-001.als`, `1-Operator / Operator`.
- Eşlemeler: Osc-B Level, Filter Freq, Filter Res. Üçü de üç hedef değerde geri okumayla geçti.
- Üretim: Circuit + Raw + seed 1337; 12 ölçü, 48 beat, 24 saniye, 53 nota, 53 onset, 0 akor.
- Oynatma: `waiting → playing → off`; model zamanı 0.0–23.8 saniye, duvar süresi 26.229 saniye. Aradaki fark Live'ın quantized launch beklemesidir.
- Otomasyon geri okumaları: Osc-B Level 0.255–0.883; Filter Freq 0.318–0.793; Filter Res 0.264–0.697.
- Bitiş: running false, output false, playback false, error boş. Üç parametre başlangıç değerlerine birebir döndü.

Yapı artık yaratıcı geliştirmeye hazır. Henüz doğrulanmayan bölüm sesin estetik kalitesi, OBS/WAV kaydı ve nota zamanlamasına bağlı sinek karakter animasyonudur.


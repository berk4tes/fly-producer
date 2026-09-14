# EXP-001 — Sinek devresinden synth filtresine

[Dizin](../wiki/index.md) · [Başlangıç](../wiki/baslangic.md) · [Mimari](../wiki/mimari.md)

**Durum: PLAN. Çalıştırılmadı. Sonuç veya medya kaydı henüz yok.**

## Soru

Ölçülmüş küçük sinek motor devresinin çıkışı, Live 12.4.3 içindeki tek synth filtresini kontrol edip girdiye bağlı duyulur bir değişim yaratabilir mi?

## İlk yazılım kapsamı

Windows'ta çalışan küçük bir yerel uygulama: port seçme, tek CC test düğmesi, gerçek devre başlat/durdur/reset, girdi kontrolü, motor etkinliği ve gönderilen CC değeri, koşul etiketi, durum/komut kaydı. Önce tek filtre; bunun ardından üç parametre. Tam beyin, öğrenme ve tam aranjman bu deneyin kabul ölçütü değil.

## Sıra

1. Synth ve MIDI hattını sabit test değerleriyle doğrula.
2. Veri/kod sürümünü sabitle; devre sayımlarını kaydet.
3. Gerçek devre çıkışını sınırlandırılmış filtre değerine eşle.
4. Girdiyi değiştir; etkinlik, gönderilen değer ve sesi birlikte kaydet.
5. Aynı notalarda sabit/rastgele/devre koşullarını ayrı take'lerle karşılaştır.
6. Kaydedilmiş olay akışını tekrar oynat ve kontrol değerlerinin eşleştiğini doğrula.

## Kabul ölçütleri

- [ ] Port seçimi ve üç sabit CC değerinin beklenen filtre konumlarını vermesi
- [ ] Gönderilen komutun kaynağının model çıkışına kadar izlenebilmesi
- [ ] Girdi değişikliğinin kaydedilmesi ve sonucunun gözlenebilmesi
- [ ] Başlat/durdur/reset ve notaların kapanmasının çalışması
- [ ] Ekran, gerçek WAV ve telemetri için ortak kimlik/zaman işareti
- [ ] Live + model + OBS birlikteyken kabul edilebilir ses ve zamanlama
- [ ] Görüntünün gerçek kapsamı açıklaması: küçük devre, simüle etkinlik

Bu kutular yapılmadan işaretlenmez. Bağlantı testi için sentetik sinyal kullanılabilir; o take gerçek sinek deneyi diye sunulmaz.

## İlk Reel'e dönüşüm

Üç kontrol çalıştıktan sonra [pilot senaryo](../wiki/reels-senaryolari.md) kullanılabilir. Yalnız filtre çalıştıysa cümleleri “one knob / the filter” olarak değiştir. Projenin o anki durumunu anlatmak, çalışmamış üç kontrolü göstermeye çalışmaktan daha iyi bir hikâyedir.

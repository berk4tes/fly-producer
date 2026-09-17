# Sonraki oturum

Neural Free Run Windows Live setinde doğrulandı. Apple Silicon macOS kurulum yolu kod ve belgelerde hazırlandı; gerçek Mac Live geri okuması henüz yapılmadı. Sıradaki oturum önce Mac kabul testi, ardından nota zamanlamasına bağlı görsel ve ilk yaratıcı kayıttır.

- [ ] Mac'te Node, AbletonOSC ve Operator setini kur; `npm test`, `npm run doctor` ve uygulama kapalıyken `npm run live-test` çalıştır.
- [ ] Panelde üç Operator mapping testinin PASS olduğunu ve bir Neural Free Run klibinin tek tur tamamlandığını doğrula.

- [ ] OBS'de 30 saniyelik ekran + ses kaydı alıp geri dinle. Realtek ASIO çıkışının yakalandığını varsayma.
- [ ] Aynı seed ve ayarlarla circuit/shuffled/random denemelerini kaydet. Ses için Live Resampling/WAV kullan.
- [ ] Filtre ve FM aralıklarını kulağınla ayarla; istenen müzik tarzına göre melodiyi kendin değiştir.
- [ ] İlk 15–30 saniyelik İngilizce Reel'i kur: önce duyulur sonuç, sonra tek cümle mekanizma, en sonda merak sorusu.
- [ ] Seslerde duyulur fayda yoksa parametre aralıklarını ve eşlemeyi iyileştir. Aktivite animasyonunu müzikal başarı kanıtı sayma.
- [x] İstatistikleri eşleştirilmiş Random ve bağlantıları karıştırılmış Shuffled kontrollerini ekle.
- [x] Nota ve otomasyonu aynı kaydedilmiş zaman çizgisinden Live konumuna göre oynat; kayıtlı kompozisyonu geri kur.
- [x] MIDI notalarını görsel olaylara çevir: doğru tuş, doğru başlangıç, doğru süre; çakışan notalarda altı bacağa kadar atama.
- [ ] Rig'li sinek karakter ve piyano sahnesini oluştur; önce nötr test rig'iyle zamanlamayı kanıtla, sonra estetik modeli bağla.
- [ ] Ayrı “Activity replay” görünümü ve kamera kontrolü ekle.

Araştırma sınırı: bu adımlar için tam beyin indirmek, GPU/WSL kurmak veya kur yapma devresine geçmek gerekmiyor. Yeni araştırmayı ortaya çıkan somut sorulara göre aç.

Kayıt kuralı: bir take'in JSONL dosyasını, WAV'ını ve OBS videosunu aynı deney kimliğiyle sakla. Proje şu an otomatik ses/OBS kaydı başlatmıyor.

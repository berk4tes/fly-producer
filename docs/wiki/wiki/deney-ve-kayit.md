# Deney ve kayıt mimarisi

> **14 Eylül 2026 güncellemesi:** Başlangıç uygulandı. İlk yol Windows + aynı JS çekirdeği + AbletonOSC oldu; sanal MIDI sürücüsü gerekmedi. Güncel kurulum ve Fable düzeltmeleri [burada](../../FABLE-REVIEW-2026-09-14.md), test sonuçları [burada](../../SETUP-RESULTS.md). Aşağıdaki 13 Eylül planında MIDI/Python veya henüz kurulum yapılmadığını söyleyen bölümler tarihsel öneridir.


[Dizin](index.md) · [Mimari](mimari.md) · [Görsel](gorsellestirme.md) · [OBS](obs-kayit-plani.md)

Video sonradan yeniden kurgulanabilir; kaydedilmemiş bir ilk tepki veya kaybolmuş sinir durumu geri getirilemez. Bu yüzden üç şeyi birlikte tutacağız: ne oldu, nasıl hesaplandı ve nasıl duyuldu. Aşağıdaki yapı tasarımdır; çalışan kayıt yazılımı henüz yapılmadı.

## Her deneye tek kimlik

EXP-001 gibi bir deney kimliği; her koşul ve take için ayrı kimlik kullan. Örneğin EXP-001_circuit_take-03. OBS video adı, WAV, MIDI/CC olayları, sinir durumu, Live Set ve notlar bu kimliğe bağlanır. UTC zaman damgası ve insanın okuması için yerel saat birlikte tutulabilir; senkronun temeli tekdüze artan oturum saati olmalı.

| Kayıt | Minimum içerik | Neden |
|---|---|---|
| Oturum manifesti | Tarih, cihazlar/sürümler, kod commit'i, veri hash'i, Live Set, preset, seed, koşul | Ortam ve girdileri bilmek |
| Model | Gerçek girdi olayları, model zamanı, sabit adım, başlat/durdur/reset | Simülasyonda ne değiştiğini izlemek |
| Aktivite | Gösterilen nöron ID'leri, firing/rate değerleri, zaman | Aynı görseli daha sonra çizmek |
| Müzikal eşleme | Kaynak grup, normalizasyon, smoothing, CC/kanal, hedef aralık | Kararın hangi dönüşümden geçtiğini görmek |
| MIDI çıkışı | Gönderilen note on/off ve CC olayları, zaman, port | Ableton'a gerçekten ne gönderildiğini bilmek |
| Ses | Canlı performans WAV, örnekleme hızı, başlangıç işareti | Stokastik sonucu korumak |
| Görüntü | OBS dosyası, sahne, işaretler ve önemli anlar | Süreç ve reaksiyonları saklamak |
| Sonuç | Dinleme notu, hata, tercih, seçilen take ve neden | Sonradan en iyi örneği seçerken iz bırakmak |

Kontrol günlüğü yalnız gönderdiğimiz komutu kanıtlar. Live'ın gerçekten aldığı parametreyi okumuyorsak “device readback” diye etiketlemeyiz. Ekran ve ses kaydı pratik doğrulamadır; ileride cihaz durum geri okuması ayrı eklenebilir.

## Tekrar üretme ile tekrar oynatma

**Tekrar üretme:** aynı kod/veri/girdiyle simülasyonu yeniden hesaplamak. Rastgele seed tek başına yeterli olmayabilir; zamanlama, backend, GPU hesapları ve eklentinin rastgeleliği de fark yaratabilir.

**Tekrar oynatma:** kaydedilmiş çıkış ve aktiviteyi aynı zaman çizgisinde göstermek. Reels için kamera açısını değiştirmek burada daha güvenilir ve ucuz olabilir. Ses olarak orijinal WAV'ı kullanmak, synth'i yeniden çalıştırmanın doğurabileceği farkı önler. Gerçek bir take'in yeniden çizimi olduğunda “Activity replay” etiketi kullanılabilir.

Her nöronun her adımını ilk günden saklamak gerekmiyor. İlk sürümde görüntülenen etkinlik durumlarını ve tüm MIDI olaylarını tutmak yeniden çizim için yeterli olabilir; bunun tam sinir durumu arşivi olmadığını metadata'ya yaz. Daha ayrıntılı bilimsel tekrar üretme gerekirse model state checkpoint'leri eklenir.

Önerilen telemetri alanları: experiment_id, take_id, sequence, monotonic_ms, sim_time_ms, event_type, neuron_ids veya group_id, value, mapped_value, midi_channel, cc, condition. Gerçek dosya şeması geliştirme sırasında sürümlenecek; burada üretilmiş sahte deney verisi yok.

## Kontrol deneyleri

Sabit ses, benzer istatistiklerde rastgele kontrol ve devre kontrolünü aynı nota/preset/tempo aralığında karşılaştır. Kaynak çıktıyı dondurduğunda ve girdiyi değiştirdiğinde ne olduğunu kaydet. Gerekirse aynı ağ boyutu/bağlantı dağılımında karıştırılmış ağ eklenebilir; bu, gerçek bağlantı düzeninin katkısını araştıran daha ileri bir aşamadır.

İlk hedef bağlantının nedensel olarak işe yaradığını göstermek. Birkaç dinleme tercihiyle “biyolojik ağ daha yaratıcı” sonucunu çıkarmıyoruz. Öğrenme eklenirse eğitimde gösterilmeyen örneklerde öncesi/sonrası, değişen katman ve seçim yöntemi kayıt altına alınır.

## Çekimden önce hazır olması gerekenler

Deney adı ekranda, koşul açık, üç parametre okunur, temiz ses hattı çalışır, bir start marker vardır. Durdurma bütün aktif notaları kapatır. Görselde simülasyon gecikiyorsa eski değerler canlı diye gösterilmez; son güncelleme zamanı görünür olabilir. Bu işlevler ilk uygulama kabul ölçütlerine dahildir.

## Dosya disiplini

Orijinal take'i salt arşiv gibi tut, kurgu kopyasını ayrı düzenle. Medya dosyaları başka diskte olabilir; [medya manifestine](../media/README.md) gerçek konum ve dosya hash'ini yaz. Büyük videoları her wiki paketine eklemek gerekmez. Oturum sonunda ikinci bir depolama kopyası oluşturduğunu not et; kopyalanmadıysa tamamlandı olarak işaretleme.

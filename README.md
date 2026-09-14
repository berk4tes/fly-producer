# Fly Producer

Ölçülmüş bir sinek motor devresinin simüle edilen aktivitesiyle Ableton'da ses tasarımı deneyi. Windows üzerinde çalışır. Live Suite beta, Max for Live, ücretli MIDI controller uygulaması veya harici ses kartı gerektirmez. Hazır deneme seti **Operator kullandığı için Suite gerektirir**; uygulamanın kendisi Live 11+ ve başka bir synth ile de çalışabilir.

**14 Eylül 2026:** Yerel uygulama, AbletonOSC ve Operator ile bağlantı doğrulandı. Üç parametrede canlı hareket ve geri okuma kaydedildi. Tam şarkı üretimi, ses dinleyerek öğrenme ve tamamlanmış Reels henüz yok.

## Bu bilgisayarda ilk yapacağın

1. Ableton'da `ableton/EXP-001 Project/EXP-001.als` dosyasını aç. Kurulum sonunda bu set zaten açık bırakıldı.
2. `Start Fly Producer.cmd` dosyasına çift tıkla. Zaten çalışan uygulama varsa ikinci kez açma. Açılan pencere uygulama çalışırken açık kalsın.
3. Tarayıcıda **http://127.0.0.1:4318** adresini aç.
4. **Connect / rescan Live** düğmesine bas. Kaydedilen üç eşleme geri yüklenir.
5. **Test first control** düğmesine bas. PASS, komutun Ableton'a ulaşıp geri okunduğunu gösterir; bu sırada ilk parametre kısa süre hareket eder ve eski değerine döner.
6. Ses düzeyini rahat bir dinleme seviyesine getir. **Play test phrase** düğmesi hazırlanan 16 notalık döngüyü çalar.
7. **Enable Live output**, ardından **Start & log**. Her yeni take aynı seed ile baştan başlar; seçtiğin drive/turn değerleri korunur. Devre üç ses parametresini değiştirir.
8. Paneldeki **Stop**, devreyi ve parametre kontrolünü durdurur. **Sesi durdurmak için Ableton'ın kare Stop düğmesine bas.**

Bağlantı ayarı: Live Settings → Tempo & MIDI → Control Surface: **AbletonOSC**. Input ve Output: None. Betik bu bilgisayarın User Library/Remote Scripts klasörüne kuruldu ve seçildi. Başka UDP istemcileriyle 11001 portunu paylaşma.

## Hazır eşlemeler

| Devre çıkışı | Operator parametresi | API aralığındaki alt/üst kesir |
|---|---|---|
| LF | Osc-B Level — FM miktarı | 0.45–0.85 |
| LH | Filter Freq | 0.55–0.90 |
| RM | Filter Res | 0.08–0.32 |

Bu kesirler Hz veya yüzde rezonans değildir. Uygulama parametrenin Live API minimum/maksimum değerini okur. Başka synth'te uygun aralıkları yeniden seç. Eşlemeler soldan sağa doldurulur ve Apply mappings ile yerel `config/local.json` dosyasına kaydedilir. Başka bilgisayarda varsayılanları elle seç veya `config/operator-example.json` içeriğini `config/local.json` olarak kopyala; kanal ve cihaz sırası aynı olmalı.

**Kontrol açıkken kanal/cihaz sırasını değiştirme.** Bu sürüm isim ve indeks denetimi yapar; aynı isimli cihazların yer değiştirmesini güvenilir biçimde ayırt edemez. Önce Disable output, sonra düzenleme, sonra rescan. Bağlantı hatasında yeni komutlar durur; eski değere dönüş garanti edilmez. Normal Stop, yakalanan başlangıç değerlerini geri gönderir.

## İlk kayıt: 15 dakika

UR12 şu an yanında olmadığı için mevcut Realtek ASIO ile ilerle. Önce 30 saniyelik ses/kayıt kontrolü yap. OBS'de 48 kHz, 1080p/30 fps, MKV ve varsa donanım encoder'ı iyi bir başlangıçtır. Ableton ASIO çıkışı OBS'nin Application Audio Capture kaynağına gelmeyebilir; OBS ses metresi ve deneme dosyasını dinleyerek doğrula. Bu makinede OBS ses yakalama henüz sınanmadı. Ses gelmezse ilk oturumun ekranını sessiz de kaydet; asıl sesi Live içinde ayrı bir audio track'e Resampling ile kaydet. Sonra WAV ile videoyu eşleştir.

1. OBS kaydını ilk yaratıcı denemeden **önce** başlat; kısa bir açılış konuşması çek.
2. Aynı notalarla 20 saniye **Fixed controls (0.5)**, ardından 20 saniye **Circuit activity** kaydet. Koşul değiştirirken Stop → koşulu seç → Enable Live output → Start & log.
3. Drive ve turn ile birer kısa deneme yap; iyi anda **Mark take** düğmesine bas.
4. Her take için OBS dosyası + ayrı ses kaydı + ilgili `takes/*.jsonl` dosyasını birlikte sakla. Telemetri ses veya ekran kaydı değildir.
5. İlk hook taslağı: “I connected a simulated fly circuit to my synthesizer. These are the same notes — listen to the sound change.” Ardından önce/sonra sesini erken göster. Görüntülenme garantisi veya son tarih baskısı yok.

Kurulum sırasında OBS kaydı alınmadı. Kurulum ekranlarını sonradan tekrar çekebilirsin; bunları ilk denemenin canlı kaydı gibi sunma. Ayrıntı: [çekim planı](docs/wiki/wiki/obs-kayit-plani.md), [İngilizce senaryolar](docs/wiki/wiki/reels-senaryolari.md).

## Mimari ve sınırlar

```text
Ölçülmüş MaleCNS alt ağı + modellenmiş dinamikler + yapay uyarım
        ↓ aynı kaynak JS motoru, worker içinde sabit zaman adımları
6 motor grup aktivitesi → 3 sınırlı kontrol → AbletonOSC → synth
        ↓                    ↓                              ↓
ölçülmüş 3B konumlar     komut günlüğü                gerçek geri okuma
        └──────────────── takes/JSONL ───────────────────────┘
```

- 1.045 nöron; 17.224 yönlü kenar; 708.689 ham sinaptik temas. Kaynak verinin 880 nöronunda soma konumu var.
- Görseldeki konumlar ölçülmüş veriden; renk/aktivite simülasyondan. Bu bir tam beyin görselleştirmesi değil.
- Başlangıç notaları insan tarafından belirlenmiş sabit bir C minör deneme cümlesi. Devre nota yazmıyor, sesi duymuyor, müziği anlamıyor ve öğrenmiyor.
- Fly Lab wrapper'ı seed'li yapay uyarım kullanır; hareketli çıktı tek başına biyolojik doğruluk veya fayda kanıtı değildir.
- Rastgele fakat istatistikleri eşleştirilmiş karşılaştırma, kayıttan oynatma ekranı, MIDI nota çıkışı, ses geri beslemesi ve öğrenme **sonraki işlerdir**.
- Neuroglancer, ilk bağlantının parçası değil. Küçük alt ağın gerçek koordinatlarını doğrudan çizmek ek kurulum istemiyor. Neuroglancer/neuVid daha kapsamlı anatomik çekim için sonra eklenebilir.

## Geliştirme

Node.js 22.12+ gerekir; bu bilgisayarda 24.11.1 ile doğrulandı. Harici npm bağımlılığı yok, `npm install` gerekmez. `npm start` uygulamayı açar. `npm test` veri, simülasyon, OSC ve sınır testlerini; `npm run doctor` yerel kontrolü; `npm run benchmark` yalnız model hız ölçümünü çalıştırır. `npm run live-test` uygulama kapalıyken kullanılmalı; ikisi aynı cevap portunu kullanır.

Başka Windows bilgisayarı için [kurulum betiği](scripts/install-abletonosc.ps1) sabitlenmiş resmi AbletonOSC arşivini indirir, hash doğrular, mevcut kurulumu ezmeden User Library'ye ekler. Live'ı yeniden açıp Control Surface seçimini yapman gerekir. Normal Live yeterlidir; Fly Lab'ın beta Extensions yolu kullanılmaz.

## Proje hafızası

- [Güncel durum ve Fable incelemesi](docs/FABLE-REVIEW-2026-09-14.md)
- [Test ve kurulum kaydı](docs/SETUP-RESULTS.md)
- [Wiki dizini](docs/wiki/wiki/index.md)
- [Sonraki oturum](docs/NEXT-SESSION.md)
- [Veri/kod sürümleri ve hash'ler](data/provenance.json)

GitHub'a kod, wiki ve küçük test raporları gider. Yerel kayıtlar, videolar, sesler, kişisel eşlemeler ve Ableton çalışma setleri varsayılan olarak git dışında kalır; onları ayrıca yedekle.

Fly Lab ve DesktopFly kodunun MIT lisansları `vendor/` içinde korundu. Alt ağ verisi CC BY 4.0; atıflar [kaynak bildirimlerinde](vendor/fly-lab/THIRD_PARTY_NOTICES.md). Yeni proje koduna ayrıca açık kaynak lisansı seçilmedi; depo başlangıçta private tutulur.

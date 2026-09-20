# Fly Producer

Ölçülmüş bir sinek motor devresinin simüle edilen aktivitesiyle Ableton'da ses tasarımı deneyi. Windows'ta gerçek Live geri okumasıyla doğrulandı; aynı Node/OSC motoru için Apple Silicon macOS kurulumu da hazırdır. Live Suite beta, Max for Live, ücretli MIDI controller uygulaması veya harici ses kartı gerektirmez. Hazır deneme seti **Operator kullandığı için Suite gerektirir**; uygulamanın kendisi Live 11+ ve başka bir synth ile de çalışabilir.

**16 Eylül 2026:** Neural Free Run gerçek Live setinde uçtan uca doğrulandı. Devre aynı zaman çizgisinden 53 ham nota ve üç Operator otomasyonu üretti; klip Live'ın gerçek konumunu izledi, tek tur sonunda durdu ve parametreler başlangıç değerlerine döndü. Nota kilitli sinek-piyano zamanlama prototipi çalışıyor. Yüksek kaliteli 3B karakter, ses dinleyerek öğrenme ve tamamlanmış Reels henüz yok.

## Doğrulanmış Windows bilgisayarında

1. Ableton'da `ableton/EXP-001 Project/EXP-001.als` dosyasını aç. Kurulum sonunda bu set zaten açık bırakıldı.
2. `Start Fly Producer.cmd` dosyasına çift tıkla. Zaten çalışan uygulama varsa ikinci kez açma. Açılan pencere uygulama çalışırken açık kalsın.
3. Tarayıcıda **http://127.0.0.1:4318** adresini aç.
4. **Connect / rescan Live** düğmesine bas. Kaydedilen üç eşleme geri yüklenir.
5. Her eşlemenin yanındaki **Test** düğmesiyle üç kontrolü de sınayabilirsin. PASS, değerin Ableton'a ulaşıp geri okunduğunu gösterir; parametre test sonunda eski değerine döner.
6. **Neural Free Run** bölümünde `Circuit` ve deney için `Raw` seç. **Generate in Live** devreyi bir kez çalıştırır, nota ve otomasyon zaman çizgisini aynı kaynaktan üretir ve yeni bir Session klibine yazar.
7. **Enable Live output**, ardından **Run prepared take**. Klip Live'ın quantization anını bekler, tek tur çalar ve otomatik durur. Stop'a basarsan klip ve otomasyon birlikte durur; yakalanan synth değerleri geri yüklenir.
8. **Saved compositions** listesinden eski bir üretimi aynı nota ve aktivite zaman çizgisiyle yeniden kurabilirsin. Bu, yeni kamera açısını sonradan çekmek için kullanılır; orijinal WAV yine ayrı saklanmalıdır.

Paneldeki ana **Studio 3D** görünümü, Blender'da hazırlanmış açık önlü stüdyoyu GLB olarak Three.js içinde canlı çizer. İlk veri-bağlı sahne Circuit / Raw / seed 1337 için sabitlenmiş 24 saniyelik take'tir; sağdaki nöral panel aynı kayıt saatini izler. Bu GLB başka bir yeni take'in otomatik görseli değildir. `Motion debug` görünümünde 3B NeuroMechFly bacakları hazırlanmış notaların `pitch`, `start` ve `duration` alanlarını kullanır; `Timing debug` aynı zamanlamanın 2B kabul görünümüdür.

Bağlantı ayarı: Live Settings → Tempo & MIDI → Control Surface: **AbletonOSC**. Input ve Output: None. Betik bu bilgisayarın User Library/Remote Scripts klasörüne kuruldu ve seçildi. Başka UDP istemcileriyle 11001 portunu paylaşma.

## Apple Silicon MacBook'ta ilk kurulum

1. Node.js 22.12 veya daha yeni Apple Silicon sürümünü kur ve Terminal'de `node --version` ile doğrula.
2. Repoyu `feature/exp1` dalından klonla veya mevcut kopyada bu dala geç.
3. Repo kökünde `npm test` ve `npm run doctor` çalıştır. Harici npm paketi kurulmaz.
4. Live'ı bir kez açıp kapat; ardından `./scripts/install-abletonosc-macos.command` çalıştır. User Library özel konumdaysa yolu ilk argüman olarak ver.
5. Live'ı tamamen yeniden aç. Settings → Link, Tempo & MIDI altında Control Surface olarak **AbletonOSC** seç; Input ve Output `None` kalsın.
6. Yeni bir Live Set aç, ilk MIDI track'e Operator ekle ve ilk Session clip slot'unu boş bırak.
7. `npm run setup:operator` çalıştır. Komut mevcut `config/local.json` dosyasını asla ezmez.
8. `./Start\ Fly\ Producer.command` çalıştır veya Finder'da `Start Fly Producer.command` dosyasını aç.
9. Panelde **Connect / rescan Live** ve üç **Test** düğmesini kullan. Hepsi PASS olmadan Live output'u etkinleştirme.
10. **Create reference phrase** veya **Generate in Live** ile Mac'teki yeni seti oluştur ve kaydet.

macOS kurucusu AbletonOSC'yi `~/Music/Ableton/User Library/Remote Scripts/AbletonOSC` altına kurar, Windows kurucusuyla aynı upstream commit ve SHA-256 doğrulamasını kullanır. İlk macOS oturumunda `npm run live-test` ile gerçek Live geri okuması ayrıca doğrulanmalıdır.

## Hazır eşlemeler

| Devre çıkışı | Operator parametresi | API aralığındaki alt/üst kesir |
|---|---|---|
| Toplam aktivite (`energy`) | Osc-B Level — FM miktarı | 0.20–0.90 |
| Sol/sağ farkı (`lr`) | Filter Freq | 0.25–0.85 |
| Arka/ön farkı (`hindFront`) | Filter Res | 0.20–0.60 |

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
- Sabit C minör cümle yalnız bağlantı testidir. Neural Free Run'da nota başlangıcı, perde, süre ve velocity simüle edilen devre zaman çizgisinden deterministik olarak çıkar. `Raw` kromatik ve kısıtsızdır. `Scored`, ilk Reel için 104 BPM önerilen sekiz ölçülük `Dark Neural` profilini uygular: D minör merkezli dört görünür akor sesi, nöral gerilime göre sınırlı akor geçişleri, spike onset'lerinden seyrek motif ve yalnız eşikler birlikte aşılırsa duyulan görünmez beşinci gerilim sesi. Sistem sesi duymuyor, müziği anlamıyor ve öğrenmiyor.
- Ableton klibi `Prepare new take` sırasında tamamen yazılır; MIDI notaları Live'da çalmadan önce görünür. `Play prepared take` sırasında Live'ın gerçek klip konumu yaklaşık 50 ms aralıkla beyin paneli ve animasyonun ortak saati olur. Ses Live tarafından çalındığı için audio zamanlaması bu görsel sorgu aralığına bağlı değildir.
- Synth otomasyonu nota üretiminden ayrıdır. Varsayılan nöral kontroller 50 ms karelerden gelir fakat ani sıçramaları önlemek için energy 450 ms, left/right 700 ms ve hind/front 1200 ms ile yumuşatılır; eşleme aralıkları seçilen synth parametresinin güvenli alt/üst yüzdesi olarak kalır.
- Fly Lab wrapper'ı seed'li yapay uyarım kullanır; hareketli çıktı tek başına biyolojik doğruluk veya fayda kanıtı değildir.
- Circuit, bağlantıları karıştırılmış `Shuffled`, istatistikleri eşleştirilmiş `Random` ve `Fixed` koşulları hazırdır. Üretilen MIDI + aktivite zaman çizgisi JSON olarak saklanıp yeniden kurulabilir. Ayrı görsel replay, ses geri beslemesi ve öğrenme sonraki işlerdir.
- Neuroglancer, ilk bağlantının parçası değil. Küçük alt ağın gerçek koordinatlarını doğrudan çizmek ek kurulum istemiyor. Neuroglancer/neuVid daha kapsamlı anatomik çekim için sonra eklenebilir.

## Geliştirme

Node.js 22.12+ gerekir; Windows'ta 24.11.1 ile doğrulandı. Harici npm bağımlılığı yok, `npm install` gerekmez. `npm start` uygulamayı açar. `npm test` veri, simülasyon, OSC, platform ve sınır testlerini; `npm run doctor` Node, işletim sistemi, yerel config, AbletonOSC ve varlık kontrollerini; `npm run benchmark` yalnız model hız ölçümünü çalıştırır. `npm run setup:operator` örnek Operator eşlemesini yalnız `config/local.json` yoksa oluşturur. `npm run live-test` uygulama kapalıyken kullanılmalı; ikisi aynı cevap portunu kullanır.

Windows için [PowerShell kurucusu](scripts/install-abletonosc.ps1), macOS için [zsh kurucusu](scripts/install-abletonosc-macos.command) sabitlenmiş resmi AbletonOSC arşivini indirir, hash doğrular ve mevcut kurulumu ezmeden User Library'ye ekler. Live'ı tamamen yeniden açıp Control Surface seçimini yapman gerekir. Normal Live yeterlidir; Fly Lab'ın beta Extensions yolu kullanılmaz.

## Proje hafızası

- [Yeni sohbet / başka AI için güncel devir notu](docs/AI-HANDOFF-2026-09-20.md)
- [Güncel durum ve Fable incelemesi](docs/FABLE-REVIEW-2026-09-14.md)
- [Claude sonrası entegrasyon incelemesi](docs/INTEGRATION-REVIEW-2026-09-16.md)
- [Test ve kurulum kaydı](docs/SETUP-RESULTS.md)
- [Wiki dizini](docs/wiki/wiki/index.md)
- [Sonraki oturum](docs/NEXT-SESSION.md)
- [Veri/kod sürümleri ve hash'ler](data/provenance.json)

GitHub'a kod, wiki ve küçük test raporları gider. Yerel kayıtlar, videolar, sesler, kişisel eşlemeler ve Ableton çalışma setleri varsayılan olarak git dışında kalır; onları ayrıca yedekle.

Fly Lab ve DesktopFly kodunun MIT lisansları `vendor/` içinde korundu. Alt ağ verisi CC BY 4.0; atıflar [kaynak bildirimlerinde](vendor/fly-lab/THIRD_PARTY_NOTICES.md). Yeni proje koduna ayrıca açık kaynak lisansı seçilmedi; depo başlangıçta private tutulur.

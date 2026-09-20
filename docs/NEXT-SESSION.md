# Sonraki oturum

Başka bir AI veya yeni sohbet devralacaksa önce
[`AI-HANDOFF-2026-09-20.md`](AI-HANDOFF-2026-09-20.md) dosyasını tamamen oku.
Bu dosya, güncel Dark Neural müzik sistemi, eski/yeni Blender take ayrımı,
Serum-Rack planı ve bugünkü kesin iş sırasını tek yerde toplar.

Neural Free Run hem Windows hem Apple Silicon Mac Live setinde doğrulandı. Mac'te
Live 12.2 bağlantısı, üç Operator parametresinin geri okuması ve sekiz ölçülük
Dark Neural tek turu geçti. Sıradaki oturum nihai synth sesini seçmek, kabul
edilen take'i görsele bağlamak ve ilk yaratıcı kaydı almaktır.

## Aktif ilk-Reel planı

İlk teslim tek tarayıcı sayfasında canlı bir performans görünümüdür. Blender
sahnesi GLB olarak Three.js'e aktarılacak; GIF veya bağımsız dekor videosu ana
görüntü olmayacak. Sol tarafta büyük sinek/synth sahnesi, sağ tarafta aynı
take'in neural activity görünümü ve `Connect → Generate → Play` akışı bulunacak.
İlk ses yönü, tuş temasını duyuran yumuşak transient'i olan karanlık ve gelişen
bir pad'dir. İlk 3–4 saniyelik yalnız sinek bölümünün ardından insan yapımı drum,
sub ve atmosfer katmanları girebilir; kaynak ayrımı anlatımda korunur.

- [x] `fly_studio_neural_take_v01.blend` sahnesini tek animasyonlu GLB olarak dışa aktar ve Blender ile geri açarak doğrula.
- [x] GLB'yi yerel sunucudan güvenli MIME türüyle sun; Firefox'ta yükleme ve WebGL hatalarını görünür raporla.
- [x] Ana sayfayı büyük canlı sahne + sağ neural panel + kapalı performans kontrolleri olarak sadeleştir.
- [x] GLB zamanını Live clip konumu, tuş teması ve neural replay saatiyle eşleştir.
- [ ] Mac Firefox'ta 1080p kayıt için kararlı 60 FPS hedefini ve sekiz ölçülük tek turu kullanıcı ekranında doğrula.

### Ertelenen reward-guided variation

`Reward`, `Reject` ve `Generate variation` kontrolleri ilk Reel kapsamında
değildir. Daha sonraki aşamada farklı seed/take adaylarını insan tanımlı müzikal
ölçütlerle seçip yeni varyasyonlara yönlendirecekler. Bu özellik synaptic
plasticity eklenmedikçe biyolojik öğrenme veya dopamin öğrenmesi olarak
sunulmayacak.

- [x] Mac'te Node, AbletonOSC ve Operator setini kur; `npm test`, `npm run doctor` ve `npm run live-test` çalıştır.
- [x] Üç Operator mapping testinin PASS olduğunu ve bir Dark Neural klibinin tek tur tamamlandığını doğrula.

- [ ] OBS'de 30 saniyelik ekran + ses kaydı alıp geri dinle. Realtek ASIO çıkışının yakalandığını varsayma.
- [ ] Aynı seed ve ayarlarla circuit/shuffled/random denemelerini kaydet. Ses için Live Resampling/WAV kullan.
- [ ] Filtre ve FM aralıklarını kulağınla ayarla; istenen müzik tarzına göre melodiyi kendin değiştir.
- [ ] İlk 15–30 saniyelik İngilizce Reel'i kur: önce duyulur sonuç, sonra tek cümle mekanizma, en sonda merak sorusu.
- [ ] Seslerde duyulur fayda yoksa parametre aralıklarını ve eşlemeyi iyileştir. Aktivite animasyonunu müzikal başarı kanıtı sayma.
- [x] İstatistikleri eşleştirilmiş Random ve bağlantıları karıştırılmış Shuffled kontrollerini ekle.
- [x] Nota ve otomasyonu aynı kaydedilmiş zaman çizgisinden Live konumuna göre oynat; kayıtlı kompozisyonu geri kur.
- [x] MIDI notalarını görsel olaylara çevir: doğru tuş, doğru başlangıç, doğru süre; çakışan notalarda altı bacağa kadar atama.
- [x] Rig'li sinek karakter ve piyano sahnesini oluştur; nota temasını, akorları ve destek yürüyüşünü veri-bağlı take ile doğrula.
- [x] Aynı saatten beslenen “Activity replay” görünümü ve tarayıcı kamera kontrolü ekle.

## İlk Reel için kalan kabul işleri

- [x] Sekiz ölçülük `dark-neural-v1` profilini ekle: 104 BPM önerisi, dört görünür akor sesi, nöral tension geçişleri, velocity sınırları ve yumuşatılmış otomasyon.
- [x] Live'da Circuit + Dark Neural + seed 1337 klibinin 32 beat sonunda loop etmeden durduğunu ve MIDI'nin çalmadan önce göründüğünü doğrula.
- [ ] Serum'u Ableton Instrument Rack içine al; `NEURAL TIMBRE`, `NEURAL MOTION`, `NEURAL SPACE` makrolarını oluşturup dark pad + yumuşak transient sesini kullanıcıyla seç.
- [x] Üç neural otomasyonu dar ve yumuşatılmış Operator aralıklarıyla teknik yazma/geri okuma testinden geçir. Nihai synth için kulakla kabul ayrıca yapılacak.
- [ ] Kabul edilen Dark Neural take'i yeni Blender pose/GLB cache'e aktar; eski 24 saniyelik baked sahneyi yeni take gibi gösterme.
- [ ] Firefox'u ve uygulamayı yeniden başlatıp yaklaşık 18,46 saniyelik turda sahne ile activity panelinin kullanıcı ekranında takılmadığını doğrula.
- [ ] İlk 3–4 saniye yalnız sinek; ardından insan yapımı drum, sub ve atmosfer katmanlarının girdiği Ableton düzenlemesini tamamla.
- [ ] Tek `Connect / Prepare / Play` prova akışını baştan sona çalıştır; hazırlık kontrollerinin Reel kadrajına girmediğini doğrula.
- [ ] OBS/ekran kaydı ile ayrı Live WAV kaydını sekiz ölçülük tek turda al, senkronu ve drop-frame durumunu geri izleyerek kontrol et.
- [ ] Reel montajında kullanıcı tarafından eklenecek kısa hook, kaynak ayrımı ve “simulated activity” açıklamasını son videoya yerleştir.

## Gelecek deney: nikotin uyarımı ve sigara aksesuarı

Bu fikir ana sahne, doğal rig ve piyano performansı tamamlandıktan sonraki ayrı bir deneydir. İlk sürüm gerçek biyolojik dopamin ölçümü gibi sunulmayacak; açıkça tanımlanmış bir **nikotin girdisi** ve **dopamin/nöromodülasyon vekili (proxy)** kullanılacak.

- [ ] Blender'da ön bacağa veya ağız bölgesine bağlanabilen sigara aksesuarı; köz emission'ı, nefes alma-verme pozu ve duman efekti oluştur.
- [ ] Her nefesi `dragStart`, `dragEnd`, doz ve zaman damgasıyla take kaydına ekle; görsel animasyon ile simülasyon aynı olay kaydını kullansın.
- [ ] Ani yükselme ve kontrollü sönümlenme içeren `nicotineInput` ile `dopamineProxy` durumlarını modele ekle; parametreleri kaynaklandır ve arayüzde vekil model olduğunu belirt.
- [ ] Proxy durumunu doğrudan rastgele harekete değil, önceden ilan edilmiş ölçümlere bağla: devre kazancı, burst sıklığı, hareket değişkenliği ve nota/tempo tepkisi.
- [ ] İlk Reel'de `SIMULATED DOPAMINE` göstergesi ile müzik değişimini anlaşılır göster. Baseline, sham ve doz-tepki karşılaştırmasını ancak bilimsel deney videosu yapılacaksa ekle.
- [ ] Reel üst yazısında “stylized nicotine challenge” ve “modeled dopamine proxy — not measured dopamine” ayrımını görünür tut.

Araştırma sınırı: bu adımlar için tam beyin indirmek, GPU/WSL kurmak veya kur yapma devresine geçmek gerekmiyor. Yeni araştırmayı ortaya çıkan somut sorulara göre aç.

Kayıt kuralı: bir take'in JSONL dosyasını, WAV'ını ve OBS videosunu aynı deney kimliğiyle sakla. Proje şu an otomatik ses/OBS kaydı başlatmıyor.

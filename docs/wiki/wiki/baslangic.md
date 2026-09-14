# Başlangıç: araştırmadan ilk kayıtlı deneye

> **14 Eylül 2026 güncellemesi:** Başlangıç uygulandı. İlk yol Windows + aynı JS çekirdeği + AbletonOSC oldu; sanal MIDI sürücüsü gerekmedi. Güncel kurulum ve Fable düzeltmeleri [burada](../../FABLE-REVIEW-2026-09-14.md), test sonuçları [burada](../../SETUP-RESULTS.md). Aşağıdaki 13 Eylül planında MIDI/Python veya henüz kurulum yapılmadığını söyleyen bölümler tarihsel öneridir.


[Dizin](index.md) · [Mimari](mimari.md) · [OBS](obs-kayit-plani.md) · [İlk deney kartı](../experiments/EXP-001-plan.md)

Başlamak için yeterli kavramsal temel var. Bütün nörobilimi veya Neuroglancer kaynak kodunu öğrenmeyi beklememelisin. Önce küçük, duyulabilir ve kaydı tutulmuş bir deney yapalım. Araştırma ile prototip ilerlerken birbirini beslesin.

## Bildiklerimiz

- Windows ana ortam; Mac alternatif. Ableton Live 12.4.3 var; uyumlu Suite beta kurulamıyor.
- Yazılım mühendisliği geçmişi ve AI ile kodlama deneyimi var.
- MIDI notalarının yanında sound design da hedefleniyor.
- OBS kullanılıyor. İngilizce anlatım ve uluslararası kitle seçildi.
- Hazır Fly Lab / Dark lab müzik öncülü var; “dünyada ilk” demeyeceğiz.

Kesin Live paketi, synth/VST, ses kartı, GPU ve OBS sürümü henüz belirtilmedi. İlk mimari Suite'e özel cihaz gerektirmeyecek; elindeki eşlenebilir bir enstrümanla çalışacak. Bu bilgiler bütün araştırmayı durdurmaz, uygulama ayarlarını belirler.

## İlk oturum: bağlantı ve kayıt

1. [OBS profilini](obs-kayit-plani.md) hazırlayıp 30 saniye deneme kaydı al. İlk süreç cümleni kaydet: neyi yapmaya çalışıyorsun?
2. Ayrı bir Live Set'te tek synth ve kısa MIDI döngüsü hazırla. Sesin sabit hâlini kaydet. Bu notaların insan tarafından seçildiğini deney kartına yaz.
3. Windows sanal MIDI hattını hazırla; aday loopMIDI. Port görünürlüğünü ve tek bir notayı sınayacak küçük bir bağlantı ekranı uygulamanın ilk parçası olacak.
4. Aynı hat üzerinden filtreye üç sabit CC değeri gönder. Eşleme sınırlarını not et. Bu aşama model olmadan bağlantı testi olarak etiketlenecek.
5. Live sesi, ekran kaydı ve mikrofonun ayrı izlere girdiğini doğrula. Bir sync işareti ve kısa WAV kaydı al.

Bu oturumun başarı ölçütü: verdiğimiz kontrol değeri synth'te beklenen hareketi yapıyor ve ses dosyaya temiz giriyor. Sinir modeli bu testin yerine geçmez. Ayrıntılı MIDI adımları [mimaride](mimari.md).

## İkinci oturum: gerçek devre

1. Fly Lab'daki küçük ölçülmüş motor alt ağının veri ve simülatör bölümünü, uygulamanın Extensions/CoreMIDI bölümünden ayırma işini yap.
2. Girdi, simülasyon adımı ve motor çıkışını ayrı modüller tut. Sabitlenmiş veri sürümünün hücre ve bağlantı sayılarını yerel olarak doğrula.
3. Tek motor etkinliğini sınırlandırılmış filtre kontrolüne bağla. Girdiyi değiştirince değer ve duyulan sesin birlikte değiştiğini göster.
4. Başlat, durdur, sıfırla ve sabit kontrol/devre karşılaştırmasını ekle. MIDI çıkış günlüğü ve aktivite anlık durumlarını ilk sürümden kaydet.
5. Aynı veriyle yeniden oynatmada kontrol değerlerini doğrula. Gerçek nöron konumu henüz yoksa basit etkinlik grafiği kullan; rastgele noktaları gerçek anatomi diye gösterme.

Hazır kodun taşınması bu aşamanın gerçek geliştirme işidir; yalnız MIDI ayarı yaparak tamamlanmış olmaz. Windows uyumluluğu burada sınanacak.

## Üçüncü oturum: ses tasarımı ve ilk Reel

Üç parametreye çık: synth'e göre filtre, decay ve reverb gibi kulakla ayırt edilebilir kontroller. Aynı nota cümlesiyle sabit kontrol, benzer hızda rastgele kontrol ve devre çıkışını kaydet. Kısa bir karşılaştırma için önce birkaç tekrar yap; seçilen take'lerin kimliklerini sakla.

İlk gerçek soma görünümünü ekle veya anatomik Neuroglancer görüntüsünü açıklayıcı çekimde kullan. [Pilot senaryonun](reels-senaryolari.md) açılışlarını çek. Temiz sonuç kaydını seç ve 25–35 saniyelik ilk kurguyu çıkar. Ekran iddialarıyla kayıtların eşleştiğini kontrol et.

Oturum sayıları çalışma sırasını anlatır; gün/saat teslim garantisi değildir. Bir aşama zorlaşırsa sonraki görsel özellikleri ertelemek mümkündür. Kayıt ve deney kimliği ilk günden kalır.

## Sonraki aşamalar

| Hedef | Önce doğrulanması gereken |
|---|---|
| Nota, velocity ve ritim seçimi | Sound design çıkışının kararlı çalışması; müzikal sınırların yazılması |
| Gerçek ses geri beslemesi | Ableton sesinin hangi özelliklere çevrildiği ve girdiye nasıl eklendiği |
| Tercih öğrenme | Değişen ağırlıkların açık tanımı, sabit sürüm ve eğitimde kullanılmamış örnekler |
| Tam MaleCNS ağı | Yerel performans; küçük ağdan geçişin deney açısından amacı |
| Parça/aranjman | Klip/bölüm kararlarını kimin verdiği; insan seçimi ve miks katkısı |

## Öğrenirken yeterli olacak küçük liste

MIDI Note ve CC farkı; Live'da Track/Remote; sinir etkinliğinin bir kontrol değerine dönüştürülmesi; sabit zaman adımı ile ekran FPS'inin ayrılması; model ve görsel veri kimliklerinin eşleştirilmesi; OBS'nin ayrı ses izleri. Her başlığı ilk kullanırken öğrenebilirsin. Başlangıçta RL eğitimi, dev biyolojik veri indirme, Mac'e geçiş veya özel gözlük satın alma gerekmiyor.

Bir AI kodlama aracına uygulama işi verirken hedefi küçük tut: “Tek MIDI portu seç, bir CC değerini gönder, değeri ekranda ve günlükte göster.” Sonraki adımda gerçek devreyi bağla. Kabul ölçütünü önce yaz; modelin güzel açıklaması yerine çıkan sesi ve değerleri kontrol et.

İlk yazılım teslimi için kapsam [EXP-001](../experiments/EXP-001-plan.md) içinde somutlaştırıldı. Bu araştırma oturumunda üçüncü taraf kodu çalıştırılmadı, sürücü kurulmadı ve gerçek bağlantı sonucu üretilmedi.

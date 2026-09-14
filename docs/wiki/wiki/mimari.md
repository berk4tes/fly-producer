# Müzik ve ses tasarımı mimarisi

> **14 Eylül 2026 güncellemesi:** Başlangıç uygulandı. İlk yol Windows + aynı JS çekirdeği + AbletonOSC oldu; sanal MIDI sürücüsü gerekmedi. Güncel kurulum ve Fable düzeltmeleri [burada](../../FABLE-REVIEW-2026-09-14.md), test sonuçları [burada](../../SETUP-RESULTS.md). Aşağıdaki 13 Eylül planında MIDI/Python veya henüz kurulum yapılmadığını söyleyen bölümler tarihsel öneridir.


[Dizin](index.md) · [Başlangıç](baslangic.md) · [Görselleştirme](gorsellestirme.md) · [Kararlar](kararlar.md)

Amaç, ölçülmüş sinek bağlantı verisi üzerinde çalışan bir simülasyonun Ableton’da duyulabilir kararlar vermesidir. İlk deney tek synth’in sesini değiştirecek; sonrasında nota üretimi, tercih öğrenme ve aranjman eklenebilir. Tam bir parçayı kendi başına üreten sistem ilk teslim değildir.

## Başlangıç kararı

Ana ortam Windows ve mevcut Live 12.4.3. Beta gerektirmeyen sanal MIDI bağlantısı kullanılacak. Mac’te MIDI üretip Windows’a dosya taşımak bu mimarinin bir aşaması değil. Kesin Live paketi bilinmediğinden ilk tasarım Max for Live veya Suite’e özel bir enstrümana bağlı olmayacak. Yüklü ve MIDI ile eşlenebilir bir synth yeterli.

[Ableton MIDI kontrol belgesi](https://www.ableton.com/en/manual/midi-and-key-remote-control/) standart MIDI eşlemesini açıklıyor. [Extensions](https://www.ableton.com/en/live/extensions) ise farklı bir entegrasyon yolu; mevcut beta şartı nedeniyle ilk uygulamanın bağımlılığı değil. Ayrıntı: [S25](sources/S25.md), [S28](sources/S28.md).

```mermaid
flowchart LR
    I[Deney girdisi] --> B[Ölçülmüş ağ üzerinde simülasyon]
    B --> R[Nöron gruplarından kontrol değerleri]
    R --> M[Müzikal eşleme ve yumuşatma]
    M --> P[Sanal MIDI portu]
    P --> A[Ableton synth ve efektler]
    B --> V[Canlı aktivite görünümü]
    M --> V
    B --> L[Deney günlüğü]
    M --> L
    A --> W[Ses kaydı]
    V --> O[OBS]
    A --> O
```

Bu şemada Ableton sesinin beyne döndüğü ok henüz yok. İlk sürüm müziği dinleyen bir sistem değil; simülasyon çıkışlarıyla ses kontrollerini hareket ettiren bir sistem. Ses analizi ve öğrenme eklenirse ayrıca gösterilecek.

## Motor seçimi

| Aşama | Önerilen motor | Neden | Sınır |
|---|---|---|---|
| Bağlantı sınaması | Sabit test değeri ve tek nota | MIDI/ses hattını biyolojik modelden bağımsız doğrular | Sinek deneyi diye sunulmaz |
| İlk gerçek devre deneyi | Fly Lab / DesktopFly çizgisindeki 1.045 hücreli motor alt ağı | Küçük, gerçek bağlantı verisi kullanıyor, altı etkinlik kanalı mevcut | Tam beyin değil; bağımsız Windows uygulamasına uyarlama gerekir |
| Tam ağ deneyi | FlySweeper’ın MaleCNS çekirdeği, aday olarak WebGPU | Veri ve hesaplama/görüntüleme ayrımı incelenebilir | Windows’ta doğrulanmış hazır ürün değil; yerel performans testi gerekli |
| Alternatif hızlandırma | CyberFly Metal motoru | Apple Silicon için özel uygulama mevcut | Mac gerekir; daha geniş ağ daha iyi müzik garantisi değildir |

Bu seçim bir uygulama önerisidir; motorlar burada çalıştırılmadı. Kaynaklar: [Fly Lab](sources/S12.md), [FlySweeper](sources/S10.md), [CyberFly](sources/S07.md). İlk deneyin müzikal sonucu ve kayıt güvenilirliği, nöron sayısı gösterisinden önce gelir.

## Uygulama parçaları

1. **Veri paketi:** nöron kimlikleri, bağlantı ağırlıkları, hücre grupları, varsa soma konumları; kaynak sürümü ve hash ile saklanır. Veri yüklendiğinde gerçek hücre/kenar sayısı hesaplanır.
2. **Simülasyon:** sabit zaman adımıyla çalışır. Görüntü yenileme hızının değişmesi sinir hesaplamasının hızını değiştirmemeli. Başlat, durdur, sıfırla ve girdiyi değiştir işlevleri olmalı.
3. **Okuma katmanı:** seçilmiş nöron gruplarının etkinliğini örneğin 0–1 aralığına dönüştürür. Grupların seçimi ve normalizasyonu kaydedilir.
4. **Müzikal eşleme:** bu değerleri parametrelere veya nota kararlarına dönüştürür. Filtrenin frekans aralığı, notaların gamı ve tempo sınırları bizim tasarımımızdır.
5. **MIDI çıkışı:** Chrome/Edge Web MIDI veya yerel bir MIDI köprüsü; başlangıç için tek yön. Web MIDI izin ve port desteği sınanacak. Windows sanal port adayı [loopMIDI](https://www.tobias-erichsen.de/software/loopmidi.html).
6. **Görsel panel:** gerçek aktivite, gönderilen değer, hedef parametre, zaman ve deney adı. Beyin görünümü ile düğme hareketi aynı veri olayından beslenir.
7. **Kayıt:** ses, karar akışı ve görüntü ortak deney kimliğine bağlanır. Görsel yeniden oynatma için canlı kayıt kadar önemlidir.

Tarayıcı seçeneğinin teknik dayanağı [MIDIAccess belgesi](https://developer.mozilla.org/en-US/docs/Web/API/MIDIAccess); portun bu makinede görünmesi henüz denenmedi. İlk deneyde taşınabilir bir arayüz tasarlanır; başarısız bir tarayıcı yolu bütün projeyi yeniden yazmayı gerektirmemeli.

## İlk ses tasarımı deneyi

Tek bir kısa MIDI cümlesi veya basılı nota döngüsü kullan. Notaları başlangıçta biz belirleyelim. Böylece duyulan farkın besteden mi, ses tasarımından mı kaynaklandığı anlaşılır.

| Kontrol | İlk öneri | Gerekçe |
|---|---|---|
| Filtre kesim frekansı | Synth’e göre yaklaşık 150–6.000 Hz | Kulakla anlaşılır tını değişimi; frekans eşlemesi logaritmik yapılabilir |
| Rezonans | Kullanışlı, ölçülü bir alt aralık | Sürekli sivri ötme sonucu bastırmasın |
| Wavetable konumu / osilatör karışımı | Enstrümanın sunduğu aralık | Ses kaynağında duyulur değişim |
| Drive | Baştan belirlenmiş dar aralık | Ses yüksekliği farkı sonucu yanıltmasın |
| Envelope decay | Örneğin 80–800 ms | Aynı notaların artikülasyonu değişsin |
| Reverb miktarı | Örneğin %0–30 | Etki farkı duyulsun, ana ses kaybolmasın |

Bu aralıklar biyolojik sonuç veya evrensel iyi preset değildir; başlangıç önerisidir. Enstrümana göre kulakla ayarlanır. İlk bağlantı testinde bunlardan yalnız filtre kullanılır; üç kontrol kararlı çalışınca altıya çıkılır.

MIDI CC de MIDI’dir: MIDI yalnız nota verisi anlamına gelmez. Parametre başına başlangıçta saniyede yaklaşık 10–20 güncelleme ve yumuşatma önerilir. Gereksiz aynı değer tekrarları gönderilmez. 0–127 çözünürlük duyulur basamaklanma yaratırsa cihaz içi smoothing, uygun başka kontrol yolu veya daha yüksek çözünürlük değerlendirilir. Her sinir adımını her düğmeye göndermek gerekmez.

Örnek anlaşma: kanal 1 notalar, kanal 2 CC20–25 ses kontrolleri. Bu numaralar bu projeye özel seçilir; evrensel synth standardı oldukları varsayılmaz. Eşleme sayfasında port, kanal, CC ve hedef cihaz birlikte tutulur.

## Ableton tarafında adımlar

1. Deney için ayrı bir Live Set kopyası oluştur. Bir MIDI track’e elindeki synth’i koy; bir test notasıyla ses geldiğini doğrula.
2. Sanal MIDI portunu oluştur ve uygulama açıkken Live’ın MIDI ayarlarında göründüğünü kontrol et. Nota girişi için ilgili portta Track, elle kontrol eşlemeleri için Remote kullanılır. İlk testte MIDI saatine ihtiyaç yok.
3. Uygulamanın çıkışını bu porta seç. Tek nota ve ardından belirli bir CC değeri gönder. Live MIDI göstergesi yanmalı.
4. Windows’ta Ctrl+M ile MIDI Map kipine gir; hedef düğmeyi seç; yalnız seçilen CC’yi gönderen eşleme/test kontrolünü kullan. Sürekli akan bütün CC’lerle eşleme yapma. Min/max değerlerini belirle, eşleme kipinden çık.
5. Üç ayrı değerde düğmenin beklenen konuma geldiğini gözle. Kullanılan VST parametresi Live’a açılmıyorsa önce cihazın Configure/parameter exposure yolunu kontrol et; başka eşlenebilir parametre seçmek ilk test için yeterlidir.
6. MIDI klibini ve Automation Arm/Arrangement kayıt davranışını kısa bir testle kontrol et. Remote ile eşlenen CC’lerin bir MIDI dosyasında otomatik olarak eksiksiz saklanacağını varsayma. Ses kaydını ve gönderilen komut günlüğünü ayrıca tut.
7. Tek düğme testi geçince gerçek simülasyon çıkışını bağla. Sabit kontrol / simülasyon arasında görünür bir anahtar bulunsun.
8. Durdurmada etkin notaları kapat; yeniden bağlanmada başlangıç değerlerine dön. Ses çıkışının istemeden aşırı yükselmemesi için kontrol aralıklarını sınırlı tut ve master seviyesini izle.

## Sonraki müzikal aşamalar

**Nota üretimi:** belirli tempo ve sınırlı ses havuzunda zamanlama, nota seçimi, velocity ve süre. Gam kısıtını biz seçersek videoda bunu belirtiriz. İlk hedef 8 ölçülük tekrar oynatılabilir bir sonuç.

**Tercih öğrenme:** önce kısa A/B çıktıları dinleyip beğeni işareti verebiliriz. Değişen katman, örneğin nöron etkinliklerini altı ses parametresine bağlayan küçük bir okuma modeli olur. “Sinek öğrendi” demeden önce öğrenmesiz sürüm ve rastgele kontrolle eğitimde kullanılmamış test örneklerinde karşılaştırma gerekir.

**Sesi geri besleme:** Ableton’dan ses alıp ses seviyesi, spektral parlaklık ve atak yoğunluğu gibi özellikler çıkarılır; bunlar simülasyona girdi olur. Özelliğin biyolojik işitme yoluyla aynı olduğu iddia edilmez. Hedef ses benzerliği için ayrı bir değerlendirme modeli kullanılırsa onun katkısı açıkça belirtilir.

**Aranjman:** klip seçimi ve bölümler arası geçiş yeni karar düzeyidir. Rastgele parametre hareketinin tamamlanmış müzik prodüksiyonu olduğu varsayılmaz. Kayıt ve deney araçları önceki aşamalarla ortak kalır.

## Katkıyı görünür kılan karşılaştırma

İlk teknik doğrulama için aynı synth, aynı notalar ve benzer çıkış yüksekliğiyle sabit kontrol, zaman ölçeği benzer rastgele kontrol ve gerçek devre çıkışı karşılaştırılır. Rastgele karşılaştırmayı kasıtlı kötü ayarlamak anlamlı sonuç vermez. Girdiyi değiştirdiğimizde devrenin ve parametrenin değiştiğini kaydederiz; tek bir güzel örneğin zekâ veya öğrenme kanıtı olmadığını koruruz.

Bu sınamalar müzikal kaliteyi nesnel olarak çözmez. Önce bağlantının gerçekten etkili olduğunu, ardından kişisel tercihte bir fark olup olmadığını ayırır. Kayıt formatı [deney mimarisinde](deney-ve-kayit.md).

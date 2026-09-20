# İddialar ve bilimsel sınırlar

[Dizin](index.md) · [Kaynaklar](kaynak-karsilastirma.md) · [Senaryolar](reels-senaryolari.md)

Bu proje gerçek sinek bağlantı verisinden yararlanan bir müzik deneyi olabilir. Yaşayan bir sineğin bilincini bilgisayara aktarmış olmayı veya sineğin insan gibi müzikten anlamasını gerektirmez.

## Birbirinden ayrılması gerekenler

- **Connectome:** kim kime bağlı, bağlantı nerede ve hangi ağırlıkla temsil ediliyor gibi yapısal veriler.
- **Simülatör:** bu yapıda etkinliğin zamanla nasıl değişeceğini hesaplayan, varsayımlar içeren program.
- **Girdi eşlemesi:** ses, oyun veya kontrol sinyalini nöronlara hangi yoldan verdiğimiz.
- **Çıktı eşlemesi:** nöron etkinliğini synth düğmesine veya notaya nasıl çevirdiğimiz.
- **Öğrenme:** belirlenmiş parametrelerin deneyim veya geri bildirimle değişmesi.

Bir bağlantı haritası bu beş işi kendiliğinden tamamlamaz. [Shiu ve diğerleri](https://www.nature.com/articles/s41586-024-07763-9) bu alanda önemli bir hesaplamalı model sunuyor; müzikal davranış için kuracağımız arayüz ise yeni tasarımımız.

Eon, kendi çalışmasını upload olarak adlandırsa da aynı teknik yazıda beden kontrolcülerine bağımlılığı, elle seçilen eşlemeleri ve eksik biyolojik süreçleri açıklıyor. Bu kelimeyi kişisel anı ve bilincin kanıtlanmış aktarımı anlamında kullanmamak gerekir. [Eon teknik açıklaması](https://eon.systems/updates/embodied-brain-emulation).

## Sayılar neden farklı?

2024 dişi FlyWire beyin haritası, 2026 erkek MaleCNS beyin ve ventral sinir kordonu haritasıyla aynı kapsam değildir. Bir projede seçilen alt ağ çok daha küçük olabilir. Ayrıca iki hücre arasındaki tek ağırlıklı kenar birden çok sinaptik teması temsil edebilir. Başlıkta nöron, bağlantı ve sinaps sayılarını birbirinin yerine kullanma.

FlySweeper ve CyberFly yaklaşık 166.700 hücreli modeller tanımlıyor; Atlas yayımlanmış nüfus sayısı için 166.691 ifadesini kullanıyor. Anotasyon/filtreleme farkı yerel veriden doğrulanmadan kesin sebep atanmamalı. İlk projemizin arayüzü, gerçekten yüklenen sürümün sayısını hesaplayıp gösterir. Kaynaklar: [S07](sources/S07.md), [S09](sources/S09.md), [S10](sources/S10.md), [S13](sources/S13.md).

## Nikotin ve dopamin deneyi

Mevcut motor alt ağında ölçülen bir dopamin değişkeni, nikotin farmakokinetiği veya biyolojik reseptör modeli yoktur. Bu yüzden sigaradan her nefeste “sineğin dopamini ölçüldü ve arttı” denemez. İlk uygulama; nefesi tanımlı bir dış uyarım olayı, `dopamineProxy` değerini de tasarlanmış bir nöromodülasyon vekili olarak ele almalıdır.

Bilimsel iddia için nikotin dozu, yükselme/sönme eğrisi, etkilenen devre parametreleri ve davranış çıktısı kaynaklandırılmalıdır. En az üç koşul aynı seed ile karşılaştırılmalıdır: baseline, görsel hareketi aynı fakat etkin dozu sıfır olan sham ve nikotin girdisi. Görsel duman, köz ve tepki animasyonu deney kaydındaki olaylarla senkron olabilir; tek başına biyolojik etkinin kanıtı değildir.

Bu proje akademik bir farmakoloji çalışması olmak zorunda değildir. Eğlenceli Reel sürümünde anlaşılır bir görsel metafor kullanılabilir: her nefes ekrandaki `SIMULATED DOPAMINE` göstergesini yükseltir ve müzikte önceden tanımlanmış bir değişimi tetikler. Bu durumda kısa doğru anlatım “I made each drag raise a simulated dopamine signal, and that signal changes the music.” olur. Baseline/sham/doz-tepki karşılaştırmaları yalnız daha güçlü bilimsel iddia veya ayrı deney videosu yapılacaksa gerekir; ilk yaratıcı videoyu bloklamaz.

## Video cümlesi kontrolü

| İfade | Kullanılacağı koşul / düzeltme |
|---|---|
| Sinek beyni simülasyonunu Ableton’a bağladım | Gerçek bağlantı verisi ve çalışan çıkış hattı olmalı; alt ağsa alt ağ olduğu açıklanmalı |
| Bu düğmeleri simülasyon kontrol ediyor | Gönderilen komutlar gerçekten simülasyondan geliyor olmalı |
| Bu sesi sineğe tasarlattım | Seçtiğimiz synth ve izin verdiğimiz parametreler açıklanmalı; daha kesin ifade: simülasyona ses parametrelerini kontrol ettirdim |
| Sinek öğrendi | Ne değişti, nasıl ödül verildi, testte ne iyileşti soruları yanıtlanmalı; gerekiyorsa müzikal eşleme katmanı öğrendi denmeli |
| Beynin tamamı çalışıyor | Yüklenen ağın kapsamı doğrulanmalı; motor alt ağ için kullanılmaz |
| Sesi dinliyor | Gerçek ses geri beslemesi ve özellik çıkarımı uygulanmış olmalı |
| Her nefeste dopamini arttı | Gerçek bir ölçüm yoksa kullanılmaz; “modelde nikotin girdisi dopamin vekilini yükseltti” denir |
| Sinek bunu istedi/düşündü | Mizahi anlatım olarak açıkça çerçevelenmeli; iç deneyim ölçümü gibi sunulmaz |
| Dünyada ilk | Bu araştırma böyle bir özgünlük iddiasını desteklemiyor; Fly Lab gibi müzik öncülleri mevcut |

## Öğrenme ile güzel ses arasındaki fark

Yazılımın zamanla daha çok beğendiğimiz ses seçmesi ilginçtir; tek başına biyolojik müzik kavrayışı kanıtı değildir. Eğitilmiş bir okuma katmanı bütün kararı taşıyabilir. Aynı şekilde rastgele modülasyon da hoş ses üretebilir. Bu yüzden videoda hangi işi insanın, hangi işi yardımcı modelin, hangi işi bağlantı verisindeki devrenin yaptığını görünür tutmak projenin ayırt edici değeri olabilir.

Bir sunum animasyonunu sonradan üretmek mümkündür. Önceden kaydedilmiş deney verisinin animasyonu doğru etiketlenirse anlamlı kanıttır. Kaydedilmemiş ilk tepkiyi yeniden oynayıp ilk deneme gibi göstermek ise süreç anlatısını yanlış aktarır.

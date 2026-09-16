# Davulcu sinek ve jungle VST yol haritası

[Dizin](index.md) · [Mimari](mimari.md) · [Görselleştirme](gorsellestirme.md)

Evet, aynı temel sistem sineğe davul çaldırabilir. Mevcut nota zaman çizgisi perde yerine davul rolleri üretir: kick, snare, closed/open hat, ghost snare, break slice ve efekt. Jungle için hızlı onaltılıklar, senkop, ghost note, fill ve break dilimleme katmanı gerekir. Bunların hangisinin devreden, hangisinin insanın koyduğu stil kurallarından geldiği arayüzde ve videoda açık tutulur.

## Ürün sırası

1. **Ableton prototipi:** Drum Rack veya Simpler'a sabit altı ses yükle. Devre özelliklerini hit olasılığı, velocity, slice seçimi ve mikro zamanlama ile eşleştir. Seed ve take dosyası sonucu tekrar üretmeli.
2. **Sample içe aktarma:** Kullanıcı kick/snare/hat tek vuruşları veya bir break bırakır. Uygulama transient'leri, yaklaşık tempo, RMS ve spektral parlaklığı çıkarır; kullanıcı yanlış sınıflamayı düzeltebilir.
3. **Jungle motoru:** İnsan tarafından tanımlanan güvenli ritim iskeleti üzerine devre kontrollü seçimler uygula. Ham modda kısıtları azalt; müzikal modda grid, density, swing, fill ve tekrar sınırları görünür olsun.
4. **A/B değerlendirmesi:** Aynı sample setinde Circuit, Shuffled, matched Random ve Fixed sonuçlarını kör dinleme ile karşılaştır. “Sinek öğrendi” demek için kullanıcı beğenilerinden eğitilen ayrı model ve görülmemiş örnek testi gerekir.
5. **Eklenti:** Prototip stabil olunca JUCE veya iPlug2 ile VST3/AU yapılabilir. Ses motoru gerçek zamanlı iş parçacığında tahsis ve dosya erişimi yapmamalı; sample analizi arka planda, ritim olayları önceden tamponlanmış çalışmalı. Sinek görseli GPU hızlandırmalı bir editör katmanında yer alır.

## İlk VST arayüzü

- Sample sürükleme alanları: kick, snare, hat, percussion veya break.
- Büyük sinek sahnesi; her bacak bir role veya slice grubuna bağlanabilir.
- `Circuit / Shuffled / Matched Random / Fixed` karşılaştırma seçimi.
- `Raw / Jungle` davranış seçimi; density, swing, chaos, repeat ve fill kontrolleri.
- Seed kilidi, sekiz/16 ölçü üret, MIDI drag-out ve audio render.
- Kaynak ve yöntem bilgisi: kullanılan connectome alt ağı, yapay uyarım, insanın koyduğu stil kuralları.

## Görsel senkron

Davul animasyonu da tahminle yapılmaz. Her hit'in sample rolü, başlangıç zamanı, velocity'si ve süresi görsel olaydır. Bacak önceden hazırlanır, olay anında pad'e temas eder; snare roll ve hi-hat dizilerinde hareket geçişleri planlanır. Aynı olay listesi Ableton, VST ses motoru ve sinek animasyonu tarafından okunursa ses ile görüntü ayrışmaz.

İlk hedef VST değildir. Ableton prototipinde sesin ilgi çekici olduğunu ve sample iş akışının anlaşılır olduğunu kanıtlamak, aylar sürebilecek eklenti işine başlamadan önce ürün riskini azaltır.

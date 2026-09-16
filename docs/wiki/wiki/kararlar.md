# Proje kararları

[Dizin](index.md) · [Açık sorular](acik-sorular.md) · [Günlük](log.md)

13 Eylül 2026 değerlendirmesi. Kullanıcının bildirdiği tercihler ile araştırmadan çıkan öneriler aşağıda ayrıdır. Öneriler henüz çalıştırılmış özellikler değildir.

| Karar | Statü | Gerekçe / ne değiştirir? |
|---|---|---|
| İngilizce anlatım, uluslararası kitle | Kullanıcı tercihi | Senaryo ve ekran dili İngilizce; çalışma notları Türkçe |
| Live 12.4.3; Suite beta kurulmayacak | Kullanıcı kısıtı | Extensions bağımsız MIDI yolunu gerektiriyor |
| İlk ortam Windows | Öneri | Mevcut Live ile tek bilgisayarda çalışabilir; Mac'e MIDI taşıma aşaması yok |
| Mac'i Metal motoru seçilirse değerlendir | Koşullu öneri | CyberFly Apple Silicon'a özel hesaplama yolu sunuyor |
| İlk model küçük ölçülmüş motor alt ağı | Aday | Daha küçük entegrasyon işi; kapsam videoda doğru açıklanmalı |
| Önce sound design, ardından notalar | Öneri | Sabit nota cümlesi tınıdaki katkıyı anlaşılır kılar |
| İlk kontrol MIDI CC | Öneri | Suite/Max for Live gerektirmeyen temel yol; parametre erişimi test edilecek |
| 3B panel ve gerçek etkinlik bağlantısı | Tasarım hedefi | Video ve teknik kanıt aynı kayıt verisinden beslenir |
| Neuroglancer açıklayıcı anatomi kaynağı | Öneri | İlk müzik bağlantısını bloklamaz |
| Mevcut @atesisme hesabı | Öneri | Artist kimliği ve deney serisi birlikte büyüyebilir; hesap durumu bilinmiyor |
| Tek büyük lansman yerine küçük seri | Öneri | Aynı süreç malzemesinden birden çok öğrenme fırsatı |
| OBS + WAV + durum/komut günlüğü | Tasarım hedefi | Sonuç sesi korunur, süreç ve yeni kamera açıları kaybolmaz |
| İlk/yaşayan/bilinçli/öğrendi iddiaları koşullu | Araştırma sonucu | Müzik öncülü ve simülasyon/öğrenme ayrımı var |

Yeni kanıtla karar değişirse ilgili satıra tarih ekle ve [log](log.md) içinde gerekçeyi sakla. Eski koşulları sessizce unutturma.

## 14 Eylül 2026 — Uygulanan güncelleme

Önceki MIDI CC başlangıç önerisi değiştirildi: Windows, Node.js, değişmeden alınmış Fly Lab çekirdeği ve AbletonOSC kullanıldı. Beta veya sanal MIDI sürücüsü gerekmiyor. Gerçek üç parametre testi geçti. Operator seti Suite gerektirir; köprü başka synth ile normal Live sürümlerinde de kullanılabilir. UR12 şu anda yok. Detaylar: [Fable incelemesi](../../FABLE-REVIEW-2026-09-14.md), [yerel sonuçlar](../../SETUP-RESULTS.md), [S33](sources/S33-abletonosc.md), [S34](sources/S34-windows-midi.md).

## 16 Eylül 2026 — Reels için 3B üretim kararı

Mevcut 2B sinek-piyano görünümü zamanlama doğrulama aracı olarak kalacak; yayın görseli sayılmayacak. İlk incelemede Blender replay ana yol seçilmişti. Aynı gün bulunan EPFL `fly-svg-maker` projesi, NeuroMechFly mesh'lerini ve JavaScript FK/IK sistemini doğrudan Three.js içinde sunduğu için karar güncellendi: mevcut web arayüzündeki canlı Three.js sahne ana yol, Blender ise isteğe bağlı sinematik replay olacak. İlk renderer kararlı WebGL yolunu kullanacak; WebGPU daha sonra ölçülecek. NeuroMechFly + MuJoCo fizik tabanlı ikinci sürüm adayıdır. [3B iş akışı](gorsellestirme.md#seçilen-yol-threejs-canlı-sahne--isteğe-bağlı-blender-render), [S36](sources/S36.md), [S37](sources/S37.md).

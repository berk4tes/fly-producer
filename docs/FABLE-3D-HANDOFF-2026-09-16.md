# Fable devir notu — Three.js sinek performans sahnesi

Tarih: 16 Eylül 2026  
Dal: `feature/exp1`  
Bu notun yazıldığı HEAD: `f0a72d3` (`Choose Three.js for the 3D performance view`)

## Önce mevcut durumu doğrula

`AGENTS.md`, `README.md`, `docs/INTEGRATION-REVIEW-2026-09-16.md`, `docs/SETUP-RESULTS.md`, `docs/wiki/wiki/index.md`, `docs/wiki/wiki/gorsellestirme.md`, `docs/wiki/wiki/kararlar.md`, `docs/wiki/wiki/sources/S35.md`, `S36.md` ve `S37.md` dosyalarını oku. Çalışma ağacını ve son commitleri incele; var olan değişikliği ezme. Başlangıçta `npm test` çalıştır.

Çalışan müzik hattını yeniden tasarlama. Windows + Live 12.4.3 + AbletonOSC yolu doğrulandı. Neural Free Run; Circuit/Shuffled/Random/Fixed koşulları, Raw/Scored stilleri, kaydedilmiş take restore, Live klip konumunu izleyen playback ve üç Operator otomasyonu çalışıyor. Circuit + Raw + seed 1337 gerçek Live testinde 53 nota üretip tek tur tamamlandı. Ableton seti `ableton/EXP-001 Project/EXP-001.als`. Kullanıcının ses kartı şu an yanında değil; sistem ses kartı olmadan da çalışmalı.

Mevcut `ui/app.js` içindeki 2B sinek-piyano görünümü nihai görsel değil fakat önemli bir kabul/debug aracıdır: MIDI `pitch/start/duration` verisini ve Live'ın gerçek klip zamanını kullanarak doğru tuşu gösterir. Bunu silme. Yeni 3B görünümle arasında bir `3D scene / Timing debug` seçimi bırak.

## Amaç

Mevcut `http://127.0.0.1:4318/` paneline, doğru MIDI notasına doğru Live zamanında ayağını götüren ve tuşu nota süresince basılı tutan gerçek 3B Drosophila sahnesi ekle. Ana renderer Three.js olsun. İlk aşamada Blender, Unity, Unreal, MuJoCo, Python runtime, Max for Live, sanal MIDI sürücüsü veya ayrı masaüstü uygulama ekleme.

Bu görsel katman bir **kinematik performans görselleştirmesi** olarak adlandırılmalı. Tam beden fiziği veya tüm sinek beyni simülasyonu olduğu iddia edilmemeli. Connectome/aktivite, beden hareketi ve insan tasarımı MIDI/IK eşlemesi ekranda ve belgede ayrı tutulmalı.

## Seçilen teknik temel

EPFL'nin resmî `NeLy-EPFL/fly-svg-maker` deposunu temel al:

- Kaynak: https://github.com/NeLy-EPFL/fly-svg-maker
- Araştırmada incelenen commit: `152506d3471646f009480c81f34aefbaec29a6e5`
- Yararlı parçalar: `assets/model.json`, `assets/meshes/*.stl`, `fk.js`, `ik.js`, `stl.js`
- Uygulama kodu MIT; NeuroMechFly/FlyGym mesh ve rig verisi Apache-2.0. Kaynak commitini, LICENSE ve NOTICE dosyalarını koru.
- Three.js sürümünü sabitle. Önce kararlı `WebGLRenderer` kullan. WebGPU ilk sürüm için şart değil.

Kaynakları çalışma anında CDN'den çekme; gerekli dosyaları lisanslarıyla repoya sabitle. Üçüncü taraf kodunu küçük ve izlenebilir bir `ui/vendor` alanında tut; kaynağı, commit'i, alınan dosyaları ve lisansları bir `SOURCE.md` içinde yaz.

## Uygulama sırası

1. **Regresyon tabanı:** Mevcut testleri çalıştır, panelin ve 2B timing görünümünün çalıştığını doğrula. Engine, OSC ve kompozisyon koduna gerekmedikçe dokunma.
2. **Nötr 3B gövde:** Model tanımını ve STL mesh'lerini yerel olarak yükle. FK self-test sonucunu doğrula. Gerçek NeuroMechFly bedenini Three.js sahnesinde kararlı şekilde göster. Statik dosya sunumunda path traversal açığı oluşturma.
3. **Sahne ve piyano:** Her MIDI perdesi için ayrı tuş mesh'i üret. `createKeyboardLayout` sonucunu tek gerçek eşleme olarak kullan. Kamera, gölge, PBR malzeme ve ışığı 9:16 çekime uygun tasarla: koyu stüdyo, sıcak amber sinek, kırmızı göz, mor/cyan vurgu. Önce okunurluk, sonra efekt.
4. **Nota kilitli hareket:** Yeni zaman kaynağı üretme. `/api/performance` notaları ve mevcut playback state içindeki Live klip konumunu kullan. Nota başlamadan kısa süre önce seçilen ayağı yaklaştır; `start` anında ayak teması ve tuş basımı birlikte başlasın; `duration` sonunda birlikte bıraksın. Sesi analiz ederek nota tahmin etme.
5. **IK ve akorlar:** EPFL JS IK sistemini kullan. Aynı bacağı eşzamanlı iki notaya atama. Altı eşzamanlı notaya kadar deterministik atama yap. Gövdeyi erişilebilir bölgeye kaydır; erişilemeyen hedefi sessizce yanlış tuşta gösterme. Gerekirse sahnede kısa bir `out of reach` debug göstergesi kullan.
6. **İki görünüm:** 3B görünüm varsayılan, mevcut 2B görünüm debug seçeneği olsun. İkisi aynı performans verisini kullansın. 3B yüklenemezse panel çökmeden 2B moda düşsün ve anlaşılır hata göstersin.
7. **HUD:** Yayın görünümünde yalnız gerekli bilgiler olsun: `SIMULATED NEURAL ACTIVITY`, aktif nota/akor, `LIVE → ABLETON` veya `ACTIVITY REPLAY`. Beyin aktivitesi küçük bir alt panel olabilir; dekoratif parçacık gerçek anatomi gibi sunulmasın.
8. **Kayıt görünümü:** OBS için 1080×1920 düzen veya temiz bir dikey capture modu ekle. UI kontrolleri gizlenebilir olsun fakat bilimsel etiketler ve aktif nota kalabilsin.

## Kabul ölçütleri

- Mevcut `npm test` paketi geçer; yeni saf eşleme/atama mantığı için anlamlı testler eklenir.
- Uygulama internetsiz açılır; model ve Three.js yerelden yüklenir.
- Nötr modelin FK self-test hatası beklenen toleransın altındadır.
- Tek notada doğru MIDI tuşu, doğru Live temas anı, doğru basılı kalma süresi ve doğru bırakma kare kare doğrulanır.
- 2–6 notalı akorda her aktif nota farklı bir ayağa atanır; tuşlar görsel olarak doğru perdelerdir.
- Stop, take sonu ve Live bağlantı kaybında bütün tuşlar/ayaklar güvenli duruma döner.
- 2B timing debug görünümü korunur ve aynı olaylarda 3B ile aynı aktif nota metnini gösterir.
- 1080×1920 capture görünümü okunur; hedef 30 FPS altına düşerse mesh/ışık maliyeti ölçülüp belgelenir.
- Ableton/OSC davranışı ve mevcut kayıt/restore akışı değişmez.
- Kaynak, lisans, renderer seçimi ve “kinematik görsel; MuJoCo fiziği değil” sınırı wikide güncellenir.

## Çalışma biçimi

İşi küçük, geri alınabilir commitlere böl: önce vendor + nötr model; sonra klavye; sonra nota/IK; sonra görsel cila ve capture. Her aşamada çalışan panel bırak. Büyük bir yeniden yazım yapma. Mevcut kullanıcı değişikliklerini silme veya `git reset --hard` kullanma. Ableton'ı test ederken açık seti ve track/device sırasını koru; otomasyon aralıklarını değiştirme. Gerçek Live testi kullanıcı Ableton setini açtığında yapılabilir, fakat model/renderer ve saf zamanlama testlerini ondan bağımsız tamamla.

İlk raporunda şunları ver: okuduğun mevcut durum, koruyacağın davranışlar, sabitlediğin upstream commit/lisanslar, ilk milestone kapsamı ve tespit ettiğin somut riskler. Ardından plan anlatmakla kalmayıp ilk milestone'u uygula.

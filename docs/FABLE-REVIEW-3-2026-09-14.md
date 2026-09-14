# Fable incelemesi 3 — Neural Free Run ve "eğitmek gerekir mi?"

Tarih: 14 Eylül 2026 · Girdi: çalışma ağacındaki commit'lenmemiş kod (`readout.js`, `composition.js`, `server.js`, `ui/`), `takes/neural-composition-1789373481662.json` · Yöntem: motoru ayrı bir ortamda çalıştırıp çıktısını ölçtüm (aşağıdaki sayılar üretilmiş değil, ölçülmüş)

## 0. Önce: hiçbir şey commit'lenmedi

`git log` hâlâ tek commit'te. ChatGPT'nin bütün yeni işi — readout, composition, iki yeni API, UI, readout testi — çalışma ağacında duruyor. Claude Code'a ilk söyleyeceğin şey commit olmalı; aksi halde bir `git checkout` kazayla hepsini siler.

Yapılanlar: `readout.js` (P0.1, iyi yazılmış), `composition.js` (Neural Free Run üreteci), `/api/neural-loop` + `/api/run-neural`, UI güncellemesi, `cli take-stats`, `tests/readout.test.js`. Bir kompozisyon gerçekten Live'a yazılmış (12 ölçü / 24 s / 116 nota). Yapılmayanlar: **P0.2 random koşulu** (server hâlâ yalnız `['circuit','fixed']` kabul ediyor), composition testi ve **`run-neural` Live'da hiç denenmedi** — ChatGPT tam orada kesildi.

## 1. Ölçüm: devre şu an müzikal olarak ne veriyor?

Motoru 20–30 saniyelik koşularla çalıştırıp çıktısını ölçtüm. Dört bulgu, dördü de planı değiştiriyor.

### 1.1 `neuralCode` bir hash — üretilen müzik fiilen rastgele

`composition.js` akoru, nota kapısını ve süreyi şuradan alıyor:

```js
const neuralCode=(a,sd)=>Math.abs(sd+a.reduce((s,v,i)=>s+Math.round(v*10000)*(i+1),0));
// degree = code%7 ; gate = (code+winner)%5 ; duration = [...][code%4]
```

Ölçüm:

| Büyüklük | Enerji ile korelasyon |
|---|---|
| `code` (ham) | **0.992** |
| `code % 7` (akor derecesi) | **−0.204** |

`Math.round(v*10000)` 0.13 gibi yumuşak bir değeri ~1300'lük tam sayıya çeviriyor; altı kanalın ağırlıklı toplamı ~30.000 oluyor. Bu sayının **son basamağı** sayısal gürültü, `%7` de onu okuyor. Yani ham büyüklük neredeyse tamamen enerjiyle açıklanırken, müziğe giden kısım beyaz gürültü. Akor dizisi, nota tetikleri ve süreler `Math.random()`'dan ayırt edilemez.

Bu hem projenin önermesini boşa çıkarıyor hem de wiki'nin kendi iddia disiplinine aykırı: "would it sound different with another network?" sorusunun bugünkü dürüst cevabı *hayır*.

### 1.2 Melodi kaynağı ölü: `winner` 96 adımın 95'inde aynı bacak

`winner = argmax(ham aktivite)` → 96 adımın 95–96'sında indeks 2 (LH). Çünkü LH ortalama 0.358, diğerleri 0.076–0.184. Melodi pitch'i `(winner + code%7) % 7` olduğuna göre pitch de tamamen hash'ten geliyor. Çözüm basit: argmax'ı **normalize edilmiş** özellikler üzerinden al — `readout.js` bunu zaten hesaplıyor ama `composition.js` onu hiç kullanmıyor, kendi ham matematiğini tekrar yazmış.

### 1.3 Drive kolu neredeyse ölü; turn kolu çalışıyor

20 saniyelik koşularda ortalama aktivite:

| drive | LF | LM | LH | RF | RM | RH | enerji |
|---|---|---|---|---|---|---|---|
| 0.0 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | **0.000** |
| 0.2 | 0.105 | 0.127 | 0.363 | 0.091 | 0.076 | 0.152 | 0.152 |
| 0.6 | 0.126 | 0.120 | 0.324 | 0.120 | 0.106 | 0.159 | 0.159 |
| 1.0 | 0.145 | 0.135 | 0.377 | 0.119 | 0.118 | 0.170 | **0.177** |

0.2'den 1.0'a kadar enerji yalnız %16 artıyor. Videoda drive kolunu sonuna kadar çekmek duyulur bir şey yapmaz. **Ama drive = 0 tam sessizlik.** Bu aslında elindeki en güçlü görsel an: inen nöron girdisini kes, müzik ölsün; geri ver, geri gelsin. Filtre süpürmesinden çok daha iyi bir hook.

Turn ise düzgün çalışıyor ve biyolojik olarak okunaklı — turn −1 → +1 arasında RF 0.097→0.130, RM 0.099→0.128, RH 0.161→0.184; sağ bacaklar artıyor, sol bacaklar azalıyor. `lr` özelliği bunu doğrudan yakalar. Gerçek "canlı" kolun bu.

`feed()` (Input pulse düğmesi) hiçbir şey yapmıyor: enerji 0.169 → 0.166. Ya kaldır ya da gerçek bir uyarıma bağla.

### 1.4 Yürüyüş ritmi yok — ama spike patlamaları var

Tripod yürüyüşte (LF+RM+LH) ile (RF+LM+RH) zıt fazda olmalı, yani korelasyon güçlü negatif. Ölçüm: **+0.82**. Aktivite otokorelasyonu da tepe yapmadan sönüyor. Yani devre bu yapay uyarım altında yürümüyor; altı kanal büyük ölçüde birlikte hareket eden yumuşak gürültü üretiyor. Korelasyon matrisinde LH–RH 0.76, LM–LH 0.66 — pratikte **altı ses değil, yaklaşık iki bağımsız eksen** var: genel enerji ve sol–sağ eğilim.

Buna karşılık ham popülasyon spike akışı bursty:

```
10 ms başına spike: ortalama 119, sd 89, min 0, max 409, CV 0.74
otokorelasyon: 10 ms 0.85 → 50 ms 0.15 → 100 ms −0.16
```

20–100 ms ölçeğinde gerçek olay yapısı var — tam olarak perküsyon/tetik bölgesi. Bu yapı `activity`'ye ulaşmadan önce `brain.js`'in ~320 ms yumuşatması tarafından siliniyor. **Ritim istiyorsan kaynak `activity` değil, spike delta.**

### 1.5 Senkron hatası

`prepareNeuralLoop` notaları **çevrimdışı** bir beyinden (250 ms'lik adımlar) üretiyor; `runNeuralTake` ise otomasyonu **worker'daki canlı** beyinden sürüyor; klip de Live'ın kendi saatinde çalıyor. Üç ayrı saat. Aynı take'i iki kez birebir üretemezsin ve otomasyon notalardan yavaşça kayar. Doğrusu: otomasyon eğrisini de aynı çevrimdışı geçişte üretip diziyi saklamak, sonra klip tetiklenirken o diziyi oynatmak. Hem senkron garanti olur hem replay bedava gelir.

## 2. Ne yapmalı

Free Run modu doğru karar — ilk video için üç düğmeden çok daha güçlü. Ama karar katmanı yeniden yazılmalı.

**Yeni eşleme (hash yok):**

| Müzikal karar | Kaynak | Neden |
|---|---|---|
| Nota/perküsyon tetiği | spike delta üzerinde onset dedektörü (yeni sinyal) | Tek gerçek hızlı yapı burada |
| Velocity | tetik anındaki spike yoğunluğu | Doğal dinamik |
| Register / nota yoğunluğu | normalize `energy`, histerezisli | Yavaş ve duyulur |
| Akor derecesi | normalize `hindFront` yedi dereceye kuantalanmış, bar başına histerezisli | Bar'lar birbiriyle ilişkili kalsın |
| Inversion / stereo eğilim | `lr` | Turn kolunun gerçekten kontrol ettiği tek şey |
| Sessizlik | drive = 0 | Ölçülen tek dramatik geçiş |

`neuralCode` tamamen silinsin. `composition.js` kendi matematiğini değil `readout.js`'i kullansın.

**Kanıt testi (videonun da içeriği):** aynı seed'le ağırlıkları karıştırılmış (shuffled) bir ağ üret, aynı kompozisyonu çalıştır, nota istatistiklerini karşılaştır. Ayırt edilebiliyorsa bağlantı haritası gerçekten katkı veriyordur; ayırt edilemiyorsa hâlâ gürültü üretiyorsundur. Bu, "fly vs random" videosunun dürüst versiyonu.

## 3. "Dinlenebilir müzik için eğitmem gerekir mi?"

Kısa cevap: **hayır** — ve eğitmek şu anki sorununun aracı değil.

1. **Dinlenebilirlik kısıttan gelir, öğrenmeden değil.** Ton, ızgara, register ayrımı, nota yoğunluğu sınırı, gerilim yayı — bunların hepsi senin yazdığın kurallar. Eğitilmiş bir model çoğunlukla bu kuralları sıfırdan, minicik bir ödül sinyaliyle yeniden keşfetmeye çalışır.

2. **Eğitilen şey sinek olmaz, senin okuma katmanın olur.** Fly Lab tam olarak bunu yaptı: 10 yazılı jest üzerinde 70 ağırlıklı softmax politika, REINFORCE, 32 eşli koşuda tercih skoru 0.729 → 0.838. Gerçek ama mütevazı bir kazanç. Videodaki dürüst cümle de "eşleme katmanım öğrendi" olur — şu an anlatabileceğin hikâyeden zayıf.

3. **Ödül sinyali pahalı.** Anlamlı bir hareket için yüzlerce A/B yargısı gerekir. Günlerce tıklarsın, trend biter.

4. **Bunun yerine küratörlük yap.** `generateNeuralComposition` deterministik ve çevrimdışı hızlı: seed × drive × turn üzerinde 100 loop'u saniyeler içinde üretip .mid olarak dışa aktarabilir, dinleyip üçünü seçebilirsin. Prodüktörler zaten böyle çalışır ve wiki'nin seçim-açıklama kuralına uyar ("60 tane ürettim, favorim bu"). Bu hafta gerçekçi olan tek yol bu.

5. **İleride öğrenme istersen minimum dürüst sürüm:** notalar üzerinde değil, **eşleme preset'leri üzerinde bandit**. 8–16 preset tanımla (hangi özellik hangi müzikal kararı sürsün, hangi aralıkta), A/B çiftleriyle Bradley-Terry veya Thompson sampling ile sırala. 25–30 karşılaştırma 8 preset'i sıralamaya yeter. İddia da savunulabilir olur: "sistem hangi eşlemeyi sevdiğimi öğrendi" — "sinek öğrendi" değil. İkinci hafta işi.

## 4. Serum

Kod gerekmiyor. AbletonOSC, Live'ın gördüğü her cihaz parametresini kontrol eder, VST3 dahil. Connect → rescan → listeden Serum parametrelerini seç. Görünmeyen parametre olursa Live'da cihaz başlığındaki **Configure** ile aç. Mevcut `!quantized && max>min` filtresi Serum'un anahtar tipi parametrelerini zaten eler. Tek dikkat: Serum + simülasyon + OBS aynı anda CPU'yu zorlar; ilk denemede OBS Stats'ta encoding lag'e bak.

## 5. Claude Code oturumları

**Oturum A — commit + karar katmanı**

```
First: git add -A && commit the existing uncommitted work on feature/exp1 as-is,
before changing anything. Then read CLAUDE.md and docs/FABLE-REVIEW-3-2026-09-14.md.
Touch only: src/composition.js, src/readout.js, src/server.js, src/worker.js, tests/.

1. Delete neuralCode from composition.js. Musical decisions come from readout features:
   - trigger: onset detector on per-tick spike delta (new signal; expose spikeDelta from
     the brain snapshot in worker.js and in the offline pass). Threshold with refractory.
   - velocity from spike density at the trigger, register and note density from normalized
     energy with hysteresis, chord degree from normalized hindFront quantised to 7 degrees
     with hysteresis, inversion from lr.
   - composition.js must import readout.js instead of recomputing energy/lateral itself.
   - argmax over normalized features, never raw activity (LH dominates raw: 0.358 vs 0.08-0.18).
2. prepareNeuralLoop also precomputes the automation curve in the same offline pass and stores
   it in the composition JSON. runNeuralTake plays that stored array against the fired clip
   instead of driving parameters from the live worker brain. Takes become reproducible.
3. Add condition 'random': seeded Ornstein-Uhlenbeck per control, mean/sd/tau measured from the
   last circuit take (P0.2 from review 2, still missing).
4. Add a shuffled-weight control: same node count and degree distribution, edges permuted,
   seeded. Expose as condition 'shuffled'. This is the honest "is the connectome doing anything"
   comparison.
5. Remove or rewire the Input pulse button: measured effect of feed() is nil (energy 0.169 ->
   0.166).
Tests: no hash in the decision path (chord degree correlates with its source feature, |r|>0.5
over a 24 s render); onset detector fires between 1 and 8 times per bar at drive 0.7;
OU statistics; shuffled vs circuit note-statistics differ.
Run npm test. Commit.
```

**Oturum B — küratörlük aracı**

```
Add `node src/cli.js render-batch --count 60 --out takes/batch` : renders compositions across
seed x drive x turn offline, writes one Type-0 .mid per render plus an index.json with the
parameters and summary statistics (note count, pitch range, density, chord sequence).
Write the MIDI file with plain JS - no new npm dependency. Then I audition the folder in Live
and keep the best three.
```

## 6. Wiki'ye işlenecek

`docs/wiki/wiki/kararlar.md`: eğitim yerine küratörlük kararı ve gerekçesi. `docs/wiki/wiki/bilimsel-sinirlar.md`: devre bu uyarım altında yürüme ritmi üretmiyor (tripod korelasyonu +0.82), altı bağımsız ses yok, yaklaşık iki eksen var; hızlı yapı yalnız spike akışında. `docs/wiki/wiki/log.md`: bu ölçümler ve hash bulgusu.

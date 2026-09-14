# Fable incelemesi 2 — çalışan prototip üzerine

Tarih: 14 Eylül 2026 · Girdi: `feature/exp1` (main ile aynı commit), `takes/*.jsonl`, `docs/evidence/*` · Önceki inceleme: `docs/FABLE-REVIEW-2026-09-14.md`

## 1. Hüküm

Mühendislik sağlam: OSC codec + geri okuma, hash'li provenance, sabit 10 ms tik + lag borcu, sadece-localhost HTTP/CSP, JSONL telemetri, arm/disarm/restore. Bu katmanlara dokunma.

Asıl eksik **readout katmanı**. Şu an `controls = activity[LF, LH, RM]` doğrudan parametreye gidiyor; normalizasyon yok, türetilmiş özellik yok, deadband yok. Telemetri bunun sonucunu gösteriyor:

| Voice | p5 | p50 | p95 | sd | Parametre penceresi | Gerçekte gezilen |
|---|---|---|---|---|---|---|
| LF → Osc-B Level (FM) | 0.09 | 0.14 | 0.19 | 0.03 | 0.45–0.85 | **0.45–0.53** |
| LH → Filter Freq | 0.20 | 0.36 | 0.54 | 0.11 | 0.55–0.90 | 0.55–0.76 |
| RM → Filter Res | 0.10 | 0.13 | 0.16 | 0.02 | 0.08–0.32 (×1.25) | **0.10–0.15** |

(İki take: `07-27-34`, drive 0.94/turn 0.64 ve `07-12-12`, drive 0.70/turn 0; `docs/evidence/live-run-summary.json` ile tutarlı.)

Üç kontrolden ikisi izin verilen pencerenin %20'sinde geziyor; kulakla ve ekranda fark yok demek. Ayrıca voice'lar birbirine bağlı: corr(LF, RM) = 0.47–0.71, corr(LF, RF) = 0.57–0.63. "Üç bağımsız düğme" değil, bir buçuk sinyal var. Bu düzeltilmeden çekilecek Reel'de düğmeler kıpırdamaz; önce bu, sonra akor/görsel.

## 2. Öncelik sırası

### P0 — kayıt öncesi (1 oturum)

**P0.1 Readout modülü** (`src/readout.js`, worker mesajı ile `controls` arasına):

- Girdi: 6 voice + `nodes` (spike oranları). Çıktı: adlandırılmış özellikler, hepsi 0..1:
  - `energy` = mean(6 voice)
  - `lr` = (L−R)/(L+R+ε) → bipolar, 0.5 merkez
  - `hindFront` = mean(LH,RH) − mean(LF,RF)
  - `burst` = toplam spike oranının pozitif türevi (onset dedektörü; ileride nota tetikler)
  - ham voice'lar (`LF`…`RH`)
- Her özellik için **koşan yüzdelik normalizasyonu**: p5→0, p95→1, τ ≈ 10 s uyum, sessizlikte patlamayı önleyen taban (min genişlik 0.05). Deterministik; devre aktivitesinin fonksiyonu olmaya devam eder — wiki'de "müzikal eşleme" başlığına yazılır.
- Her kontrol için 0.003 deadband; aynı değer tekrar gönderilmez.
- Telemetri `parameter-command` olayına `raw`, `normalized`, `mapped` üçlüsü birlikte yazılır (izlenebilirlik zinciri kırılmasın).
- UI'da Control 1/2/3 için özellik seçici (`select`: LF … RH, energy, lr, hindFront, burst).

Kabul: 30 s circuit take'inde her kontrolün p5–p95'i izin verilen pencerenin ≥ %60'ını kaplar; üç kontrolün ikili |corr| < 0.5; `npm test`'e readout birim testi (sabit girdi → beklenen normalizasyon).

**P0.2 Adil rastgele koşul** (`condition: 'random'`): her kontrol için Ornstein-Uhlenbeck gürültüsü, parametreleri son circuit take'inden ölçülür (mean, sd, τ ≈ 320 ms + intent süresi). Seed'li. Fixed kalır ama karşılaştırma videosunun B tarafı bu olur.

**P0.3 Aralık kalibrasyonu**: Operator pencerelerini kulakla genişlet — başlangıç Filter Freq 0.25–0.85, Osc-B Level 0.20–0.90, Filter Res 0.20–0.60. Seçilen değerleri README tablosuna, gerekçeyi bir cümleyle.

**P0.4 Ses yakalama kararı** (kod değil): Live ASIO4ALL'da → OBS hiçbir WASAPI kaynağıyla sesi alamaz. Ya (a) Live'da Resampling track + take başında Live'dan click; ya (b) kayıt oturumunda Live sürücüsü MME/DirectX. Karar `docs/SETUP-RESULTS.md`'ye.

### P1 — ilk klip için (1 oturum)

**P1.1 Reel görünümü**: `/?view=reel` → 1080×1920 sabit kadraj: üstte tek satır hook alanı (boş bırakılabilir), ortada canvas, altında 3 büyük parametre (Activity → Live readback), koşul rozeti (CIRCUIT / RANDOM / FIXED), EXP-take id, "Measured wiring · simulated activity". Kontroller bu görünümde gizli; normal görünüm ikinci tarayıcı sekmesinde kalır.

**P1.2 Canvas iyileştirmesi (Three.js değil)**: spike anında 2–3 kare parlama; o an en aktif 150 kenarı (pre×post aktivite) ince çizgi; rol rengi (descending / motor / sensory / interneuron). Kamera yavaş otomatik dönüş, `view=reel`'de açık.

**P1.3 Replay**: `node src/cli.js replay takes/X.jsonl [--live]` → aynı zaman çizgisinde SSE'ye basar; `--live` ile OSC komutlarını da tekrar gönderir. UI'da "ACTIVITY REPLAY" rozeti. Yeni kamera açısıyla tekrar çekim bununla yapılır.

**P1.4 Telemetri boyutu**: `nodes` (880 float) 20 Hz'de ~1 GB/saat. `nodes`'u 10 Hz + Uint8 (0–255) + base64 yaz; `activity` 20 Hz kalsın. Marker olayına `epochMs` ekle (OBS dosyasıyla hizalama için); marker basınca UI 1 kare beyaz flaş.

### P2 — video 2–3

**P2.1 Altı bacak → altı davul klibi (MIDI'siz sequencer)**: Live'da 6 clip slot'a one-shot davul; `burst_<leg>` özelliği eşik aştığında `/live/clip_slot/fire`; Live launch quantization 1/16 müzikal hizayı verir. "The fly brain made a beat" klibi mevcut OSC yığınıyla çıkar; Windows MIDI kurulumu ertelenir.

**P2.2 Akor motoru** (ChatGPT'nin tablosu iyi): deterministik eşleme, ölçü başında karar. Zamanlama için `/live/song/start_listen/beat` dinleyicisi; notalar `/live/clip/add/notes` ile bir sonraki ölçüye yazılır. Tonalite/havuz insanın; caption cümlesi ChatGPT'nin önerdiği gibi.

### Şimdi yapılmayacaklar

Guided mode (tek kullanıcı sensin), 3.000–10.000 nöronluk alt ağ (müzikal gerekçe yok, readout sorununu büyütür), Three.js/bloom (klipten sonra), öğrenme, kur yapma devresi, neuprint. Hepsi P3.

## 3. Küçük kalite notları

- `worker.on('message')` içinde voice indeksleri `[0,2,4]` sabit → readout modülüyle gider.
- Take başladıktan sonra arm edilince `session.liveEnabled=false` kalıyor; özet üretici `live-output-enabled` olayına bakmalı.
- `fixed = 0.5 sabit` bir karşılaştırma değil, referans; videoda "random" olmadan A/B iddiası kurma.
- Heartbeat her 1,5 s'de mapping başına 2 sorgu → 6 sorgu; çalışıyor ama `validateTarget`'ı 5 s'ye seyrelt.
- SSE'de `nodes` 20 Hz → yerelde sorun değil; replay ve Reel görünümü için 10 Hz yeter.

## 4. Claude Code oturum prompt'ları

**Oturum 1 (P0.1 + P0.2):**
> `src/readout.js` ekle: 6 voice + nodes'tan `LF..RH, energy, lr, hindFront, burst` özelliklerini üret; her özelliği koşan p5/p95 ile 0..1'e normalize et (τ=10 s, min genişlik 0.05); 0.003 deadband. `server.js`'de `controls` bu modülden gelsin; mapping'e `feature` alanı ekle, UI'da seçici. `condition:'random'` için seed'li OU üreteci (mean/sd/τ config'den). Telemetri `parameter-command`'a raw/normalized/mapped yaz. Testler: normalizasyon sabit girdi, OU istatistikleri, controls pairwise corr < 0.5 (10 s sim). Kabul: 30 s circuit take'inde her kontrol p5–p95 ≥ pencerenin %60'ı — `node src/cli.js take-stats takes/X.jsonl` komutu bunu yazdırsın.

**Oturum 2 (P1.1 + P1.2 + P1.4):**
> `/?view=reel` 1080×1920 görünümü; canvas'a spike flaşı ve en aktif 150 kenar; rol renkleri; telemetri `nodes` 10 Hz Uint8 base64; marker'a epochMs + beyaz flaş. `npm test` yeşil, README'ye Reel görünümü bölümü.

**Oturum 3 (P1.3):**
> `cli.js replay <jsonl> [--live] [--speed 1]`: aynı zaman çizgisiyle SSE ve isteğe bağlı OSC; UI "ACTIVITY REPLAY" rozeti; replay sırasında `/api/start` reddedilir.

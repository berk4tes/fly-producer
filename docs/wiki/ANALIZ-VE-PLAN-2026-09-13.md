# Fly Producer — Analiz, Araştırma ve Uygulama Planı

Tarih: 13 Eylül 2026 · Girdi: `fly-producer-wiki` (57 md, 32 kaynak kartı, EXP-001 planı) · Çıktı: bu dosya

---

## 0. Beş cümlelik özet

1. Wiki sağlam: kapsam ayrımı (connectome ≠ simülatör ≠ eşleme ≠ öğrenme), iddia disiplini ve deney/kayıt mimarisi doğru kurulmuş. Bunları koru.
2. Wiki'nin en büyük körlüğü **zamanlama**: MaleCNS v1.0 3 Eylül'de yayınlandı, "fly brain can play X" dalgası 7–10 Eylül'de patladı (Beat Saber klibi ~22M görüntülenme). Bugün 13 Eylül; pencere haftalar değil, günler. İlk klip 5 gün içinde çıkmalı; altı bölümlük seri ondan sonra.
3. "Fly Lab'ı Windows'a taşımak" sanılandan çok küçük bir iş: simülasyon çekirdeği tek bir 7 KB'lık JS dosyası (`locomotor.js`) + 1 MB `locomotor_circuit.json`. Python'a port ~200 satır.
4. İki teknik karar güncellenmeli: (a) loopMIDI yerine Windows 11'in yerleşik **Windows MIDI Services loopback** portu (2026 güncellemeleri loopMIDI'yi kırdı), (b) parametre kontrolü için MIDI CC yerine **AbletonOSC** (float hassasiyet, Ctrl+M eşleme yok, parametre geri okuma var; MIDI CC yedek).
5. En güçlü yaratıcı fark: motor devresi yerine (veya sonrasında) MaleCNS'in **kur yapma şarkısı devresi** (pIP10 → vPR6/dPR1/TN1 → kanat motor nöronları). Erkek sinek gerçekten "şarkı" üretir; "fly brain makes music" cümlesi burada metafor değil.

---

## 1. Analiz — wiki neyi doğru, neyi yanlış kuruyor

### 1.1 Koru (doğru kararlar)

| Karar | Neden doğru |
|---|---|
| Önce sound design, notalar sonra; notaları insan seçer | Duyulan farkın kaynağını izole eder; A/B'yi anlamlı kılar |
| Sabit / rastgele / devre karşılaştırması aynı notalarla | Tek dürüst kanıt biçimi; ayrıca video 2'nin kendisi |
| Deney kimliği + telemetri JSONL + ayrı WAV + OBS 3 iz | Replay'i ve "activity replay" etiketiyle sonradan 3B çekimi mümkün kılar |
| İddia tablosu (bilimsel-sinirlar.md) | Trend dalgasındaki "conscious fly" gürültüsünden ayrışmanın tek yolu |
| Extensions SDK'ya bağımlı olmama | Doğrulandı: Extensions hâlâ **Live 12 Suite Beta 12.4.5+** gerektiriyor, Standard'da yok |
| Küçük ölçülmüş alt ağ ile başlama | 1.045 nöron, CPU'da 1 kHz'de rahat çalışır; GPU/WSL2 kurulumu ilk klibi geciktirir |

### 1.2 Değiştir (eskimiş, eksik veya mantıksız)

| Wiki'de | Sorun | Yeni karar |
|---|---|---|
| loopMIDI = Windows sanal port | Şubat–Mart 2026 Windows 11 güncellemeleri (Windows MIDI Services) loopMIDI/loopBE portlarını görünmez yapıyor; düzeltme 30 Nisan'dan itibaren kademeli dağıtılıyor | Birincil: **MIDI Settings uygulamasından loopback çifti** (kalıcı). Yedek: loopMIDI + `services.msc` → "Windows MIDI Service" stop/start |
| İlk kontrol yolu MIDI CC (Ctrl+M eşleme) | 7-bit basamaklanma, VST parametre eşleme derdi, geri okuma yok | Birincil: **AbletonOSC** (Live 11+, ücretsiz Remote Script, Suite gerekmez, Windows'ta çalışır). `/live/device/set/parameter/value` float alır, `/live/device/start_listen/parameter/value` ile geri okuma. MIDI: notalar + yedek CC |
| Web MIDI (Chrome/Edge) aday çıkış | Gereksiz katman; tarayıcı izin/port sorunları | Python `mido` + `python-rtmidi` doğrudan porta yazar; tarayıcı yalnız gösterge (WebSocket) |
| "Fly Lab/DesktopFly'ı taşımak asıl geliştirme işi" | Çekirdek: `src/vendor/desktop-fly/locomotor.js` (7 KB, MIT) + `data/locomotor_circuit.json` (1 MB, MaleCNS CC BY 4.0). DesktopFly'ın zaten Electron tabanlı Windows portu var | Python/numpy'a port (~200 satır) veya Node'da olduğu gibi çalıştır. Bir Claude Code oturumu |
| Tam ağ için aday: FlySweeper (WebGPU) | Oyun-özel proje; bilimsel motorlar wiki'de yok | Tam ağ adayları: **doomfly** (MaleCNS 166.700 nöron, Python+C++ çekirdek, MIT), **Eon fly-brain** (FlyWire 783, PyTorch/Brian2CUDA/GeNN, WSL2+CUDA, GPL-2.0), **Shiu et al. kodu** (Brian2, MIT) |
| Veri erişimi: yalnız Janelia indirme sayfası | neuPrint API yok | `neuprint-python`, dataset **`male-cns:v1.0`**; tip adıyla nöron çekme + `fetch_adjacencies` ile alt devre çıkarma. 1,1 GB feather indirmeye gerek yok |
| 3 oturum → sonra ilk Reel; 6 bölümlük 2 haftalık seri | Trend zirvesinde 2 hafta beklemek | Gün 3–5'te kaba ilk klip (trend caption formatıyla), rigor'lu seri arkasından |
| Yalnız Instagram Reels | Dalga X/TikTok/YouTube'da | Aynı gün IG + TikTok + X + YT Shorts; ölçüm şablonu platform sütunu alsın |
| Ses kartı bilinmiyor → OBS rotası açık | Bende kayıtlı: UR12 kullanıyorsun | UR12'nin **Loopback** işlevi (Yamaha Steinberg USB sürücü paneli) → OBS'de "Line (Steinberg UR12)" girişi. ASIO çıkışını Application Audio Capture yakalayamaz |
| Tercih öğrenme (REINFORCE readout) planda | Fly Lab bunu zaten yaptı (70 ağırlıklı politika, 0.729→0.838); ayırt edici değil | Ertele. Ayırt edici: ses tasarımı + gerçek kapalı döngü (bkz. §3) |
| Reels metriklerine ~%30 alan | Kod yok, hesap durumu bilinmiyor; araştırma darboğaz değil | Reels araştırmasını dondur; ilk klip çıkana kadar kaynak ekleme |

### 1.3 Wiki'de eksik olan bilgi

Windows MIDI Services (2026), AbletonOSC, neuprint/navis, Shiu et al. kodu, Eon açık simülatörü, doomfly'ın tam MaleCNS çekirdeği, `cobanov/awesome-fly` indeksi (Türk geliştirici Mert Çobanov), courtship song devresi, neuVid (Blender'da anatomik video üretici), Fly Lab'ın gerçek çekirdek boyutu, DesktopFly'ın Windows portu, trend zaman çizelgesi.

---

## 2. Araştırma bulguları

### 2.1 Zaman çizelgesi (Know Your Meme, PC Gamer, IBTimes)

| Tarih | Olay | Ölçek |
|---|---|---|
| 3 Eyl 2026 | HHMI Janelia + Google: MaleCNS v1.0 duyurusu (~166.000 nöron, ~125M sinaps). Not: Sonic Field veri sürümünü Haziran 2026 diye yazıyor; viral dalgayı başlatan Eylül duyurusu | Google tweet'i 13,4M görüntülenme |
| 6 Eyl | Alex Wormuth (@nftechie_): fly-brain-doom | — |
| 7 Eyl | Ro0oney (YouTube): "I Put A Fly's Conscious Brain into Minecraft" (senin transkript) | 241K / 3 gün |
| 8 Eyl | @_lyraaaa_: "the fly brain can play beat saber" | ~22M görüntülenme, caption şablonu bu |
| 10 Eyl | @nftechie_: "$100 to trade bitcoin"; @alright_mark: paralel park | 3,4M / 1,5M |
| 11 Eyl | Apolotary/fly-lab son commit (Ableton, macOS) | awesome-fly'daki **tek müzik projesi** |
| 13 Eyl | Bugün. Meme "aktif trend", her gün yeni klip | Müzik nişi boş |

Sonuç: müzik açısı hâlâ alınmamış. Şablon belli: **"the fly brain can ___"**. Video 1'in cümlesi: "the fly brain can control my synth" / "the fly brain made a beat".

### 2.2 Veri ve motor seçenekleri

| Seçenek | Veri | Boyut | Dil / donanım | Lisans | Bizim için |
|---|---|---|---|---|---|
| **DesktopFly / Fly Lab locomotor circuit** | MaleCNS v1.0 alt ağı: 16 DN, 622 VNC ara nöron, 220 bacak motor, 153 bacak duyu, 34 AN = 1.045 nöron, 17.224 kenar, 708.689 temas, 880 soma konumu | 1 MB JSON | JS (Node), CPU, 1 kHz | Kod MIT, veri CC BY 4.0 | **Faz 1 motoru** |
| neuprint `male-cns:v1.0` | İstediğin hücre tiplerini API'den çek | tip başına KB–MB | Python | CC BY 4.0 | **Faz 2: song circuit** |
| Janelia feather dosyaları | Tüm ağırlıklar 1,1 GB; sinaps 12,7 GB; anotasyon 13 MB; SWC iskelet 8 nm, precomputed 1 nm | GB | pandas/pyarrow | CC BY 4.0 | Tam ağ aşaması |
| doomfly çekirdeği | MaleCNS tam: 166.700 nöron, 25,6M kenar; KC→MBON dopamin plastisitesi | GB RAM | Python 3.11 + C++ | MIT | Tam ağ adayı (masaüstü) |
| Eon fly-brain | FlyWire 783 (dişi): 138k nöron, 5M sinaps; Brian2 / Brian2CUDA / PyTorch / NEST GPU / GeNN; dt 0,1 ms | GB VRAM | WSL2 + CUDA (RTX 4070'te test) | GPL-2.0; FlyWire **CC BY-NC** | Bilimsel referans; NC lisansı para kazanılan içerikte sorun |
| Shiu et al. 2024 | FlyWire 630/783, Brian2, %91 tahmin doğruluğu | — | Python | MIT | LIF parametre referansı |

Lisans notu: FlyWire verisi CC BY-**NC** 4.0. Reels/TikTok monetizasyonu düşünüyorsan MaleCNS (CC BY 4.0) ile kal; caption'a "MaleCNS v1.0, FlyEM/HHMI Janelia, CC BY 4.0" satırı yeter.

### 2.3 Fly Lab'ın çekirdeği (port için birebir referans)

`locomotor.js` — dt = 1 ms, ayrık LIF:

```
v[i] = max(-1, v[i]*0.9512294 + exc[i] + inh[i] + baseline(0.022) + drive[i] + sensory[i] - adapt[i])
spike: v >= 1  → v = 0, refractory = 2 adım, rate += 95.16258, adapt += 0.01
exc[i] = exc[i]*0.8187308 + gelen_exc ;  inh[i] = inh[i]*0.9048374 + gelen_inh
rate *= 0.9048374 ; adapt *= 0.9950125
ağırlık normalizasyonu: w = 2.4 * weight / max(60, inputTotal[post]) ; işaret korunur (+exc / −inh)
descending girdi: drive[i] = min(0.35, rate*0.004)
motor okuma: activity = rate / (rate + 50), bacak başına 6 kanal (protract/retract/lift/depress/flex/extend)
```

`brain.js` — 10 ms sabit tik; girdiler `drive ∈ [0,1]` (varsayılan 0,7), `turn ∈ [−1,1]`, `feed()` (τ≈6 s); çıktı 6 bacak (LF, LM, LH, RF, RM, RH), `rate/(rate+22)`, 320 ms yumuşatma.

JSON şeması: `neurons[{id, role, type, side, leg 0–5|null, motorChannel, sensoryKind}]`, `edges[[pre, post, weight]]`. Doğrulama: her bacakta `tibia_flexor/extensor`, `trochanter_flexor/extensor` bulunmalı.

Bu kadar. Port edilecek "uygulama" yok; denklemler var.

### 2.4 Ableton köprüsü — doğrulanmış durum

| Yol | Durum | Not |
|---|---|---|
| Windows MIDI Services loopback | Win 11 24H2/25H2/26H1'e 2026 güncellemeleriyle geldi; MIDI Settings app'ten kalıcı loopback çifti (A/B); WinMM API'leri yeni servise yönlendirildi → Live ve python-rtmidi görmeli | `midi loopback create --root-name "FlyProducer"` (geçici) veya Settings app (kalıcı). Live'da "FlyProducer (B)" giriş olarak görünmeli — **doğrula** |
| loopMIDI | 2026'da görünürlük sorunları; düzeltmeler kademeli | Yedek; sorun çıkarsa servis restart |
| AbletonOSC | Live 11+, `Documents\Ableton\User Library\Remote Scripts\AbletonOSC`, Preferences → Control Surface. UDP 11000 in / 11001 out. `/live/device/set/parameter/value track device param value` — değer cihazın **kendi aralığında** (0–1 değil); `/live/device/get/parameters/min` ve `/max` ile normalize et | 12.4 beta'da bazı Remote Script'lerde geri bildirim sorunları bildirildi → 30 dk test |
| Ableton Extensions SDK | Suite Beta 12.4.5+; Node 24.16; gerçek zamanlı ses/sürekli arka plan işlemi yapamıyor | Bizim için değil |
| Max for Live | Yalnız Suite'te | Suite'in varsa OSC alıcı M4L cihazı da seçenek; AbletonOSC yeterli |

Kontrol döngüsü hızı: 10–20 Hz parametre güncellemesi hem OSC (Live ana thread'i) hem CC için rahat. Her sinir adımını göndermeyeceğiz (wiki'yle aynı).

### 2.5 Benzer işler (prior art)

- **Fly Lab** (Apolotary, Eyl 2026): aynı 1.045 nöron, beş mod (Tombola, Fruit Pads, Strings, Ambient, Dark Lab), CoreMIDI + Extensions, macOS. Sonic Field yazısı "sinekler müziği duymuyor; harmoni, tuning, ödül insan tasarımı" diye çerçeveliyor. Bizim fark: sound design odağı, dürüst A/B, kapalı döngü, artist kimliği, Windows.
- **Céleste Boursier-Mougenot, "from here to ear"**: gitar üstünde gezen kuşlar — Fly Lab'ın kendi referansı; Tombola modunun atası.
- **Spikiss** (nöron aktivitesinden beste), **sonicLAB SSNN** (spiking + sounding network), NeuroTechX EEG sonifikasyonu: sonifikasyon literatürü var; connectome tabanlı DAW kontrolü yalnız Fly Lab.
- **Ro0oney** (Minecraft, 14:41): erkek sineğin kanat motor spike'larını doğrudan sese çözdü. Bir DAW'da yapan yok.

### 2.6 Görsel için hazır araçlar

- **neuVid** (connectome-neuprint/neuVid): metin açıklamasından Blender ile MaleCNS nöron animasyonu üretir → 1–2 saniyelik anatomik B-roll için Neuroglancer'dan daha temiz.
- **Fly Brain Atlas** (Three.js, 80 bölge, 1.712 iskelet) ve `locomotor_circuit.json`'daki 880 soma konumu → kendi Three.js nokta bulutu paneli (wiki'nin planı; doğru).
- **Codex** `codex.flywire.ai/?dataset=mcns`: hücre tiplerini görsel keşif için.

---

## 3. Yaratıcı öneriler (öncelik sırasıyla)

1. **Song circuit — sinek gerçekten şarkı söyler.** Erkek Drosophila kanat titreşimiyle *pulse song* (~35 ms aralıklı darbeler) ve *sine song* (~150 Hz) üretir. Devre bilinir ve MaleCNS'de var: P1 (karar) → pIP10 (inen nöron) → vPR6 / dPR1 / TN1 (VNC) → kanat motor nöronları (Lillvis et al. 2024, Current Biology; Nature Neurosci 2024). neuprint'ten bu tipleri çek, aynı LIF ile çalıştır. Çıkış: pulse spike treni → drum trigger / gate; sine aktivitesi → osilatör frekansı. Video cümlesi: "This is the circuit a male fly uses to sing. I let it sequence my drums." Bu, dalgadaki hiçbir klipte olmayan biyolojik olarak dürüst bir müzik hikâyesi.

2. **Gerçek kapalı döngü (video 3+):** Ableton'ın master çıkışından `librosa`/`aubio` ile onset ve RMS çıkar → MaleCNS'teki Johnston organı işitme nöronlarına (JO-A/JO-B, erkek şarkısını algılayan alt tipler) Poisson girdi olarak ver → devre tekrar sese döner. "It listens" iddiası ancak böyle dürüst olur; caption'da "audio features, not biological hearing" notu.

3. **Yürüyüş → polyritim.** Tripod gait'te bacaklar iki üçlü hâlinde dönüşümlü çalışır (LF+RM+LH / RF+LM+RH). 6 bacak = 6 perküsyon sesi; `drive` yükseldikçe tempo/kaos artar. Motor devresinden müzikal olarak en doğal çıktı bu; filtre modülasyonundan daha "anlaşılır" bir ilk klip olabilir.

4. **Spike-to-audio osilatör.** Kanat motor nöron spike trenini ses hızında (48 kHz'e yeniden örnekleyerek) click train olarak render et, Serum/Simpler'da wavetable/sample olarak kullan. "Sinek sesi" preset'i: artist kimliğine giren bir sound design ürünü.

5. **A/B'yi izleyiciye sor.** Video 2'de "A mı B mi" anketi; cevabı bir sonraki videoda aç. Yorum/paylaşım metriklerini doğal olarak besler; ölçüm şablonuna zaten uyuyor.

6. **Caption ve dağıtım.** "the fly brain can ___" formatı + ikinci satırda dürüst kapsam ("1,045-neuron motor circuit, MaleCNS v1.0, simulated activity"). IG/TikTok/X/YT Shorts aynı gün; YouTube'a 3–5 dakikalık süreç videosu (Ro0oney formatı: hedef → hata → düzeltme → sonuç) ikinci hafta.

7. **Track'e dönüşüm (video 6 zaten planda).** Song circuit çıktısından bir Atēş parçası; EP'nin "seasons" konseptine bağlanabilir mi diye bak — bağlanmıyorsa zorlama.

---

## 4. Adım adım plan

Hedef: **Gün 5'te ilk klip yayında.** Süreler tahmin; kayarsa görselleri ertele, deneyi erteleme.

### Aşama 0 — Ortam envanteri (bugün, 45 dk)

Aşağıdakileri wiki `acik-sorular.md`'ye cevap olarak yaz:

```powershell
winver                       # 24H2 / 25H2 / 26H1?
Get-Service -Name "*midi*"   # Windows MIDI Service var mı, Running mı?
python --version ; node --version ; git --version
```

- Live: Help → About → edisyon (Standard/Suite) ve sürüm. Suite ise M4L var demektir (opsiyonel).
- Başlat menüsünde "MIDI Settings" uygulaması var mı? Yoksa Microsoft Store'dan "Windows MIDI Services" araçlarını kur.
- OBS sürümü (30.1+ olmalı), UR12 sürücü paneli → **Loopback** açılıyor mu?
- GPU: laptop ROG Strix'te hangi RTX? (Masaüstünde RTX 4060 Ti var; tam ağ aşaması oraya.)

### Aşama 1 — Repo ve iskelet (1 saat)

```powershell
mkdir fly-producer ; cd fly-producer
git init ; gh repo create fly-producer --public --source=. --remote=origin
uv init --python 3.12
uv add numpy mido python-rtmidi python-osc fastapi "uvicorn[standard]" websockets orjson
uv add --dev pytest ruff
```

Yapı:

```
fly-producer/
  CLAUDE.md               # §5'teki taslak
  docs/wiki/              # mevcut wiki'yi buraya taşı (git ile sürümlensin)
  data/circuits/locomotor_circuit.json   # fly-lab'dan, commit 631ada7f sabit
  data/NOTICE.md          # MaleCNS CC BY 4.0, DesktopFly MIT, fly-lab MIT
  src/fly/sim/lif.py      # locomotor.js portu
  src/fly/sim/circuit.py  # JSON yükleme + doğrulama + sayımlar
  src/fly/readout.py      # gruplar → 0..1, smoothing
  src/fly/mapping.py      # 0..1 → parametre aralıkları (log/lin), deadband
  src/fly/out/midi.py     # mido: note + CC
  src/fly/out/osc.py      # AbletonOSC istemcisi + listener
  src/fly/telemetry.py    # JSONL: experiment_id, take_id, seq, monotonic_ms, sim_ms, event, ...
  src/fly/server.py       # FastAPI + WS → ui/
  src/fly/cli.py          # fly midi-test | osc-test | run | replay
  ui/index.html           # gösterge: 6 aktivite, 3 parametre, koşul, exp id
  experiments/            # wiki'deki EXP kartları
  tests/
```

### Aşama 2 — EXP-000: bağlantı testi, model yok (2 saat)

1. MIDI Settings → Loopback → "FlyProducer" çifti oluştur (kalıcı). Live → Preferences → MIDI: "FlyProducer (B)" girişinde **Track** ve **Remote** açık.
2. AbletonOSC: repo zip → `Documents\Ableton\User Library\Remote Scripts\AbletonOSC` → Live'ı yeniden başlat → Control Surface: AbletonOSC. Log: `Preferences\Log.txt`.
3. Live Set: 1 MIDI track, Serum (veya Wavetable/Operator), 8 bar'lık sabit MIDI cümlesi. Serum'da Configure ile Filter Cutoff, Env decay, Reverb mix'i göster (OSC için parametre index'lerini `/live/device/get/parameters/name` ile al).
4. Kabul:

```powershell
uv run fly midi-test --port "FlyProducer (A)"      # 1 nota + CC20 = 0/64/127 → Live MIDI göstergesi yanar
uv run fly osc-test --track 0 --device 0 --param 3 # min/max'ı çek, %20 / %50 / %80 set → get ile geri oku, ekranda göster
```

Karar: OSC geri okuma ve ~20 Hz set sorunsuzsa **birincil = OSC**, notalar MIDI. Aksi hâlde CC + Ctrl+M.

### Aşama 3 — Gerçek devre (3–4 saat)

1. `locomotor_circuit.json` indir, SHA-256'yı `data/NOTICE.md`'ye yaz. `circuit.py` yüklerken 1.045 nöron / 17.224 kenar saysın ve ekranda göstersin (wiki kuralı: sayıyı yükleyen hesaplar).
2. `lif.py`: §2.3'teki denklemler, CSR, numpy. Sabitleri dosyanın başında adlandır.
3. Altın test: Node ile `fly-lab`'ın `brain.js`'ini 10 s, `drive=0.7, turn=0`, sabit seed ile çalıştırıp bacak başına spike sayısını dök; Python aynı girdiyle ±%5 içinde olsun (`tests/test_golden.py`). Rastgelelik tek yerde (seed'li RNG) olmalı.
4. `readout.py`: 6 bacak, `rate/(rate+22)`, 320 ms EMA. `mapping.py`: filtre için log ölçek 150–6.000 Hz karşılığı 0..1, decay 80–800 ms, reverb 0–0,3; deadband 0,005; 20 Hz.
5. Sim thread'i 10 ms sabit tik (`time.perf_counter`), UI FPS'ten bağımsız. `start/stop/reset`, `set drive/turn`, `poke` (rastgele DN darbesi). Stop'ta all-notes-off + parametreleri başlangıca döndür.
6. Koşul anahtarı: `--condition circuit | fixed | random`. `random`: devre çıkışıyla aynı ortalama/varyans/bant genişliğinde filtrelenmiş gürültü (adil karşılaştırma).

### Aşama 4 — Gösterge, telemetri, replay (3 saat)

- `ui/index.html`: 9:16'ya sığan kadraj; 6 aktivite çubuğu, 3 büyük parametre, koşul, EXP/take, sim süresi, son güncelleme. Renk kuralı: girdi / devre / sese giden kontrol tutarlı.
- Telemetri her olayda JSONL; `fly replay takes/EXP-001_circuit_take-03.jsonl` aynı OSC/MIDI'yi ve göstergeyi yeniden oynatır → "activity replay" çekimleri.
- Sonra (klipten sonra): 880 soma konumuyla Three.js nokta bulutu, rate ile renk.

### Aşama 5 — OBS + EXP-001 (2–3 saat)

1. OBS profili "Fly Producer": MKV, NVENC CQP 20, 48 kHz, iz 1 mix / iz 2 UR12 loopback / iz 3 mikrofon. 30 saniyelik test kaydını **dosyadan dinle**.
2. Her take başında Live'dan keskin sync sesi + göstergede marker + telemetri `sync` olayı.
3. Kayıt: aynı 8 bar × {fixed, random, circuit} × 2–3 take; Ableton'da ayrıca Resampling ile WAV.
4. Bitirince EXP-001 kartını doldur; kutuları gerçekten yapılanlara göre işaretle.

### Aşama 6 — İlk klip (aynı gün, 2–3 saat kurgu sınırı)

- 15–25 s: 0–2 s duyulur önce/sonra → "the fly brain can control my synth" → gösterge + Serum → 6–8 s kesintisiz dinleme → "@atesisme". Yüz opsiyonel.
- Caption: bir cümle iddia + bir cümle kapsam + kaynak satırı + EXP kimliği.
- IG Reels + TikTok + X + YouTube Shorts aynı saatte. `templates/reel-olcum.md`'yi platform başına çoğalt.

### Aşama 7 — Hafta 2: song circuit ve kapalı döngü

1. `uv add neuprint-python navis` ; neuprint token (Google hesabıyla ücretsiz).
2. `fetch_neurons(NC(type=[...]))` ile pIP10, vPR6, dPR1, TN1*, kanat motor tipleri (isimleri MaleCNS Cell Type Explorer'dan doğrula) → `fetch_adjacencies` → aynı JSON şemasına yaz (`role`: descending/interneuron/motor).
3. Aynı `lif.py` ile çalıştır; kanat motor spike'ları → drum trigger; sine grubu → osilatör. Video 2–3.
4. Audio feedback: `aubio` onset + RMS → JO nöron gruplarına Poisson girdi. Video 4.

### Aşama 8 — Sonrası (talebe göre)

Tam MaleCNS: masaüstünde doomfly çekirdeği (MIT) veya WSL2'de Eon PyTorch backend. Tercih öğrenme ancak "hangi ağırlık, hangi ödül, hangi test" cevaplanınca. Neuroglancer/neuVid B-roll ne zaman istersen; müzik bağlantısını bloklamaz.

---

## 5. Claude Code için

### CLAUDE.md taslağı

```markdown
# fly-producer
Simülasyon: ölçülmüş MaleCNS alt devresi (data/circuits/*.json), ayrık LIF (src/fly/sim/lif.py, dt=1ms, 10ms tik).
Çıkış: AbletonOSC (birincil, parametreler) + MIDI (notalar, yedek CC). Port adları config/live.toml'da.
Kurallar:
- Sim adımı UI/OBS FPS'ten bağımsız; her koşul (fixed/random/circuit) aynı nota cümlesi.
- Her çalıştırma telemetri JSONL yazar (experiment_id, take_id, seq, monotonic_ms, sim_ms, event_type, group_id, value, mapped_value, target, condition).
- Yüklenen devrenin nöron/kenar sayısı hesaplanır ve gösterilir; sabit sayı yazılmaz.
- "Sinek öğrendi / dinliyor / bilinçli / dünyada ilk" ifadeleri koda, UI'ya ve README'ye girmez.
- Üçüncü taraf kod/veri: data/NOTICE.md'de lisans + commit hash.
Komutlar: uv run pytest ; uv run ruff check ; uv run fly {midi-test|osc-test|run|replay}
Kabul ölçütleri: experiments/EXP-001-plan.md
```

### İlk oturum prompt'u (küçük tut)

> "Aşama 2: `fly midi-test` ve `fly osc-test` komutlarını yaz. midi-test verilen porta 1 nota ve CC20'ye 0/64/127 gönderip her olayı telemetri JSONL'e yazsın. osc-test AbletonOSC'den `/live/device/get/parameters/min` ve `/max` ile aralığı çekip `/live/device/set/parameter/value` ile %20/%50/%80'e set etsin, `/live/device/get/parameter/value` ile geri okusun, farkı ekrana bassın. Kabul: Live'da MIDI göstergesi yanıyor, geri okunan değer hedefin ±%1'i içinde. Test: port yokken anlaşılır hata."

Sonraki oturum: "Aşama 3.1–3.3: circuit.py + lif.py + golden test." Tek oturumda üç aşamayı isteme.

---

## 6. Riskler ve kaçınılacaklar

| Risk | Erken belirti | Önlem |
|---|---|---|
| Windows MIDI Services portu Live'da görünmüyor | Preferences → MIDI'de "FlyProducer (B)" yok | loopMIDI + servis restart; o da olmazsa önce OSC yolu (parametre kontrolü MIDI'siz de çalışır; UR12'de MIDI I/O yok, sanal port şart) |
| AbletonOSC 12.4.x'te kırık | Log.txt'de Traceback | CC yolu; Remote Script'i temiz kopyayla yeniden kur |
| Devre çıkışı "sıkıcı" (az değişken) | 6 kanal hep 0,6 civarı | `drive` süpürmesi, `poke`, `turn` otomasyonu; readout'ta yüksek geçiren + normalizasyon (kaydet!) |
| Rastgele koşul kasıtsız kötü | Random takes kulağa gürültü | Aynı spektral istatistik; ikisini de aynı deadband/smoothing'den geçir |
| Over-research nüksü | Yeni link ekleme isteği | Kural: ilk klip çıkana kadar `wiki/sources` dondurulur |
| Trend sönüyor | Gün 10+ | İlk klip ham olabilir; "sinema" video 2'ye |
| FlyWire (NC) verisi karışır | Eon/Shiu verisi kullanımı | Monetize içerikte yalnız MaleCNS |

---

## Kaynaklar

- Trend/zaman: [Know Your Meme](https://knowyourmeme.com/memes/fruit-fly-brain-simulations) · [PC Gamer](https://www.pcgamer.com/hardware/after-google-mapped-an-adult-male-fruit-flys-brain-software-engineers-made-it-play-doom-mario64-and-beat-saber/) · [Ro0oney video](https://www.youtube.com/watch?v=BUkLWjcoBc0)
- İndeks: [cobanov/awesome-fly](https://github.com/cobanov/awesome-fly)
- Motor/veri: [Apolotary/fly-lab](https://github.com/Apolotary/fly-lab) (`src/vendor/desktop-fly/locomotor.js`, `data/locomotor_circuit.json`) · [DenisSergeevitch/desktop-fly](https://github.com/DenisSergeevitch/desktop-fly) · [MaleCNS download](https://male-cns.janelia.org/download/) · [fly_connectome_data_tutorial](https://github.com/sjcabs/fly_connectome_data_tutorial) · [neuprint-python](https://github.com/connectome-neuprint/neuprint-python)
- Bilimsel motorlar: [philshiu/Drosophila_brain_model](https://github.com/philshiu/Drosophila_brain_model) · [eonsystemspbc/fly-brain](https://github.com/eonsystemspbc/fly-brain) · [nftechie/doomfly](https://github.com/nftechie/doomfly)
- Song circuit: [Lillvis et al. 2024, Current Biology](https://www.cell.com/current-biology/fulltext/S0960-9822(24)00015-0) · [Nature Neuroscience 2024](https://www.nature.com/articles/s41593-024-01738-9)
- Ableton: [AbletonOSC](https://github.com/ideoforms/AbletonOSC) · [Extensions FAQ](https://help.ableton.com/hc/en-us/articles/27303428331420-Ableton-Extensions-FAQ) · [Extensions SDK](https://www.ableton.com/en/live/extensions/)
- Windows MIDI: [Windows MIDI Services — bilinen sorunlar](https://devblogs.microsoft.com/windows-music-dev/windows-midi-services-rollout-known-issues-and-workarounds/) · [Loopback transport](https://microsoft.github.io/MIDI/kb/virtual-loopback/) · [Loopback oluşturma](https://microsoft.github.io/MIDI/kb/how-to-create-loopback-endpoints-using-tools/) · [Genel bakış](https://microsoft.github.io/MIDI/overview/) · [loopMIDI notu](https://retouchcontrol.com/important-information-about-loopmidi-and-windows-11/) · [mido/rtmidi](https://mido.readthedocs.io/en/stable/backends/rtmidi.html)
- Prior art: [Sonic Field — Fly Lab](https://sonicfield.org/fly-lab-male-connectome-ableton-live) · [Spikiss](https://link.springer.com/chapter/10.1007/978-3-319-76054-4_13) · [sonicLAB SSNN](https://www.sonic-lab.com/ssnn-page) · [Neural sonification](https://kjohnsen.org/post/neural-sonification/)
- Ses kaydı: [UR12 incelemesi — loopback var, MIDI I/O yok](https://higherhz.org/reviews/equipment/steinberg-ur12/) · [UR22 loopback + OBS](https://blog.yummybeats.com/tips-troubleshootings/screen-capturing-live-stream-your-daw-audio-output-full-duplex-asio-with-steinberg-ur22-loopback/) · [UR12 manual](https://download.steinberg.net/downloads_hardware/UR12/UR12_documentation/Manual/ur12_pt_om_a0.pdf)
- Görsel: [neuVid](https://github.com/connectome-neuprint/neuVid) · [fly-brain-atlas](https://github.com/ashemag/fly-brain-atlas)

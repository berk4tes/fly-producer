# Fly Producer — AI devralma notu

Bu dosya, 20 Eylül 2026 itibarıyla başka bir ChatGPT/Codex/Claude oturumunun
projeyi güvenli ve hızlı devralması için hazırlanmış güncel başlangıç noktasıdır.
Sohbet özetine güvenmek yerine önce bu dosyayı ve aşağıdaki zorunlu kaynakları
oku. Eski planlar tarihsel bağlamdır; bu dosyadaki **bugünkü hedef sırası**
önceliklidir.

## Zorunlu ilk davranış

1. `/Users/berk/Documents/fly-producer` deposunda çalış.
2. `AGENTS.md`, `README.md`, bu dosya, `docs/NEXT-SESSION.md`,
   `docs/wiki/wiki/index.md`, `docs/wiki/wiki/kararlar.md` ve
   `docs/wiki/wiki/log.md` dosyalarını tamamen oku.
3. `git status --short` çalıştır. Çalışma ağacı kasıtlı olarak kirli ve yaklaşık
   40 değişiklik içeriyor. Kullanıcının/önceki ajanların işlerini silme; `reset`,
   `checkout --`, toplu geri alma veya temizlik yapma.
4. Kod değiştirirsen `apply_patch` kullan, ilgili testleri ve sonunda `npm test`
   çalıştır. Ableton entegrasyonunu değiştirdiysen gerçek Live geri okumasını da
   kullanıcıyla doğrula.
5. Her maddi karardan sonra wiki dizinini ve kronolojik günlüğü güncelle.
6. Kullanıcı ilk Reel'i bugün çıkarabilmek istiyor. Yeni araştırma, reward,
   nikotin, çoklu sinek ve dekor iyileştirmeleri ilk kaydı bloklamamalı.

## Kullanıcının yaratıcı hedefi

- Ana görüntü: solda büyük, sıcak ışıklı minimal stüdyo; gerçekçi sinek synth
  çalıyor. Sağda yalnız anlaşılır neural activity paneli.
- İlk müzik: melankolik/karanlık gelişen pad, kısa ve duyulur transient.
- Görsel ve müzik bilimsel-laboratuvar hissi taşımalı fakat ilk Reel için ağır
  akademik deney iddiası gerekmiyor.
- Ekran üstü İngilizce; kullanıcı hook cümlesini sonradan editte ekleyecek.
- İlk hedef yayınlanabilir tek Reel. Reward/Reject/Generate variation daha sonra.
- Mevcut sistem biyolojik öğrenme, ölçülmüş dopamin veya tam beyin değildir.

## Bugün kodda bulunan Dark Neural profil

Kaynak: `src/composition.js`.

- `Scored` artık `dark-neural-v1`.
- Önerilen tempo 104 BPM, 4/4, sekiz ölçü; 32 beat, yaklaşık 18,46 saniye.
- Kayıt **tek turdur**. Server klipte `looping=0` ayarlar, sekizinci ölçü sonunda
  durur. Live'da elle loop açmak uygulamanın replay saatini desteklenen biçimde
  tekrar ettirmez; sürekli loop gerekirse ayrı ve açık bir özellik olarak ekle.
- Bölümler: 1–2 anchor, 3–4 explore, 5–6 tension, 7 release, 8 home.
- Normal akor dört görünür/fiziksel notadır.
- Akor paleti: Dm(add9), Bbmaj7/D, Gm9(no5)/F, Ebmaj7(#11)/D,
  Asus(b9)/D. Geçişler insan yazımı sınırlı grafiktir; seçim nöral tension'a en
  yakın izinli durumdur.
- `tension = 0.5*hindFront + 0.3*energy + 0.2*burst`.
- Tension > 0.78 ve burst > 0.55 birlikteyse düşük velocity'li beşinci ses
  duyulur; `physical:false`, `visible:false`, yani sineğe sahte tuş bastırılmaz.
- Bas da Ableton'da duyulur fakat görünür kompakt klavyede çalınmaz.
- Velocity: akor 56–82, motif 62–104, bas 46–70, tension 28–52.
- Motif spike-delta onsetlerinden gelir, scored modda sekizlik grid'e alınır.
- Görünür performans iki oktava sıkıştırıldı. Seed 1337 raporunda 49 fiziksel
  olayın 45'i bir bacağa atanıyor; gizli beş ses bu başarısızlık hesabına girmez.

## Ableton ve eşzamanlılık

- `Prepare new take` sekiz ölçülük MIDI klibini tamamen Live'a yazar ve notaları
  geri okuyarak doğrular. Kullanıcı klibi çalmadan önce Live piano roll'da bütün
  MIDI'yi görebilir.
- `Play prepared take` Live'ın gerçek clip position değerini yaklaşık 50 ms'de
  bir sorgular. Neural panel ve hareket bu saate bağlıdır. Audio ve MIDI ise Live
  tarafından kendi saatinde çalınır; 50 ms görsel sorgu audio gecikmesi değildir.
- Klip sekizinci ölçüde biter ve otomatik durur.
- Mevcut ana `Studio 3D` GLB, eski Circuit/Raw/seed 1337, 24 saniyelik baked
  take'tir. Yeni Dark Neural müzikle kendiliğinden eşleşmez. Yeni notaları hemen
  doğrulamak için `Motion debug` kullanılabilir. Reel'de yeni müzik ile ana
  Blender sahnesi birebir eşleşecekse yeni take ile Blender pose/GLB cache yeniden
  üretilmelidir.

## Synth otomasyonu

Kod control-rate OSC modülasyonunu yumuşatıyor:

| Kaynak | Anlam | Önerilen parametre payı | Smoothing |
|---|---|---:|---:|
| energy | timbre/brightness | %25–60 | 450 ms |
| left/right | stereo/movement | %30–58 | 700 ms |
| hind/front | space/tension | %18–42 | 1200 ms |

Bu yaklaşık 20 Hz kontrol verisidir; audio-rate LFO değildir. `smooth` eğrisi
ani OSC sıçramalarını azaltır.

Mevcut `config/local.json` kişisel Operator mapping'idir ve eski, geniş
aralıkları içerir. Dosya Git dışında kalmalı ve otomatik ezilmemelidir. İlk
pipeline testi Operator ile yapılabilir. Nihai ses için Serum'u doğrudan onlarca
plugin parametresine bağlamak yerine bir Ableton Instrument Rack kur:

1. Serum'u Instrument Rack içine koy.
2. Macro 1 adını `NEURAL TIMBRE` yap; Serum filter cutoff + az wavetable position
   bağla. Sert distortion veya volume bağlama.
3. Macro 2 `NEURAL MOTION`; az wavetable position/chorus width bağla. Stereo
   değişim mono uyumluluğu bozmayacak kadar küçük olsun.
4. Macro 3 `NEURAL SPACE`; reverb mix/decay ve gerekirse çok az resonance bağla.
5. Fly Producer mapping'lerini Rack Macro 1–3'e yönlendir; önce Test ile geri
   okumayı doğrula.

Başlangıç Serum pad'i için güvenli tasarım: attack 80–180 ms, release 2,5–4 s,
5–7 voice düşük detune, low-pass filtre, hafif chorus, %20–30 reverb ve nota
temasını duyuracak kısa yumuşak transient. Preset seçimi kullanıcı kulağıyla
yapılacak; ajanın “iyi duyuluyor” varsayması kabul değildir.

## Sağ neural görünüm

- Model 1.045 nöron/17.224 kenarlı ölçülmüş MaleCNS motor alt ağını kullanır;
  880 nöronda soma konumu vardır.
- Panel tam beyin değildir. Ölçülmüş konumlar + simüle aktivite gösterir.
- Planlanan sonraki katman: lisansı doğrulanmış soluk tam-beyin **referans
  anatomisi** arka planda, mevcut motor-alt-ağ aktiviteye göre renk değiştiren ön
  planda. Renk kırmızı olmak zorunda değil. Veri/lisans olmadan sahte tam-beyin
  silueti ekleme ve motor alt ağı tam beyin diye etiketleme.

## Doğrulanan ve doğrulanmayan durum

- `npm test`: 63/63 geçti (20 Eylül 2026, Apple Silicon Mac).
- `npm run doctor`: Node 24.14.1, darwin arm64, local config, AbletonOSC ve
  assetler bulundu.
- Dark Neural kod/test doğrulaması tamamlandı.
- Gerçek Mac Live kabulü tamamlandı: Ableton Live 12.2 bağlandı; Circuit + Dark
  Neural + seed 1337 klibi 104 BPM / 4/4'te 54 MIDI notasıyla Live'a yazıldı,
  geri okundu, çaldı ve 32 beat sonunda loop etmeden durdu.
- `Analog Slow Sweep Pad` adlı yerleşik Operator preset'iyle energy → Osc-B
  Level, left/right → Filter Freq ve hind/front → Filter Res eşlemelerinin üçü de
  yazma/geri okuma testinden geçti. Bu yalnız teknik kabul sesidir; nihai tını
  kabulü değildir.
- Bu Mac'te Live'ın Plug-Ins listesi boş göründü; Serum kurulu veya taranmış
  değil. Yeni Dark Neural + Serum ses kabulü henüz yapılmadı.
- Yerel Live seti Git dışında
  `ableton/EXP-001 Project/Fly Producer Reel 001 Project/Fly Producer Reel 001.als`
  konumuna kaydedildi.
- Yeni Dark Neural take ana Blender GLB'ye henüz bake edilmedi.
- İlk Reel OBS/WAV kaydı henüz alınmadı.

## Bugünkü hedef sırası — değiştirme

1. **Tamamlandı:** Operator ile Circuit + Dark Neural + seed 1337 tek turu gerçek
   Mac Live 12.2'de üretildi, geri okundu ve sekizinci ölçüde durdu.
2. Serum'u lisanslı kurulum mevcut olduğunda Live'a tarat; Instrument Rack + üç
   neural macro kur. Preset/tınıyı kullanıcıyla
   dinleyerek ayarla; önce güvenli dar aralıklar.
3. Aynı take'in WAV'ını kaydet ve 18,46 saniyelik müzikal sonucu değerlendir.
   Gerekirse yalnız müzik/parametre aralıklarını küçük adımlarla düzelt.
4. Kabul edilen kesin take'i Blender pose/GLB cache'e bağla. Ana sahne, tuşlar ve
   neural panel aynı take saatini göstermeli.
5. Firefox performans/FPS kontrolü, ardından OBS ekran + ayrı Live WAV kaydı.
6. Edit, kısa hook ve paylaşım. Reward sistemi ve tam-beyin referansı sonraki iş.

## Yeni ajana gönderilecek prompt

Aşağıdaki metni yeni sohbetin ilk mesajı olarak kullan. Repo erişimi yoksa bu
dosyanın tamamını da mesaja ekle.

> `/Users/berk/Documents/fly-producer` projesini devral. Önce hiçbir değişiklik
> yapmadan `AGENTS.md`, `docs/AI-HANDOFF-2026-09-20.md`, `README.md`,
> `docs/NEXT-SESSION.md`, `docs/wiki/wiki/index.md`, `docs/wiki/wiki/kararlar.md`
> ve `docs/wiki/wiki/log.md` dosyalarını tamamen oku; ardından `git status
> --short` ve `npm test` çalıştır. Çalışma ağacı kirliyse mevcut kullanıcı
> değişikliklerini silme, reset/checkout/cleanup yapma. Bugünkü tek hedef ilk Reel'i
> çıkaracak kadar hızlı ilerlemek. Önce 104 BPM, 4/4, 8 ölçülük Circuit + Dark
> Neural + seed 1337 take'inin gerçek Mac Ableton 12.2 kabulünün tamamlandığını
> devir notundan doğrula; yeniden kurmak yerine kayıtlı seti aç. Sonra kullanıcıda
> lisanslı Serum kurulumu varsa Serum'u Ableton
> Instrument Rack içindeki üç macro üzerinden bağla ve kullanıcıyla dinleyerek
> dark/melancholic pad'i ayarla. Kabul edilen take'ten sonra yeni müziği Blender
> GLB animasyonuna bake et; eski 24 saniyelik GLB'yi yeni müzikle eşleşiyor gibi
> sunma. Sağ panel motor-alt-ağdır, tam beyin değildir. Reward, nikotin, çoklu
> sinek, kapsamlı araştırma ve dekor iyileştirmeleri ilk Reel'i bloklamasın. Her
> değişiklikte ölçülmüş anatomi, simüle aktivite, insan tasarımı mapping ve
> öğrenmeyi birbirinden ayır; ilgili testleri ve sonunda `npm test` çalıştır;
> maddi kararları wiki index + log'a yaz. Önce okuduklarından güncel durumu ve
> yapacağın ilk üç somut adımı özetle, sonra birinci adıma başla.

## Kullanıcıya soru sormadan varsayılabilecekler

- MacBook Apple Silicon, Firefox, Live 12 Suite ve AbletonOSC mevcut.
- İlk Reel tek sinek + synth/piano + iki monitör + neural paneldir.
- Final oran sonradan editte seçilecek; web görünümünü 9:16'ya kilitleme.
- İlk sonuç one-shot sekiz ölçüdür; loop özelliği şimdi gerekli değildir.
- İlk sound pad'dir; pluck ana yön değildir.
- Kullanıcı hook yazısını editte ekleyecek.

## Kullanıcı onayı gerektirenler

- Nihai Serum preset/tını kabulü.
- Hangi kesin take/seed'in Blender'a bake edileceği.
- Kayıt ve yayınlama.
- Üçüncü taraf tam-beyin asset'inin lisansı ve görsel kullanımı.
- Reward/learning tasarımına geçiş.

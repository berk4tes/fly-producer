# Yeni kaynakları bulma ve wiki'ye işleme

[Dizin](index.md) · [Kaynaklar](kaynak-karsilastirma.md) · [Bakım kuralları](../SCHEMA.md) · [Kaynak şablonu](../templates/kaynak.md)

Yeni belge, video, not veya repo göndermen yararlı. En çok değer katan şey link sayısını büyütmek değil, sıradaki kararımızdaki belirsizliği azaltmak: gerçek veri mi, hangi motor, Windows'ta çalışıyor mu, nasıl kontrol ediliyor, görsel hangi durumdan besleniyor?

## Dört araştırma hattı

| Hedef | Arama örneği | Sonraki adım |
|---|---|---|
| Gerçek ölçülmüş devre | `MaleCNS connectome LIF source code motor subset` | README'den özgün veri ve simülatöre git |
| Müzik ve modülasyon | `connectome sonification MIDI synthesis`, `fly brain sound design` | Kaynak mı yalnız videoda iddia mı ayır |
| 3B ve canlı veri | `MaleCNS soma coordinates bodyId Three.js`, `Neuroglancer segment colors Python` | ID/birim/sürüm eşleşmesini kontrol et |
| Kayıt / yayın | `site:obsproject.com/kb application audio capture`, `site:about.fb.com trial reels` | Resmî belgenin tarihini ve hesabına uygulanabilirliğini kontrol et |

Sonification, sinir etkinliğini sese çevirmek anlamında kullanılabilir; modelin hedefli beste öğrenmesi anlamına otomatik gelmez. Kaynakları bu iki soruya göre ayır. Gereksiz yeni ML modeli eklemeden önce mevcut çıktının ne yaptığına bak.

## GitHub'da yararlı takip sırası

1. README'nin teknik sınırlar ve veri bölümlerini oku. Canlı demo kadar veri indirme/kurma yoluna bak.
2. Upstream kaynağı bul: proje başka bir motorun arayüzü mü, kendi simülatörü mü? Fork'un son commit'ini ve özgün depoyla farkını incele.
3. Gerçek veri dosyaları, nöron ID'leri ve yükleyiciyi bul. Koddaki `random`, `sample`, `synthetic`, `oracle`, `teacher`, `policy`, `reward` sözcüklerinin bağlamını oku. Tek başına bir kelime projeyi sahte yapmaz; o parçanın karar içindeki rolünü anlamaya yarar.
4. `encoder` girdiyi nasıl veriyor, `decoder` çıktıyı nasıl seçiyor, öğrenen ağırlıklar nerede? Bunları tek bir akış olarak çiz.
5. Görsel dosyasında aktivite nereden geliyor? RNG ile dekor mu, ses analizine tepki mi, aynı simülasyonun durumları mı? Anatomik XYZ'lerin kaynağı ayrı kontrol edilir.
6. Kurulum/sürüm/işletim sistemi, açık issue'lar ve lisans/NOTICE/asset attribution dosyalarını oku. Bir README'nin Windows beklentisi, Windows testi değildir.
7. Commit'i sabitle; küçük yerel sınamayla sonucu ayrıca doğrula. Kaynaktaki komutları anlamadan otomatik çalıştırma.

## Videolar için gönderme biçimi

Özgün video URL'si, kanal ve başlık, yayın tarihi, ilgilendiğin zaman aralığı, transkript ve açıklamadaki repo bağlantısı birlikte çok iş görür. “14:41'de nöronlardan müzik çıkardığını söylüyor; bunu nasıl yaptığını bulmak istiyorum” gibi tek soru, saatlerce anlatıyı yeniden izlemekten daha verimli araştırma başlatır.

Gönderdiğin Minecraft transkriptindeki girdi eşlemesi yaklaşık 3:58, dönüş davranışı yaklaşık 5:06, hava bilgisi yaklaşık 12:11, başlangıç ev konumu yaklaşık 13:12 ve şarkı iddiası yaklaşık 14:41'de. Bunlar otomatik transkript işaretleridir; özgün videoda tekrar doğrulanmalı. Metin yaklaşık 19:30'da kesiliyor. “Canlı doku” gibi ifadeleri teknik kaynak yerine alamıyoruz. [Ham metin](../raw/kullanici-transkripti.txt).

## Her kaynak için beş cümle

Bu kaynak ne yapıyor? Hangi veriyi gerçekten kullanıyor? Bizim hangi kararımızı değiştiriyor? Hangi kısmı doğrulamadık? Sonraki en küçük test ne? Bu beş cevap yoksa kaynak şimdilik bir okuma kuyruğu maddesi olarak kalabilir.

Yeni kaynağı `raw` içinde özgün hâliyle veya URL/sürüm manifestiyle sakla; kartını `wiki/sources` içine ekle; ilgili konu sayfasını güncelle. Sonra dizin ve günlüğe işle. Karpathy'nin önerisinden aldığımız temel düzen bu; wiki'nin otomatik olarak yanılmaz veya kendiliğinden güncel kaldığını varsaymıyoruz. [Özgün LLM Wiki metni](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f).

## Ne zaman araştırmayı durdurup kod yazmalı?

Sıradaki aşamanın girdisi/çıktısı, veri kaynağı ve kabul ölçütü belliyse prototipe geç. Şu an tek synth'in tek CC kontrolü için yeni bilimsel makale gerekli değil. Gerçek soma koordinatları, tam ağ performansı ve öğrenme iddiası gündeme geldiğinde ilgili araştırmayı derinleştir. Her yeni linkin ilk teslimi geciktirmesine izin verme.

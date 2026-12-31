# Görev: Kindred'ı Google Play Console'a ekle

Bu yazı, tarayıcıda çalışan Claude'a verilmek için hazırlandı. Son güncelleme:
31 Aralık 2026.

## Görevin

Google Play Console'da Kindred uygulamasını oluştur, mağaza sayfasını ve
"Uygulama içeriği" formlarını doldur, paketi önce **dahili teste** yükle. Üretime
(herkese açık yayına) gönderme.

## Uyman gereken sınırlar

- Giriş, şifre, doğrulama kodu, kimlik ve ödeme adımlarını kullanıcıya bırak.
- Sözleşme veya beyan kutusu işaretlemeden önce ne olduğunu söyle, onay iste.
- "İncelemeye gönder", "Yayınla", "Kullanıma sun" ve silme düğmelerine basmadan
  önce her seferinde sor.
- Paket adı ve "ücretsiz" seçimi sonradan kolay değişmez. Kaydetmeden önce
  kullanıcıya göster.
- Bu yazıda cevabı olmayan bir soru çıkarsa tahmin etme, kullanıcıya sor.
- Test listesine kullanıcının vermediği hiçbir e-posta adresini ekleme.

## Uygulama hakkında

Kindred doğum günlerini hatırlatır: isim ve tarih eklenir, gün gelmeden bildirim
gelir. Android ana ekran widget'ı vardır. Bu bir oyun değil, uygulamadır.

Her şey telefonda kalır. Hesap, giriş, sunucu, reklam, analiz, uygulama içi satın
alma ve kullanıcılar arası iletişim yoktur.

| Alan | Değer |
|---|---|
| Paket adı | `com.erensuner.kindred` |
| Sürüm | 3.3.0 |
| Hedef SDK / en düşük SDK | 36 / 24 (Android 7.0) |
| Tür | Uygulama, ücretsiz |
| Kategori | Yaşam tarzı (Lifestyle) |
| Varsayılan dil | Türkçe (tr-TR); ikinci dil İngilizce (en-US) |
| Gizlilik politikası | https://erensuner.github.io/kindred/privacy-policy.html |

## Projeye nasıl ulaşırsın

Depo herkese açık, giriş gerekmez. Güncel kod **`redesign`** branch'inde; `main`
eski koddur, oraya bakma.

| Ne | Adres |
|---|---|
| Depo | https://github.com/ErenSuner/kindred/tree/redesign |
| Mağaza klasörü | https://github.com/ErenSuner/kindred/tree/redesign/assets/store |
| Ad, kısa ve tam açıklama (TR, EN) | https://raw.githubusercontent.com/ErenSuner/kindred/redesign/assets/store/listing.md |
| Form cevapları ve izin gerekçeleri (EN) | https://raw.githubusercontent.com/ErenSuner/kindred/redesign/assets/store/data-safety.md |

Bilgisayardaki kopya: `C:\dev\kindred`. Yüklenecek dosyalar:

| Dosya | Konum | Durum |
|---|---|---|
| Uygulama simgesi, 512x512 | `C:\dev\kindred\assets\store\play-icon-512.png` | Hazır |
| Öne çıkan görsel, 1024x500 | `C:\dev\kindred\assets\store\feature-graphic.png` | Hazır |
| Telefon ekran görüntüleri | Kullanıcı verecek | **Eksik** |
| Uygulama paketi (`.aab`) | Kullanıcı verecek | **Eksik** |

Dosyayı kendin seçemiyorsan yükleme penceresini aç ve kullanıcıdan yukarıdaki
dosyayı seçmesini iste.

## Eksikler

Başlamadan önce kullanıcıya bunları sor. İlk ikisi yoksa formları ve metinleri
doldurabilirsin, ama sürüm yüklenemez veya mağaza sayfası tamamlanmaz.

1. **AAB paketi.** Henüz alınmadı. Proje klasöründe `npm run build:production`
   ile alınır, bitince Expo'nun verdiği bağlantıdan `.aab` indirilir. Eski
   `.apk` dosyalarını yükleme.
2. **En az 2 telefon ekran görüntüsü.** Uydurma isimlerle çekilmeli; gerçek
   kişilerin adı görünen bir görüntüyü yükleme.
3. **İletişim e-postası.** Mağazada herkese görünür. Hangisi olacağını kullanıcı
   söyler.
4. **Geliştirici hesabı.** Açık ve doğrulanmış mı? Kişisel mi, kurumsal mı? Hangi
   tarihte açıldı?
5. **Test kullanıcıları.** Dahili test için en az kullanıcının kendi adresi,
   kapalı test gerekiyorsa en az 12 kişi.
6. **Telefonda son denemeler.** "Telefon takvimine aktar", "Rehberden doğum
   günlerini al" ve gerçek bir 00:00 bildirimi son sürümde denenmedi. Bunlar
   dahili testi engellemez, üretimden önce bitmeli.

## Adımlar

### 1. Uygulamayı oluştur

Ad: `Kindred: Doğum Günü Takvimi`. Varsayılan dil Türkçe, tür uygulama, ücretsiz.
Beyan kutuları için kullanıcıdan onay al. Uygulama listede zaten varsa yenisini
açma, onunla devam et.

### 2. Mağaza sayfası

Metinleri `listing.md` dosyasından olduğu gibi al. Türkçeyi doldur, sonra
İngilizce (en-US) çevirisini ekle. Simgeyi, öne çıkan görseli ve ekran
görüntülerini yükle. Kategori: Yaşam tarzı.

### 3. Uygulama içeriği

Menü adları değişmiş olabilir. Ekranda aşağıdakilerin hangisi varsa doldur.

| Bölüm | Cevap |
|---|---|
| Gizlilik politikası | Yukarıdaki adres |
| Reklamlar | Yok |
| Uygulama erişimi | Tüm işlevler özel erişim olmadan kullanılabilir |
| Hedef kitle | 13 yaş ve üzeri. 13 yaş altı grupları seçme |
| Veri güvenliği | Kullanıcı verisi toplanmıyor ve paylaşılmıyor |
| Reklam kimliği | Kullanılmıyor |
| Haber, sağlık, finans, resmi kurum | Hiçbiri değil |
| Hesap silme | Uygulamada hesap yok |

**İçerik derecelendirmesi:** Kategori olarak oyun dışı, yardımcı uygulama
seçeneğini seç. Şiddet, cinsellik, küfür, uyuşturucu, kumar, kullanıcılar arası
iletişim, konum paylaşımı ve dijital satın alma sorularının cevabı hayır.

**Veri güvenliği neden "hayır":** Google, cihazdan dışarı gönderilen veriyi
toplanmış sayar. Uygulama hiçbir şey göndermez. Rehber yalnızca cihazda okunur.
Yedeği kullanıcı kendisi paylaşır.

**İzin gerekçesi sorulursa** İngilizce metinleri `data-safety.md` dosyasındaki
"Permissions, if asked" bölümünden al. Rehber izni için ayrı bir beyan formu
çıkarsa cevapları göndermeden önce kullanıcıya göster.

### 4. Dahili test

Test ve yayın bölümünde dahili test sürümü oluştur. Play App Signing sorulursa
Google'ın önerdiği seçenekte kal ve kullanıcıya bildir. `.aab` dosyasını yükle.

Sürüm notu:

- tr-TR: `Kindred'ın ilk sürümü: doğum günü hatırlatmaları, ana ekran widget'ı ve önemli günler için kırmızı takvim yaprağı.`
- en-US: `The first release of Kindred: birthday reminders, a home screen widget, and a red calendar page for important birthdays.`

Hata ve uyarıları kullanıcıya aynen aktar. Sürümü teste açmadan önce sor.

### 5. Kapalı test ve üretim

Kişisel hesap 13 Kasım 2023'ten sonra açıldıysa üretim için önce kapalı test
gerekir: en az 12 kişi, kesintisiz 14 gün katılmış olmalı. Dahili test bunun
yerine geçmez. Kaynak:
https://support.google.com/googleplay/android-developer/answer/14151465

Bu durumda kapalı test kanalını hazırla, testçi listesini kullanıcıdan iste ve
orada dur. Üretim başvurusunu kullanıcı kendisi yapar.

## Bitince

Kullanıcıya kısaca yaz: ne dolduruldu, ne eksik kaldı, Play Console hangi hata
veya uyarıları gösterdi, sıradaki adım ne.

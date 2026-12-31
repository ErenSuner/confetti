# Görev: Confetti'yi Google Play Console'a ekle

Bu yazı, tarayıcıda çalışan Claude'a verilmek için hazırlandı. Son güncelleme:
31 Aralık 2026.

## Görevin

Google Play Console'da Confetti uygulamasını oluştur, mağaza sayfasını ve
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

Confetti doğum günlerini hatırlatır: isim ve tarih eklenir, gün gelmeden bildirim
gelir. Android ana ekran widget'ı vardır. Bu bir oyun değil, uygulamadır.

Her şey telefonda kalır. Hesap, giriş, sunucu, reklam, analiz, uygulama içi satın
alma ve kullanıcılar arası iletişim yoktur.

| Alan | Değer |
|---|---|
| Paket adı | `com.erensuner.confetti` |
| Sürüm | 3.3.0, sürüm kodu 11 |
| Mağazada görünecek e-posta | erenn.suner@gmail.com |
| Hedef SDK / en düşük SDK | 36 / 24 (Android 7.0) |
| Tür | Uygulama, ücretsiz |
| Kategori | Yaşam tarzı (Lifestyle) |
| Varsayılan dil | Türkçe (tr-TR); ikinci dil İngilizce (en-US) |
| Gizlilik politikası | https://erensuner.github.io/confetti/privacy-policy.html |

## Projeye nasıl ulaşırsın

Depo herkese açık, giriş gerekmez. Güncel kod **`redesign`** branch'inde; `main`
eski koddur, oraya bakma.

| Ne | Adres |
|---|---|
| Depo | https://github.com/ErenSuner/confetti/tree/redesign |
| Mağaza klasörü | https://github.com/ErenSuner/confetti/tree/redesign/assets/store |
| Ad, kısa ve tam açıklama (TR, EN) | https://raw.githubusercontent.com/ErenSuner/confetti/redesign/assets/store/listing.md |
| Form cevapları ve izin gerekçeleri (EN) | https://raw.githubusercontent.com/ErenSuner/confetti/redesign/assets/store/data-safety.md |

Bilgisayardaki kopya `C:\dev\kindred` klasöründe. Klasör uygulamanın eski adını
taşıyor; mağazaya hiçbir yerde "Kindred" yazma. Yüklenecek dosyalar:

| Dosya | Konum | Durum |
|---|---|---|
| Uygulama simgesi, 512x512 | `C:\dev\kindred\assets\store\play-icon-512.png` | Hazır |
| Öne çıkan görsel, 1024x500 | `C:\dev\kindred\assets\store\feature-graphic.png` | Hazır |
| Türkçe ekran görüntüleri, 4 adet | `C:\dev\kindred\assets\store\screenshots\tr-1` … `tr-4` | Hazır |
| İngilizce ekran görüntüleri, 4 adet | `C:\dev\kindred\assets\store\screenshots\en-1` … `en-4` | Hazır |
| Uygulama paketi | `C:\dev\kindred\dist\confetti-3.3.0-11.aab` | Hazır |

Dosyayı kendin seçemiyorsan yükleme penceresini aç ve kullanıcıdan yukarıdaki
dosyayı seçmesini iste.

## Eksikler

Yalnızca test kullanıcıları eksik; bunlar sonradan eklenebilir. Mağaza sayfası,
formlar ve dahili test onlar olmadan hazırlanabilir.

- Geliştirici hesabı var. Kişisel mi kurumsal mı ve hangi tarihte açıldığını
  Play Console'dan veya kullanıcıdan öğren; 5. adım buna bağlı.
- Dahili test listesine kullanıcının kendi adresini eklemeden önce sor.
- Kullanıcının telefonunda üretimden önce denenecekler: "Telefon takvimine
  aktar", "Rehberden doğum günlerini al" ve gerçek bir 00:00 bildirimi.

## Adımlar

### 1. Uygulamayı oluştur

Play Console'da Kindred veya Birthleaf adında bir uygulama varsa ona dokunma, kullanıcıya bildir.

Ad: `Confetti: Doğum Günü Takvimi`. Varsayılan dil Türkçe, tür uygulama, ücretsiz.
Beyan kutuları için kullanıcıdan onay al. Uygulama listede zaten varsa yenisini
açma, onunla devam et.

### 2. Mağaza sayfası

Metinleri `listing.md` dosyasından olduğu gibi al. Türkçeyi doldur, sonra
İngilizce (en-US) çevirisini ekle. Simgeyi, öne çıkan görseli ve ekran
görüntülerini yükle: `tr-` olanlar Türkçe sayfaya, `en-` olanlar İngilizceye,
numara sırasıyla. Kategori: Yaşam tarzı.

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

- tr-TR: `Confetti'nin ilk sürümü: doğum günü hatırlatmaları, ana ekran widget'ı ve önemli günler için kırmızı takvim yaprağı.`
- en-US: `The first release of Confetti: birthday reminders, a home screen widget, and a red calendar page for important birthdays.`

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

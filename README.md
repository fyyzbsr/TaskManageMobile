# Görev Vakti

Android için öncelikli görev uygulaması (Expo + React Native + TypeScript).

- 4 öncelik seviyesi, grup içinde ▲▼ ile sıralama, arama, geri alma
- Veriler telefonda SQLite'ta (`gorevvakti.db`); internet ve hesap gerekmez
- Ana ekran widget'ı: listeden tamamlama, `+` ile ekleme
- Kalıcı bildirim: en önemli görev başta; "Tamamla" ve "Yeni görev" düğmeleri

## APK üretme (birini seç)

**A) GitHub Actions — bilgisayara kurulum gerekmez**
1. GitHub'da boş bir (tercihen private) depo aç.
2. Zip'i çıkar, `gorev-vakti` klasörünün **içindekileri** (gizli `.github` dahil) depoya gönder:
   `git init && git add . && git commit -m "ilk sürüm" && git branch -M main && git remote add origin <depo-adresi> && git push -u origin main`
3. Depoda **Actions → APK** çalışması bitince sayfanın altındaki `gorev-vakti-apk` dosyasını indir.

**B) Expo EAS (bulut)**: `npm install` sonra `npm run apk` (ücretsiz Expo hesabı ister).

**C) Yerelde** (Android Studio + JDK 17):
`npm install && npx expo prebuild -p android && cd android && ./gradlew assembleRelease`
APK: `android/app/build/outputs/apk/release/app-release.apk`

Her başarılı GitHub Actions derlemesi APK'yı **Releases** sayfasına da ekler.

A ve C'deki APK, şablonun test (debug) anahtarıyla imzalanır: telefona kurmak için uygundur,
Play Store'a yüklemek için kendi anahtarını tanımlaman gerekir.

## Geliştirme
`npm run android` (cihaz/emülatör), `npm test`, `npm run typecheck`.
Widget ve native modüller nedeniyle **Expo Go'da çalışmaz**.

## Yapı
- `src/data` — şema ve sorgular
- `src/surfaces` — widget, bildirim ve eşitleme
- `src/ui`, `src/App.tsx` — ekran

## Bilinen sınırlar
- Android 14+ kalıcı bildirimin kaydırılıp kapatılmasına izin verir. Uygulama açılınca geri gelir;
  widget ekliyse periyodik yenilemede de (yaklaşık 30 dk) geri gelir.
- Telefon yeniden başlayınca bildirim, widget yenilenince ya da uygulama açılınca döner.
- Bazı üreticiler (Xiaomi vb.) arka planı kısıtlar; pil ayarını "kısıtlama yok" yapmak gerekebilir.

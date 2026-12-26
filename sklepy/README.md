# Mythjong w sklepach

- `gra/index.html`: gra zbudowana ze źródeł (`node build.js`, plik `dist/index.html`)
- `most.js`: łączy grę z telefonem (udostępnianie, schowek, wibracje, polityka prywatności)
- `android/`: aplikacja do Google Play, `gradle bundleRelease`; klucz podpisu nigdy nie trafia do repozytorium
- `ios/`: aplikacja do App Store, `xcodegen generate`, potem Xcode
- `.github/workflows/sklepy.yml`: buduje obie wersje i uruchamia je na Androidzie i iPhonie w chmurze

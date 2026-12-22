#!/bin/sh
# Kapsamlı hata taraması: node tests/build-test.mjs ile derler, tüm paketleri çalıştırır.
# Gerekli: playwright + chromium (npm i -D playwright && npx playwright install chromium)
set -e
cd "$(dirname "$0")/.."
node tests/build-test.mjs
for m in survival creative research; do node tests/suite.js $m | sed -n '/====/,$p'; done
node tests/sem.js | sed -n '/====/,$p'
node tests/ui.js | sed -n '/====/,$p'
node tests/feat.js | sed -n '/====/,$p'
node tests/fuzz.js | tail -1
node tests/v17.js | sed -n '/====/,$p'
node tests/backup.js | tail -1
# Çok oyunculu: sunucu protokolü (Node + telefondaki Java kodu), sonra iki gerçek sayfayla uçtan uca. Java 11+ gerekir.
node tests/relay-test.js | tail -1
node tests/net.js | tail -1
SUNUCU=java node tests/net.js | tail -1

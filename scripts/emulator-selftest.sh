#!/usr/bin/env bash
# Runs on an Android emulator. Installs the app, asks it to apply a wallpaper and prepare
# the auto-change queue, then saves screenshots of the home and lock screens.
set -u
OUT=selftest-out
PKG=app.sukhan.mobile
mkdir -p "$OUT"

adb install -r Sukhan.apk
adb shell am start -n "$PKG/.MainActivity" --ez selftest true

for i in $(seq 1 60); do
  if adb shell run-as "$PKG" ls files/selftest.txt >/dev/null 2>&1; then break; fi
  sleep 3
done

adb exec-out run-as "$PKG" cat files/selftest.txt > "$OUT/selftest.txt" 2>/dev/null
echo "----- selftest.txt"; cat "$OUT/selftest.txt"; echo
adb shell run-as "$PKG" ls -la files/cards > "$OUT/cards.txt" 2>&1
adb exec-out run-as "$PKG" cat files/cards/now.jpg > "$OUT/now.jpg" 2>/dev/null

adb shell input keyevent KEYCODE_HOME
sleep 3
adb exec-out screencap -p > "$OUT/home.png"
adb shell input keyevent KEYCODE_SLEEP
sleep 2
adb shell input keyevent KEYCODE_WAKEUP
sleep 3
adb exec-out screencap -p > "$OUT/lock.png"
adb logcat -d > "$OUT/logcat.txt" 2>&1

head -c 2 "$OUT/selftest.txt" | grep -q '^OK'

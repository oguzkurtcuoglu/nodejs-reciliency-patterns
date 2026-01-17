#!/bin/bash

BASE_URL="http://localhost:3000"

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║          Rate Limiter Yük Testi                  ║"
echo "╠══════════════════════════════════════════════════╣"
echo "║  Bucket Size  : 10 token                         ║"
echo "║  Refill Rate  : 2 token/saniye                   ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
echo "→ Server loglarını takip edin!"
echo ""

echo "[RESET] Rate limiter sıfırlanıyor..."
curl -s "$BASE_URL/api/rate/reset" > /dev/null
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "TEST 1: Burst - 15 istek hızlıca (10 geçmeli, 5 reddedilmeli)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

SUCCESS=0
FAILED=0

for i in $(seq 1 15); do
    RESULT=$(curl -s "$BASE_URL/api/rate/call" | grep -o '"success":[^,]*' | cut -d: -f2)
    if [ "$RESULT" = "true" ]; then
        ((SUCCESS++))
        echo "  İstek $i: ✓ Başarılı"
    else
        ((FAILED++))
        echo "  İstek $i: ✗ Reddedildi (429)"
    fi
done

echo ""
echo "  Sonuç: $SUCCESS başarılı, $FAILED reddedildi"
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "TEST 2: Refill bekleme (3 saniye = 6 token)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

for i in $(seq 3 -1 1); do
    echo -ne "\r  ⏳ $i saniye bekleniyor...  "
    sleep 1
done
echo ""
echo ""

echo "  Durum kontrolü:"
curl -s "$BASE_URL/api/rate/status" | jq '{tokens, bucketSize, refillRate}'
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "TEST 3: Refill sonrası 8 istek"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

SUCCESS=0
FAILED=0

for i in $(seq 1 8); do
    RESULT=$(curl -s "$BASE_URL/api/rate/call" | grep -o '"success":[^,]*' | cut -d: -f2)
    if [ "$RESULT" = "true" ]; then
        ((SUCCESS++))
        echo "  İstek $i: ✓ Başarılı"
    else
        ((FAILED++))
        echo "  İstek $i: ✗ Reddedildi (429)"
    fi
done

echo ""
echo "  Sonuç: $SUCCESS başarılı, $FAILED reddedildi"
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "TEST 4: Sürekli akış (0.4s aralıklarla 20 istek)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  (Refill rate 2/s, istek rate 2.5/s → bazıları reddedilecek)"
echo ""

curl -s "$BASE_URL/api/rate/reset" > /dev/null

SUCCESS=0
FAILED=0

for i in $(seq 1 20); do
    RESULT=$(curl -s "$BASE_URL/api/rate/call" | grep -o '"success":[^,]*' | cut -d: -f2)
    if [ "$RESULT" = "true" ]; then
        ((SUCCESS++))
        STATUS="✓"
    else
        ((FAILED++))
        STATUS="✗"
    fi
    echo -ne "\r  İstek $i/20: $STATUS (Başarılı: $SUCCESS, Reddedildi: $FAILED)  "
    sleep 0.4
done

echo ""
echo ""
echo "  Sonuç: $SUCCESS başarılı, $FAILED reddedildi"
echo ""

echo "╔══════════════════════════════════════════════════╗"
echo "║              Test tamamlandı!                    ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
echo "Son durum:"
curl -s "$BASE_URL/api/rate/status" | jq .


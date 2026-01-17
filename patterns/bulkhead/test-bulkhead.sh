#!/bin/bash

BASE_URL="http://localhost:3000"

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║           Bulkhead Yük Testi                     ║"
echo "╠══════════════════════════════════════════════════╣"
echo "║  Max Concurrent : 3                              ║"
echo "║  Slow Service   : 2 saniye                       ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
echo "→ Server loglarını takip edin!"
echo ""

echo "[RESET] Bulkhead sıfırlanıyor..."
curl -s "$BASE_URL/api/bulkhead/reset" > /dev/null
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "TEST 1: 5 paralel yavaş istek (3 geçmeli, 2 reddedilmeli)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

for i in $(seq 1 5); do
    curl -s "$BASE_URL/api/bulkhead/call" &
done

echo "  5 istek gönderildi, 2 saniye bekleniyor..."
sleep 3

echo ""
echo "  Durum:"
curl -s "$BASE_URL/api/bulkhead/status" | jq '{active, maxConcurrent, completed, rejected}'
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "TEST 2: Slotlar boşaldı, 3 yeni istek"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

for i in $(seq 1 3); do
    curl -s "$BASE_URL/api/bulkhead/call" &
done

sleep 3

echo ""
echo "  Durum:"
curl -s "$BASE_URL/api/bulkhead/status" | jq '{active, maxConcurrent, completed, rejected}'
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "TEST 3: Hızlı istekler (100ms) - yüksek throughput"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

curl -s "$BASE_URL/api/bulkhead/reset" > /dev/null

SUCCESS=0
FAILED=0

for i in $(seq 1 10); do
    RESULT=$(curl -s "$BASE_URL/api/bulkhead/fast" | grep -o '"success":[^,]*' | cut -d: -f2)
    if [ "$RESULT" = "true" ]; then
        ((SUCCESS++))
    else
        ((FAILED++))
    fi
    sleep 0.05
done

echo "  Sonuç: $SUCCESS başarılı, $FAILED reddedildi"
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "TEST 4: Kuyruklu mod (call-queue endpoint)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

curl -s "$BASE_URL/api/bulkhead/reset" > /dev/null

echo "  5 istek gönderiliyor (kuyruklu mod, hepsi başarılı olmalı)..."

for i in $(seq 1 5); do
    curl -s "$BASE_URL/api/bulkhead/call-queue?duration=500" &
done

sleep 3

echo ""
echo "  Durum:"
curl -s "$BASE_URL/api/bulkhead/status" | jq '{active, maxConcurrent, completed, rejected}'
echo ""

echo "╔══════════════════════════════════════════════════╗"
echo "║              Test tamamlandı!                    ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
echo "Endpoints:"
echo "  /api/bulkhead/call       - Reject when full"
echo "  /api/bulkhead/call-queue - Queue when full"
echo "  /api/bulkhead/fast       - Hızlı servis"
echo "  /api/bulkhead/status     - Durum"


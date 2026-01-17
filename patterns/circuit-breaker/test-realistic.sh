#!/bin/bash

BASE_URL="http://localhost:3000"
TOTAL_REQUESTS=500
MIN_DELAY=0.005   # 5ms
MAX_DELAY=0.02    # 20ms

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║     Circuit Breaker Gerçekçi Yük Testi           ║"
echo "╠══════════════════════════════════════════════════╣"
echo "║  Toplam istek     : $TOTAL_REQUESTS                           ║"
echo "║  İstekler arası   : ${MIN_DELAY}s - ${MAX_DELAY}s (rastgele)      ║"
echo "║  Tahmini süre     : ~$((TOTAL_REQUESTS / 100 * 2))s                              ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
echo "→ Server loglarını takip edin!"
echo ""

echo "[RESET] Circuit breaker sıfırlanıyor..."
curl -s "$BASE_URL/api/cb/reset" > /dev/null
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Sürekli akış başlıyor... ($TOTAL_REQUESTS istek)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

START_TIME=$(date +%s)

for i in $(seq 1 $TOTAL_REQUESTS); do
    curl -s "$BASE_URL/api/cb/call" > /dev/null &
    
    # Rastgele gecikme
    DELAY=$(awk "BEGIN {srand($RANDOM); printf \"%.4f\", $MIN_DELAY + rand() * ($MAX_DELAY - $MIN_DELAY)}")
    sleep $DELAY
    
    # Her 100 istekte bir progress göster
    if [ $((i % 100)) -eq 0 ]; then
        echo "  → $i / $TOTAL_REQUESTS istek gönderildi"
    fi
done

wait

END_TIME=$(date +%s)
DURATION=$((END_TIME - START_TIME))

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "HALF_OPEN testi: 10 saniye bekleniyor..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

for i in $(seq 10 -1 1); do
    echo -ne "\r⏳ $i saniye kaldı...  "
    sleep 1
done
echo ""
echo ""

echo "Timeout doldu! Sürekli akış tekrar başlıyor (200 istek)..."
echo ""

for i in $(seq 1 200); do
    curl -s "$BASE_URL/api/cb/call" > /dev/null &
    DELAY=$(awk "BEGIN {srand($RANDOM); printf \"%.4f\", $MIN_DELAY + rand() * ($MAX_DELAY - $MIN_DELAY)}")
    sleep $DELAY
    
    if [ $((i % 50)) -eq 0 ]; then
        echo "  → $i / 200 istek gönderildi"
    fi
done

wait

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║              Test tamamlandı!                    ║"
echo "╠══════════════════════════════════════════════════╣"
echo "║  Süre: ${DURATION}s                                        ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
echo "Son durum:"
curl -s "$BASE_URL/api/cb/status" | jq .
echo ""
echo "Testler:"
echo "  ./test-load.sh      - Burst test (race condition)"
echo "  ./test-realistic.sh - Gerçekçi akış testi"


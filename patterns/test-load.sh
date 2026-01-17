#!/bin/bash

BASE_URL="http://localhost:3000"
CONCURRENT_REQUESTS=100
TOTAL_ROUNDS=10
DELAY_BETWEEN_ROUNDS=0.5

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║        Circuit Breaker Yoğun Yük Testi           ║"
echo "╠══════════════════════════════════════════════════╣"
echo "║  Eşzamanlı istek/tur : $CONCURRENT_REQUESTS                         ║"
echo "║  Tur sayısı          : $TOTAL_ROUNDS                           ║"
echo "║  Turlar arası        : ${DELAY_BETWEEN_ROUNDS}s                         ║"
echo "║  Toplam istek        : $((CONCURRENT_REQUESTS * TOTAL_ROUNDS))                        ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
echo "→ Server loglarını takip edin!"
echo ""

echo "[RESET] Circuit breaker sıfırlanıyor..."
curl -s "$BASE_URL/api/cb/reset" > /dev/null
echo ""

for round in $(seq 1 $TOTAL_ROUNDS); do
    echo "━━━ TUR $round: $CONCURRENT_REQUESTS istek ━━━"
    
    for i in $(seq 1 $CONCURRENT_REQUESTS); do
        curl -s "$BASE_URL/api/cb/call" > /dev/null &
    done
    
    wait
    sleep $DELAY_BETWEEN_ROUNDS
done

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

echo "Timeout doldu! 50 paralel istek gönderiliyor..."
echo "(Sadece 1 tanesi HALF_OPEN test isteği olarak geçmeli)"
echo ""

for i in $(seq 1 50); do
    curl -s "$BASE_URL/api/cb/call" > /dev/null &
done
wait

sleep 1

echo ""
echo "Eğer test başarılı olduysa, şimdi CLOSED durumunda olmalı."
echo "200 istek daha gönderiliyor..."
echo ""

for round in $(seq 1 2); do
    for i in $(seq 1 100); do
        curl -s "$BASE_URL/api/cb/call" > /dev/null &
    done
    wait
    sleep 0.3
done

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║              Test tamamlandı!                    ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
echo "Son durum:"
curl -s "$BASE_URL/api/cb/status" | jq .
echo ""
echo "Manuel sıfırlama:"
echo "  curl $BASE_URL/api/cb/reset"


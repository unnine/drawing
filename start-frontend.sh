#!/bin/bash

echo "🚀 Canvas Table Converter 프론트엔드 시작..."
echo ""

# Python이 설치되어 있는지 확인
if command -v python3 &> /dev/null; then
    echo "🌐 HTTP 서버를 시작합니다... (http://localhost:8000)"
    echo "✨ 브라우저에서 http://localhost:8000 을 열어주세요."
    echo ""
    echo "종료하려면 Ctrl+C를 누르세요."
    echo ""
    python3 -m http.server 8000
else
    echo "⚠️  Python3이 설치되어 있지 않습니다."
    echo "📂 대신 index.html 파일을 직접 브라우저로 여세요."
    echo ""
    
    # macOS인 경우 자동으로 열기
    if [[ "$OSTYPE" == "darwin"* ]]; then
        open index.html
    fi
fi


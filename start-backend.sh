#!/bin/bash

echo "🚀 Canvas Table Converter 백엔드 서버 시작..."
echo ""

cd backend

echo "📦 Maven 의존성 설치 중..."
# mvn clean install -DskipTests

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ 빌드 성공!"
    echo "🌐 서버를 시작합니다... (http://localhost:8080)"
    echo ""
    mvn spring-boot:run
else
    echo ""
    echo "❌ 빌드 실패. 오류를 확인하세요."
    exit 1
fi


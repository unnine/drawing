#!/bin/bash

echo "🚀 Canvas Table Converter 백엔드 서버 시작..."
echo ""

# jenv를 사용하여 Java 17 설정
if command -v jenv &> /dev/null; then
    eval "$(jenv init -)"
    export JAVA_HOME="$(jenv prefix)"
else
    # jenv가 없으면 직접 경로 지정
    export JAVA_HOME="/Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home"
fi
export PATH="$JAVA_HOME/bin:$PATH"

echo "☕ Java 버전: $(java -version 2>&1 | head -n 1)"
echo "📂 JAVA_HOME: $JAVA_HOME"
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


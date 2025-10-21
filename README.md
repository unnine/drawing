# 📊 Canvas Table Converter

Canvas를 사용하여 표를 작성하고 텍스트를 입력한 후, Excel과 PDF 형태로 변환하여 저장할 수 있는 웹 애플리케이션입니다.

## ✨ 주요 기능

- 🎨 **Canvas 기반 표 작성**: 원하는 크기의 표를 Canvas에 그릴 수 있습니다
- ✍️ **텍스트 입력**: 표의 각 셀에 텍스트를 입력할 수 있습니다
- 🖊️ **자유 그리기**: Canvas에 자유롭게 그림을 그릴 수 있습니다
- 🧹 **지우개 기능**: 그린 내용을 지울 수 있습니다
- 📊 **Excel 변환**: 작성한 표를 Excel 파일(.xlsx)로 다운로드할 수 있습니다
- 📄 **PDF 변환**: Canvas 내용을 PDF 파일로 다운로드할 수 있습니다

## 🛠️ 기술 스택

### 프론트엔드
- HTML5 Canvas API
- Vanilla JavaScript
- CSS3

### 백엔드
- Spring Boot 3.2.0
- Java 17
- Apache POI (Excel 생성)
- iText (PDF 생성)
- Maven

## 📋 사전 요구사항

1. **Java 17 이상** 설치
2. **Maven** 설치
3. 웹 브라우저 (Chrome, Firefox, Safari 등)

## 🚀 설치 및 실행 방법

### 1. 백엔드 서버 실행

```bash
# backend 디렉토리로 이동
cd backend

# Maven을 사용하여 의존성 설치 및 실행
mvn clean install
mvn spring-boot:run
```

백엔드 서버가 `http://localhost:8080`에서 실행됩니다.

### 2. 프론트엔드 실행

프론트엔드는 정적 HTML 파일이므로 간단히 브라우저에서 열 수 있습니다.

**방법 1: 직접 열기**
```bash
# 프로젝트 루트 디렉토리에서
open index.html
```

**방법 2: 간단한 HTTP 서버 사용 (권장)**
```bash
# Python을 사용한 HTTP 서버
python3 -m http.server 8000

# 또는 Node.js를 사용한 경우
npx http-server -p 8000
```

브라우저에서 `http://localhost:8000`으로 접속합니다.

## 📖 사용 방법

### 1. 표 생성
- 행 수와 열 수를 입력합니다 (1~20)
- "📐 표 그리기" 버튼을 클릭하여 표 그리기 모드로 전환합니다
- Canvas에서 **마우스를 드래그**하여 원하는 크기의 표를 그립니다
- 표가 생성되면 자동으로 포커스되어 파란색 핸들이 나타납니다

### 1-1. 표 선택 및 포커스
- 표를 **클릭**하면 포커스되어 파란색 리사이징 핸들이 표시됩니다
- 표 외부 또는 Canvas 배경을 클릭하면 포커스가 해제됩니다
- 포커스되지 않은 표 위에 마우스를 올리면 **'pointer'** 커서로 변경됩니다

### 1-2. 표 전체 크기 조절
- **포커스된 표**의 외곽선 핸들을 드래그하여 표 전체 크기를 조절할 수 있습니다
- 모서리 핸들: 대각선 방향으로 크기 조절
- 가장자리 핸들: 해당 방향으로만 크기 조절
- 개별 행/열의 비율은 유지됩니다

### 1-3. 경계선 조작 (Shift 키 통합)

**포커스된 표**의 행/열 경계선을 조작할 수 있습니다. **모든 경계선 작업은 Shift 키를 눌러야 합니다:**

#### 📐 경계선 선택 및 스타일 조절
- **Shift + 클릭**으로 경계선을 선택합니다
- 선택된 경계선은 더 두껍고 파란색으로 표시됩니다
- 설정 패널에 선택된 경계선 컨트롤이 나타납니다:
  - **두께 조절**: 1px~20px 범위
  - **색상 조절**: 각 경계선마다 개별 색상 설정 가능
- 표 외부를 클릭하면 선택이 해제됩니다

#### 📏 개별 행/열 크기 조절
- **Shift + 클릭 + 드래그**로 행/열 크기를 조절합니다
- 행 경계선: 마우스를 가로선 근처에 대면 파란색 하이라이트 + Shift 누르고 드래그 → 위/아래 행의 높이 조절
- 열 경계선: 마우스를 세로선 근처에 대면 파란색 하이라이트 + Shift 누르고 드래그 → 좌/우 열의 너비 조절
- 최소 크기는 20px로 제한됩니다
- 드래그하지 않고 클릭만 하면 경계선이 선택됩니다

### 1-4. 표 위치 이동
- **포커스된 표** 내부를 클릭 후 드래그하여 Canvas 내에서 자유롭게 위치를 이동할 수 있습니다
- 포커스된 표 위에서는 **'move'** 커서로 변경됩니다
- 텍스트 모드가 아닐 때만 이동 가능합니다
- 표 내의 텍스트도 함께 이동됩니다

### 2. 텍스트 입력
- "✏️ 텍스트" 버튼을 클릭하여 텍스트 모드로 전환합니다
- Canvas의 원하는 위치를 클릭합니다
- 팝업 창에 텍스트를 입력합니다

### 3. 그리기
- "🖊️ 그리기" 버튼을 클릭합니다
- 선 두께와 색상을 조정합니다
- Canvas에 마우스를 드래그하여 그립니다

### 4. 지우기
- "🧹 지우개" 버튼을 클릭합니다
- 지우고 싶은 부분을 드래그합니다

### 5. 저장
- **Excel 저장**: "📊 Excel 저장" 버튼을 클릭하면 `.xlsx` 파일이 다운로드됩니다
- **PDF 저장**: "📄 PDF 저장" 버튼을 클릭하면 `.pdf` 파일이 다운로드됩니다

## 📁 프로젝트 구조

```
canvas/
├── index.html                  # 메인 HTML 파일
├── styles.css                  # 스타일시트
├── app.js                      # 프론트엔드 로직
├── README.md                   # 프로젝트 문서
└── backend/                    # Spring Boot 백엔드
    ├── pom.xml                 # Maven 설정
    └── src/
        └── main/
            ├── java/com/canvas/
            │   ├── CanvasTableConverterApplication.java
            │   ├── config/
            │   │   └── WebConfig.java
            │   ├── controller/
            │   │   └── ExportController.java
            │   ├── service/
            │   │   ├── ExcelService.java
            │   │   └── PdfService.java
            │   └── model/
            │       ├── TableData.java
            │       └── CellData.java
            └── resources/
                └── application.properties
```

## 🔧 API 엔드포인트

### Excel 변환
```
POST /api/export/excel
Content-Type: application/json

Request Body:
{
  "rows": 3,
  "cols": 3,
  "cells": [
    {"row": 0, "col": 0, "text": "헤더1"},
    {"row": 0, "col": 1, "text": "헤더2"},
    ...
  ]
}
```

### PDF 변환
```
POST /api/export/pdf
Content-Type: application/json

Request Body:
{
  "rows": 3,
  "cols": 3,
  "imageData": "data:image/png;base64,...",
  "cells": [
    {"row": 0, "col": 0, "text": "데이터1"},
    ...
  ]
}
```

### 헬스 체크
```
GET /api/export/health
```

## 🎨 커스터마이징

### 캔버스 크기 변경
`app.js` 파일에서 다음 부분을 수정하세요:
```javascript
canvas.width = 1000;  // 너비
canvas.height = 700;  // 높이
```

### 색상 테마 변경
`styles.css` 파일의 그라디언트 색상을 변경하세요:
```css
background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
```

## 🐛 문제 해결

### 서버 연결 오류
- 백엔드 서버가 실행 중인지 확인하세요 (`http://localhost:8080`)
- CORS 설정이 올바른지 확인하세요

### Excel/PDF 다운로드 안 됨
- 브라우저 팝업 차단이 해제되어 있는지 확인하세요
- 백엔드 로그를 확인하여 오류 메시지를 확인하세요

### Maven 빌드 오류
```bash
# Maven 의존성 강제 업데이트
mvn clean install -U
```

## 📝 라이선스

이 프로젝트는 MIT 라이선스를 따릅니다.

## 👨‍💻 개발자

Canvas Table Converter - 2025

## 🔄 향후 계획

- [ ] 다양한 셀 스타일 지원 (배경색, 테두리 등)
- [ ] 실행 취소/다시 실행 기능
- [ ] 이미지 삽입 기능
- [ ] 클라우드 저장 기능
- [ ] 협업 기능 (실시간 공유)
- [ ] CSV 형식 지원

## 💡 기여하기

버그 리포트, 기능 제안, Pull Request를 환영합니다!


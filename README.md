# Canvas Table Converter

Canvas에서 표를 그리고 텍스트를 작성한 후, Excel 및 PDF 파일로 변환하여 저장할 수 있는 웹 애플리케이션입니다.

## 주요 기능

### 표 작성 및 편집
- **드래그하여 표 생성**: 원하는 크기로 표를 자유롭게 그릴 수 있습니다
- **표 이동**: 클릭 후 드래그하여 표의 위치를 이동할 수 있습니다
- **표 크기 조절**: 
  - 전체 크기 조절: 모서리/변의 파란색 핸들을 드래그
  - 개별 행/열 크기 조절: Shift + 경계선 드래그
- **경계선 스타일 편집**: 
  - Shift + 클릭으로 경계선 선택
  - 선택된 경계선의 두께와 색상 조절 가능
- **셀 병합/분할** (NEW! ⭐):
  - Ctrl + 클릭: 개별 셀 선택
  - Ctrl + Shift + 클릭: 다중 셀 선택
  - 선택된 셀들을 하나로 병합
  - 병합된 셀을 다시 분할

### 그리기 도구
- **텍스트 입력**: 원하는 위치를 클릭하여 텍스트 입력
- **자유 그리기**: 펜 도구로 자유롭게 그림 그리기
- **지우개**: 그려진 내용 지우기
- **전체 지우기**: Canvas의 모든 내용 초기화

### 파일 변환
- **Excel 변환**: 표 데이터를 .xlsx 파일로 저장
- **PDF 변환**: Canvas 전체 이미지와 표 데이터를 PDF로 저장

## 프로젝트 구조

```
canvas/
├── index.html              # 메인 HTML
├── styles.css             # 스타일시트 (CSS 변수 사용)
├── app.js                 # 프론트엔드 로직 (모듈화된 구조)
├── start-frontend.sh      # 프론트엔드 실행 스크립트
├── start-backend.sh       # 백엔드 실행 스크립트
└── backend/
    └── src/main/java/com/canvas/
        ├── CanvasTableConverterApplication.java  # Spring Boot 메인
        ├── config/
        │   └── WebConfig.java                    # CORS 설정
        ├── controller/
        │   └── ExportController.java             # REST API
        ├── service/
        │   ├── ExcelService.java                 # Excel 생성
        │   └── PdfService.java                   # PDF 생성
        └── model/
            ├── TableData.java                    # 표 데이터 모델
            └── CellData.java                     # 셀 데이터 모델
```

## 기술 스택

### 프론트엔드
- **HTML5 Canvas API**: 그리기 및 렌더링
- **JavaScript (ES6+)**: 
  - 모듈화된 구조 (상수, 상태 관리, 렌더러, 매니저)
  - 이벤트 기반 아키텍처
- **CSS3**: 
  - CSS 변수를 활용한 테마 시스템
  - 반응형 디자인

### 백엔드
- **Spring Boot 3.x**
- **Apache POI**: Excel 파일 생성
- **iText**: PDF 파일 생성
- **Lombok**: 보일러플레이트 코드 감소

## 실행 방법

### 1. 백엔드 실행
```bash
chmod +x start-backend.sh
./start-backend.sh
```

백엔드는 `http://localhost:8080`에서 실행됩니다.

### 2. 프론트엔드 실행
```bash
chmod +x start-frontend.sh
./start-frontend.sh
```

브라우저가 자동으로 열리며 `http://localhost:8000`에서 애플리케이션을 사용할 수 있습니다.

## 사용 방법

### 표 작성
1. 우측 툴바에서 행/열 수를 설정합니다
2. "📐 표 그리기" 버튼을 클릭합니다
3. Canvas에서 드래그하여 원하는 크기의 표를 그립니다
4. 표를 클릭하여 포커스하면 파란색 핸들이 나타납니다

### 표 편집
- **이동**: 표를 클릭하고 드래그
- **전체 크기 조절**: 파란색 핸들을 드래그
- **행/열 크기 조절**: Shift 키를 누른 상태에서 경계선을 드래그
- **경계선 스타일 변경**: 
  1. Shift 키를 누른 상태에서 경계선을 클릭
  2. 우측 툴바에서 두께와 색상을 조절

### 셀 병합/분할 (NEW! ⭐)
1. **셀 선택**:
   - Ctrl (또는 ⌘) + 클릭: 단일 셀 선택/해제
   - Ctrl + Shift + 클릭: 여러 셀을 연속으로 선택
   - 선택된 셀은 파란색으로 하이라이트됩니다

2. **셀 병합**:
   - 2개 이상의 셀을 선택합니다
   - 선택된 셀들이 직사각형 영역을 이루어야 합니다
   - "🔗 셀 병합" 버튼이 활성화되면 클릭합니다
   - 병합된 셀은 녹색 테두리로 표시됩니다

3. **셀 분할**:
   - 병합된 셀의 아무 셀이나 선택합니다
   - "✂️ 셀 분할" 버튼이 활성화되면 클릭합니다
   - 셀이 원래 상태로 복원됩니다

### 텍스트 및 그리기
1. 원하는 도구를 선택합니다 (✏️ 텍스트, 🖊️ 그리기, 🧹 지우개)
2. Canvas에서 클릭하거나 드래그합니다
3. 텍스트의 경우 프롬프트에 내용을 입력합니다

### 파일 저장
1. "📊 Excel 저장" 또는 "📄 PDF 저장" 버튼을 클릭합니다
2. 파일이 자동으로 다운로드됩니다

## 코드 아키텍처

### 프론트엔드 (app.js)

코드는 다음과 같은 모듈로 구성되어 있습니다:

```javascript
// 상수 정의
CONSTANTS = {
    CANVAS: { ... },
    TABLE: { ... },
    COLORS: { ... },
    ...
}

// 상태 관리
state = {
    currentMode,
    table,
    tableControl,
    line,
    cell,          // NEW! 셀 선택 및 병합 상태
    drawing,
    settings
}

// 유틸리티 함수
utils = {
    isPointInRect(),
    distance(),
    getLineStyle()
}

// 렌더링
renderer = {
    clear(),
    redraw(),
    drawPaths(),
    drawTable(),
    drawTexts()
}

// 표 관리
tableManager = {
    initialize(),
    update(),
    findCell(),
    getResizeHandle(),
    getTableLine()
}

// 셀 관리 (NEW!)
cellManager = {
    selectCell(),
    clearSelection(),
    canMergeCells(),
    mergeCells(),
    splitCells(),
    isCellMerged(),
    getMergedGroup()
}

// 그리기 관리
drawingManager = {
    startPath(),
    addPoint(),
    savePath(),
    addText()
}

// 이벤트 핸들러
eventHandlers = {
    mouseDown(),
    mouseMove(),
    mouseUp(),
    ...
}

// UI 컨트롤러
uiController = {
    updateStatus(),
    updateCursor(),
    updateSelectedLineUI(),
    updateCellButtons()  // NEW!
}

// API 통신
api = {
    exportToExcel(),
    exportToPdf()
}
```

### 백엔드

- **Controller**: REST API 엔드포인트 제공
- **Service**: 비즈니스 로직 처리 (Excel/PDF 생성)
- **Model**: 데이터 전송 객체 (DTO)
- **Config**: 애플리케이션 설정 (CORS 등)

## API 명세

### Excel 변환
```
POST /api/export/excel
Content-Type: application/json

{
    "rows": 3,
    "cols": 3,
    "cells": [
        { "row": 0, "col": 0, "text": "내용" }
    ]
}

Response: application/octet-stream (Excel 파일)
```

### PDF 변환
```
POST /api/export/pdf
Content-Type: application/json

{
    "rows": 3,
    "cols": 3,
    "cells": [...],
    "imageData": "data:image/png;base64,..."
}

Response: application/pdf (PDF 파일)
```

### 헬스 체크
```
GET /api/export/health

Response: "서버가 정상 작동 중입니다."
```

## 주요 개선사항 (리팩토링)

### 프론트엔드
- ✅ 상수 정의로 매직 넘버 제거
- ✅ 상태 관리 객체로 구조화
- ✅ 기능별 모듈 분리 (renderer, tableManager, drawingManager 등)
- ✅ 중복 코드 제거
- ✅ 함수 단순화 및 역할 명확화
- ✅ 일관된 네이밍 컨벤션

### 백엔드
- ✅ 상수 추출로 가독성 향상
- ✅ 중복 코드 제거 및 메서드 분리
- ✅ Javadoc 주석 추가
- ✅ 로깅 개선
- ✅ 예외 처리 강화
- ✅ Builder 패턴 적용 (Model)

### CSS
- ✅ CSS 변수 사용으로 테마 시스템 구축
- ✅ 섹션별 주석으로 구조화
- ✅ 일관된 스타일링 규칙
- ✅ 반응형 디자인 개선

## 단축키

- **Shift + 클릭**: 경계선 선택 또는 크기 조절
- **Ctrl (⌘) + 클릭**: 셀 선택/해제
- **Ctrl + Shift + 클릭**: 다중 셀 선택
- **클릭**: 표 포커스
- **클릭 (표 외부)**: 포커스 해제 및 셀 선택 해제

## 브라우저 호환성

- Chrome (권장)
- Firefox
- Safari
- Edge

## 라이선스

MIT License

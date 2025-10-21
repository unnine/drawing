// Canvas 설정
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

// Canvas 크기 설정
canvas.width = 1000;
canvas.height = 700;

// 상태 변수
let isDrawing = false;
let currentMode = 'text'; // 'text', 'draw', 'erase', 'createTable', 'resize'
let tableData = { rows: 0, cols: 0, cells: [], x: 0, y: 0, width: 0, height: 0 };
let textInputs = []; // 텍스트 입력 데이터 저장

// 표 그리기/리사이징 상태
let tableStartX = 0;
let tableStartY = 0;
let isResizing = false;
let resizeHandle = null; // 'top', 'bottom', 'left', 'right', 'top-left', 'top-right', 'bottom-left', 'bottom-right'
let isTableFocused = false; // 표 포커스 상태
let isMovingTable = false; // 표 이동 상태
let moveStartX = 0;
let moveStartY = 0;

// 설정 값
let lineWidth = 2;
let currentColor = '#000000';
let fontSize = 14;

// API 엔드포인트
const API_BASE_URL = 'http://localhost:8080/api';

// 초기화
function init() {
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    updateStatus('준비 완료');
}

// 상태 업데이트
function updateStatus(message) {
    document.getElementById('status').textContent = message;
}

// 표 그리기 (내부 함수)
function drawTable(x, y, width, height, rows, cols) {
    const cellWidth = width / cols;
    const cellHeight = height / rows;
    
    ctx.strokeStyle = currentColor;
    ctx.lineWidth = lineWidth;
    
    // 세로선
    for (let i = 0; i <= cols; i++) {
        const lineX = x + i * cellWidth;
        ctx.beginPath();
        ctx.moveTo(lineX, y);
        ctx.lineTo(lineX, y + height);
        ctx.stroke();
    }
    
    // 가로선
    for (let i = 0; i <= rows; i++) {
        const lineY = y + i * cellHeight;
        ctx.beginPath();
        ctx.moveTo(x, lineY);
        ctx.lineTo(x + width, lineY);
        ctx.stroke();
    }
    
    // 리사이징 핸들 그리기 (표가 포커스된 경우에만)
    if (tableData.width > 0 && isTableFocused) {
        drawResizeHandles(x, y, width, height);
    }
}

// 리사이징 핸들 그리기
function drawResizeHandles(x, y, width, height) {
    const handleSize = 8;
    ctx.fillStyle = '#667eea';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    
    const handles = [
        { x: x, y: y }, // top-left
        { x: x + width, y: y }, // top-right
        { x: x, y: y + height }, // bottom-left
        { x: x + width, y: y + height }, // bottom-right
        { x: x + width / 2, y: y }, // top
        { x: x + width / 2, y: y + height }, // bottom
        { x: x, y: y + height / 2 }, // left
        { x: x + width, y: y + height / 2 } // right
    ];
    
    handles.forEach(handle => {
        ctx.beginPath();
        ctx.arc(handle.x, handle.y, handleSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    });
}

// 표 재생성 (텍스트 포함)
function redrawCanvas() {
    // 캔버스 초기화
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 표가 있으면 표 그리기
    if (tableData.width > 0) {
        drawTable(tableData.x, tableData.y, tableData.width, tableData.height, tableData.rows, tableData.cols);
    }
    
    // 텍스트 다시 그리기
    textInputs.forEach(textItem => {
        ctx.font = `${textItem.fontSize}px Arial`;
        ctx.fillStyle = textItem.color;
        ctx.fillText(textItem.text, textItem.x, textItem.y);
    });
}

// 표 데이터 업데이트
function updateTableData(x, y, width, height) {
    const rows = parseInt(document.getElementById('rows').value);
    const cols = parseInt(document.getElementById('cols').value);
    
    tableData = { rows, cols, cells: [], x, y, width, height };
    
    const cellWidth = width / cols;
    const cellHeight = height / rows;
    
    // 셀 정보 저장
    for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
            // 기존 셀의 텍스트 찾기
            const existingCell = tableData.cells.find(c => c.row === i && c.col === j);
            
            tableData.cells.push({
                row: i,
                col: j,
                x: x + j * cellWidth,
                y: y + i * cellHeight,
                width: cellWidth,
                height: cellHeight,
                text: existingCell ? existingCell.text : ''
            });
        }
    }
}

// 표 영역 내에 있는지 확인
function isInsideTable(mouseX, mouseY) {
    if (tableData.width === 0) return false;
    
    const { x, y, width, height } = tableData;
    return mouseX >= x && mouseX <= x + width && mouseY >= y && mouseY <= y + height;
}

// 리사이징 핸들 감지
function getResizeHandle(mouseX, mouseY) {
    if (tableData.width === 0 || !isTableFocused) return null;
    
    const { x, y, width, height } = tableData;
    const handleSize = 12; // 클릭 가능 영역
    
    const handles = {
        'top-left': { x: x, y: y },
        'top-right': { x: x + width, y: y },
        'bottom-left': { x: x, y: y + height },
        'bottom-right': { x: x + width, y: y + height },
        'top': { x: x + width / 2, y: y },
        'bottom': { x: x + width / 2, y: y + height },
        'left': { x: x, y: y + height / 2 },
        'right': { x: x + width, y: y + height / 2 }
    };
    
    for (const [name, handle] of Object.entries(handles)) {
        const distance = Math.sqrt(Math.pow(mouseX - handle.x, 2) + Math.pow(mouseY - handle.y, 2));
        if (distance <= handleSize) {
            return name;
        }
    }
    
    return null;
}

// 커서 스타일 업데이트
function updateCursor(handle, insideTable = false) {
    if (handle) {
        // 리사이징 핸들 위에 있을 때
        const cursorMap = {
            'top-left': 'nwse-resize',
            'top-right': 'nesw-resize',
            'bottom-left': 'nesw-resize',
            'bottom-right': 'nwse-resize',
            'top': 'ns-resize',
            'bottom': 'ns-resize',
            'left': 'ew-resize',
            'right': 'ew-resize'
        };
        canvas.style.cursor = cursorMap[handle] || 'default';
    } else if (insideTable && isTableFocused && currentMode !== 'text') {
        // 포커스된 표 내부에 있고 텍스트 모드가 아닐 때
        canvas.style.cursor = 'move';
    } else if (insideTable && !isTableFocused) {
        // 포커스되지 않은 표 위에 있을 때
        canvas.style.cursor = 'pointer';
    } else {
        canvas.style.cursor = getCursorForMode(currentMode);
    }
}

// 모드별 커서
function getCursorForMode(mode) {
    const cursors = {
        'text': 'text',
        'draw': 'crosshair',
        'erase': 'pointer',
        'createTable': 'crosshair'
    };
    return cursors[mode] || 'default';
}

// Canvas 이벤트 핸들러
canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // 리사이징 핸들 체크
    const handle = getResizeHandle(x, y);
    if (handle) {
        isResizing = true;
        resizeHandle = handle;
        tableStartX = x;
        tableStartY = y;
        return;
    }
    
    // 표 내부 클릭 체크
    if (isInsideTable(x, y)) {
        // 표를 클릭하면 포커스 활성화
        if (!isTableFocused) {
            isTableFocused = true;
            redrawCanvas();
            updateStatus(`표 선택됨: ${tableData.rows}x${tableData.cols}`);
        }
        
        // 이미 포커스된 상태에서 표 이동 시작 (텍스트 모드가 아닐 때)
        if (currentMode !== 'text' && isTableFocused) {
            isMovingTable = true;
            moveStartX = x;
            moveStartY = y;
            canvas.style.cursor = 'grabbing';
            updateStatus('표를 이동하는 중...');
        }
        return;
    } else {
        // 표 외부를 클릭하면 포커스 해제
        if (isTableFocused) {
            isTableFocused = false;
            redrawCanvas();
            updateStatus('포커스 해제');
        }
    }
    
    if (currentMode === 'createTable') {
        // 표 그리기 시작
        isDrawing = true;
        tableStartX = x;
        tableStartY = y;
        updateStatus('드래그하여 표 크기를 지정하세요');
    } else if (currentMode === 'text') {
        handleTextInput(x, y);
    } else if (!isInsideTable(x, y)) {
        // 표 내부가 아닐 때만 그리기/지우기 가능
        isDrawing = true;
        draw(e);
    }
});

canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // 표 이동 중
    if (isMovingTable) {
        const deltaX = x - moveStartX;
        const deltaY = y - moveStartY;
        
        // 표 위치 업데이트
        tableData.x += deltaX;
        tableData.y += deltaY;
        
        // 모든 셀 위치 업데이트
        tableData.cells.forEach(cell => {
            cell.x += deltaX;
            cell.y += deltaY;
        });
        
        // 텍스트 위치 업데이트
        textInputs.forEach(textItem => {
            textItem.x += deltaX;
            textItem.y += deltaY;
        });
        
        moveStartX = x;
        moveStartY = y;
        
        redrawCanvas();
        return;
    }
    
    // 커서 업데이트 (포커스 여부와 관계없이)
    if (!isDrawing && !isResizing && !isMovingTable) {
        const handle = getResizeHandle(x, y);
        const insideTable = isInsideTable(x, y);
        updateCursor(handle, insideTable);
    }
    
    // 리사이징 중
    if (isResizing && resizeHandle) {
        const deltaX = x - tableStartX;
        const deltaY = y - tableStartY;
        
        let newX = tableData.x;
        let newY = tableData.y;
        let newWidth = tableData.width;
        let newHeight = tableData.height;
        
        // 리사이징 로직
        if (resizeHandle.includes('left')) {
            newX = tableData.x + deltaX;
            newWidth = tableData.width - deltaX;
        } else if (resizeHandle.includes('right')) {
            newWidth = tableData.width + deltaX;
        }
        
        if (resizeHandle.includes('top')) {
            newY = tableData.y + deltaY;
            newHeight = tableData.height - deltaY;
        } else if (resizeHandle.includes('bottom')) {
            newHeight = tableData.height + deltaY;
        }
        
        // 최소 크기 제한
        if (newWidth > 50 && newHeight > 50) {
            updateTableData(newX, newY, newWidth, newHeight);
            redrawCanvas();
            tableStartX = x;
            tableStartY = y;
        }
        return;
    }
    
    // 표 그리기 중
    if (isDrawing && currentMode === 'createTable') {
        const width = x - tableStartX;
        const height = y - tableStartY;
        
        if (Math.abs(width) > 10 && Math.abs(height) > 10) {
            redrawCanvas();
            
            // 프리뷰 표 그리기
            ctx.strokeStyle = '#667eea';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.strokeRect(tableStartX, tableStartY, width, height);
            ctx.setLineDash([]);
            
            updateStatus(`표 크기: ${Math.abs(width).toFixed(0)} x ${Math.abs(height).toFixed(0)}`);
        }
    } else if (isDrawing && currentMode !== 'text' && currentMode !== 'createTable') {
        draw(e);
    } else if (!isMovingTable) {
        // 리사이징 핸들 위에 있는지 체크
        const handle = getResizeHandle(x, y);
        const insideTable = isInsideTable(x, y);
        updateCursor(handle, insideTable);
    }
});

canvas.addEventListener('mouseup', (e) => {
    if (isMovingTable) {
        isMovingTable = false;
        canvas.style.cursor = 'move';
        updateStatus(`표 이동 완료: ${tableData.rows}x${tableData.cols}`);
        return;
    }
    
    if (isResizing) {
        isResizing = false;
        resizeHandle = null;
        updateStatus(`표 크기 조절 완료: ${tableData.rows}x${tableData.cols}`);
        return;
    }
    
    if (isDrawing && currentMode === 'createTable') {
        const rect = canvas.getBoundingClientRect();
        const endX = e.clientX - rect.left;
        const endY = e.clientY - rect.top;
        
        const width = endX - tableStartX;
        const height = endY - tableStartY;
        
        if (Math.abs(width) > 50 && Math.abs(height) > 50) {
            const rows = parseInt(document.getElementById('rows').value);
            const cols = parseInt(document.getElementById('cols').value);
            
            // 올바른 좌표 계산 (음수 너비/높이 처리)
            const finalX = width > 0 ? tableStartX : endX;
            const finalY = height > 0 ? tableStartY : endY;
            const finalWidth = Math.abs(width);
            const finalHeight = Math.abs(height);
            
            updateTableData(finalX, finalY, finalWidth, finalHeight);
            isTableFocused = true; // 새로 생성된 표는 자동으로 포커스
            redrawCanvas();
            updateStatus(`${rows}x${cols} 표가 생성되었습니다.`);
        } else {
            redrawCanvas();
            updateStatus('표가 너무 작습니다. 다시 그려주세요.');
        }
    }
    
    isDrawing = false;
    ctx.beginPath();
});

canvas.addEventListener('mouseout', () => {
    isDrawing = false;
    isResizing = false;
    isMovingTable = false;
    ctx.beginPath();
});

// 텍스트 입력 처리
function handleTextInput(x, y) {
    const text = prompt('입력할 텍스트를 입력하세요:');
    if (text && text.trim()) {
        ctx.font = `${fontSize}px Arial`;
        ctx.fillStyle = currentColor;
        ctx.fillText(text, x, y);
        
        // 텍스트 데이터 저장
        textInputs.push({ x, y, text, fontSize, color: currentColor });
        
        // 표 셀과 연결
        const cell = findCell(x, y);
        if (cell) {
            cell.text = text;
        }
        
        updateStatus('텍스트가 추가되었습니다.');
    }
}

// 셀 찾기
function findCell(x, y) {
    return tableData.cells.find(cell => 
        x >= cell.x && x <= cell.x + cell.width &&
        y >= cell.y && y <= cell.y + cell.height
    );
}

// 그리기
function draw(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    
    if (currentMode === 'draw') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = currentColor;
    } else if (currentMode === 'erase') {
        ctx.globalCompositeOperation = 'destination-out';
    }
    
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
}

// Excel 내보내기
async function exportToExcel() {
    if (tableData.cells.length === 0) {
        alert('먼저 표를 생성해주세요.');
        return;
    }
    
    updateStatus('Excel 파일 생성 중...');
    
    const data = {
        rows: tableData.rows,
        cols: tableData.cols,
        cells: tableData.cells.map(cell => ({
            row: cell.row,
            col: cell.col,
            text: cell.text
        }))
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/export/excel`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `table_${Date.now()}.xlsx`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            updateStatus('Excel 파일이 다운로드되었습니다.');
        } else {
            throw new Error('서버 오류');
        }
    } catch (error) {
        console.error('Error:', error);
        updateStatus('Excel 파일 생성 실패. 서버가 실행 중인지 확인하세요.');
        alert('서버 연결 실패. Spring Boot 서버가 실행 중인지 확인하세요.');
    }
}

// PDF 내보내기
async function exportToPdf() {
    updateStatus('PDF 파일 생성 중...');
    
    // Canvas를 이미지로 변환
    const imageData = canvas.toDataURL('image/png');
    
    const data = {
        imageData: imageData,
        rows: tableData.rows,
        cols: tableData.cols,
        cells: tableData.cells.map(cell => ({
            row: cell.row,
            col: cell.col,
            text: cell.text
        }))
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/export/pdf`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `table_${Date.now()}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            updateStatus('PDF 파일이 다운로드되었습니다.');
        } else {
            throw new Error('서버 오류');
        }
    } catch (error) {
        console.error('Error:', error);
        updateStatus('PDF 파일 생성 실패. 서버가 실행 중인지 확인하세요.');
        alert('서버 연결 실패. Spring Boot 서버가 실행 중인지 확인하세요.');
    }
}

// 이벤트 리스너
document.getElementById('clearCanvas').addEventListener('click', () => {
    tableData = { rows: 0, cols: 0, cells: [], x: 0, y: 0, width: 0, height: 0 };
    textInputs = [];
    isTableFocused = false;
    isMovingTable = false;
    init();
});
document.getElementById('exportExcel').addEventListener('click', exportToExcel);
document.getElementById('exportPdf').addEventListener('click', exportToPdf);

// 모드 전환
document.getElementById('createTableMode').addEventListener('click', function() {
    currentMode = 'createTable';
    canvas.style.cursor = 'crosshair';
    updateActiveButton(this);
    updateStatus('드래그하여 표를 그리세요');
});

document.getElementById('textMode').addEventListener('click', function() {
    currentMode = 'text';
    canvas.style.cursor = 'text';
    updateActiveButton(this);
    updateStatus('텍스트 모드');
});

document.getElementById('drawMode').addEventListener('click', function() {
    currentMode = 'draw';
    canvas.style.cursor = 'crosshair';
    updateActiveButton(this);
    updateStatus('그리기 모드');
});

document.getElementById('eraseMode').addEventListener('click', function() {
    currentMode = 'erase';
    canvas.style.cursor = 'pointer';
    updateActiveButton(this);
    updateStatus('지우개 모드');
});

// 활성 버튼 업데이트
function updateActiveButton(button) {
    document.querySelectorAll('.btn-tool').forEach(btn => {
        btn.classList.remove('active');
    });
    button.classList.add('active');
}

// 설정 변경
document.getElementById('lineWidth').addEventListener('input', (e) => {
    lineWidth = e.target.value;
});

document.getElementById('color').addEventListener('input', (e) => {
    currentColor = e.target.value;
});

document.getElementById('fontSize').addEventListener('input', (e) => {
    fontSize = parseInt(e.target.value);
});

// 초기화 실행
init();

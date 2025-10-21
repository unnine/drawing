// Canvas 설정
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

// Canvas 크기 설정
canvas.width = 1000;
canvas.height = 700;

// 상태 변수
let isDrawing = false;
let currentMode = 'text'; // 'text', 'draw', 'erase', 'createTable', 'resize'
let tableData = { 
    rows: 0, 
    cols: 0, 
    cells: [], 
    x: 0, 
    y: 0, 
    width: 0, 
    height: 0,
    rowHeights: [], // 각 행의 높이
    colWidths: []   // 각 열의 너비
};
let textInputs = []; // 텍스트 입력 데이터 저장
let drawingPaths = []; // 자유 그리기 경로 저장
let currentPath = null; // 현재 그리는 경로

// 표 그리기/리사이징 상태
let tableStartX = 0;
let tableStartY = 0;
let isResizing = false;
let resizeHandle = null; // 'top', 'bottom', 'left', 'right', 'top-left', 'top-right', 'bottom-left', 'bottom-right'
let isTableFocused = false; // 표 포커스 상태
let isMovingTable = false; // 표 이동 상태
let moveStartX = 0;
let moveStartY = 0;

// 행/열 경계선 리사이징 상태
let isResizingLine = false;
let resizingLineType = null; // 'row' or 'col'
let resizingLineIndex = -1; // 리사이징 중인 행/열 인덱스
let lineResizeStartPos = 0;
let hoveredLine = null; // 현재 hover 중인 경계선 정보
let selectedLine = null; // 현재 선택된 경계선 정보
let lineThicknesses = { rows: {}, cols: {} }; // 각 경계선의 두께 정보
let lineColors = { rows: {}, cols: {} }; // 각 경계선의 색상 정보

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
    // colWidths와 rowHeights가 없으면 균등 분할
    if (!tableData.colWidths || tableData.colWidths.length !== cols) {
        tableData.colWidths = new Array(cols).fill(width / cols);
    }
    if (!tableData.rowHeights || tableData.rowHeights.length !== rows) {
        tableData.rowHeights = new Array(rows).fill(height / rows);
    }
    
    // 세로선 그리기
    let currentX = x;
    for (let i = 0; i <= cols; i++) {
        // hover 또는 선택된 열 경계선인지 확인
        const isHovered = hoveredLine && hoveredLine.type === 'col' && hoveredLine.index === i;
        const isSelected = selectedLine && selectedLine.type === 'col' && selectedLine.index === i;
        
        // 선택된 경계선의 두께와 색상 가져오기
        const customThickness = lineThicknesses.cols[i];
        const customColor = lineColors.cols[i];
        const defaultThickness = lineWidth;
        const defaultColor = currentColor;
        const thickness = customThickness !== undefined ? customThickness : defaultThickness;
        const color = customColor !== undefined ? customColor : defaultColor;
        
        if (isSelected) {
            ctx.strokeStyle = '#667eea';
            ctx.lineWidth = thickness + 3;
        } else if (isHovered) {
            ctx.strokeStyle = '#667eea';
            ctx.lineWidth = thickness + 2;
        } else {
            ctx.strokeStyle = color;
            ctx.lineWidth = thickness;
        }
        
        ctx.beginPath();
        ctx.moveTo(currentX, y);
        ctx.lineTo(currentX, y + height);
        ctx.stroke();
        
        if (i < cols) {
            currentX += tableData.colWidths[i];
        }
    }
    
    // 가로선 그리기
    let currentY = y;
    for (let i = 0; i <= rows; i++) {
        // hover 또는 선택된 행 경계선인지 확인
        const isHovered = hoveredLine && hoveredLine.type === 'row' && hoveredLine.index === i;
        const isSelected = selectedLine && selectedLine.type === 'row' && selectedLine.index === i;
        
        // 선택된 경계선의 두께와 색상 가져오기
        const customThickness = lineThicknesses.rows[i];
        const customColor = lineColors.rows[i];
        const defaultThickness = lineWidth;
        const defaultColor = currentColor;
        const thickness = customThickness !== undefined ? customThickness : defaultThickness;
        const color = customColor !== undefined ? customColor : defaultColor;
        
        if (isSelected) {
            ctx.strokeStyle = '#667eea';
            ctx.lineWidth = thickness + 3;
        } else if (isHovered) {
            ctx.strokeStyle = '#667eea';
            ctx.lineWidth = thickness + 2;
        } else {
            ctx.strokeStyle = color;
            ctx.lineWidth = thickness;
        }
        
        ctx.beginPath();
        ctx.moveTo(x, currentY);
        ctx.lineTo(x + width, currentY);
        ctx.stroke();
        
        if (i < rows) {
            currentY += tableData.rowHeights[i];
        }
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

// 표 재생성 (텍스트 및 그리기 경로 포함)
function redrawCanvas() {
    // 캔버스 초기화
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 저장된 그리기 경로 다시 그리기
    drawingPaths.forEach(path => {
        ctx.lineWidth = path.lineWidth;
        ctx.lineCap = 'round';
        ctx.globalCompositeOperation = path.mode === 'erase' ? 'destination-out' : 'source-over';
        ctx.strokeStyle = path.color;
        
        if (path.points.length > 0) {
            ctx.beginPath();
            ctx.moveTo(path.points[0].x, path.points[0].y);
            for (let i = 1; i < path.points.length; i++) {
                ctx.lineTo(path.points[i].x, path.points[i].y);
            }
            ctx.stroke();
        }
    });
    
    // globalCompositeOperation 원래대로 복구
    ctx.globalCompositeOperation = 'source-over';
    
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
function updateTableData(x, y, width, height, keepSizes = false) {
    const rows = parseInt(document.getElementById('rows').value);
    const cols = parseInt(document.getElementById('cols').value);
    
    // 기존 크기 정보 유지 또는 새로 생성
    let colWidths, rowHeights;
    
    if (keepSizes && tableData.colWidths && tableData.rowHeights) {
        // 크기 정보 유지하면서 비율 조정
        const oldWidth = tableData.colWidths.reduce((sum, w) => sum + w, 0);
        const oldHeight = tableData.rowHeights.reduce((sum, h) => sum + h, 0);
        
        colWidths = tableData.colWidths.map(w => (w / oldWidth) * width);
        rowHeights = tableData.rowHeights.map(h => (h / oldHeight) * height);
    } else {
        // 균등 분할
        colWidths = new Array(cols).fill(width / cols);
        rowHeights = new Array(rows).fill(height / rows);
    }
    
    const oldCells = tableData.cells || [];
    
    tableData = { 
        rows, 
        cols, 
        cells: [], 
        x, 
        y, 
        width, 
        height,
        colWidths,
        rowHeights
    };
    
    // 셀 정보 저장
    let currentY = y;
    for (let i = 0; i < rows; i++) {
        let currentX = x;
        for (let j = 0; j < cols; j++) {
            // 기존 셀의 텍스트 찾기
            const existingCell = oldCells.find(c => c.row === i && c.col === j);
            
            tableData.cells.push({
                row: i,
                col: j,
                x: currentX,
                y: currentY,
                width: colWidths[j],
                height: rowHeights[i],
                text: existingCell ? existingCell.text : ''
            });
            
            currentX += colWidths[j];
        }
        currentY += rowHeights[i];
    }
    
    // 모든 텍스트의 표 소속 여부 재확인 (새 표가 생성되었을 때)
    textInputs.forEach(textItem => {
        const cell = findCell(textItem.x, textItem.y);
        if (cell) {
            textItem.isInTable = true;
            textItem.cellRow = cell.row;
            textItem.cellCol = cell.col;
        } else {
            textItem.isInTable = false;
            textItem.cellRow = null;
            textItem.cellCol = null;
        }
    });
}

// 셀 위치 재계산 (행/열 크기 변경 후)
function recalculateCells() {
    if (!tableData.cells || tableData.cells.length === 0) return;
    
    const { x, y, rows, cols, rowHeights, colWidths } = tableData;
    
    let currentY = y;
    for (let i = 0; i < rows; i++) {
        let currentX = x;
        for (let j = 0; j < cols; j++) {
            const cell = tableData.cells.find(c => c.row === i && c.col === j);
            if (cell) {
                cell.x = currentX;
                cell.y = currentY;
                cell.width = colWidths[j];
                cell.height = rowHeights[i];
            }
            currentX += colWidths[j];
        }
        currentY += rowHeights[i];
    }
    
    // 전체 표 크기 업데이트
    tableData.width = colWidths.reduce((sum, w) => sum + w, 0);
    tableData.height = rowHeights.reduce((sum, h) => sum + h, 0);
}

// 표 영역 내에 있는지 확인
function isInsideTable(mouseX, mouseY) {
    if (tableData.width === 0) return false;
    
    const { x, y, width, height } = tableData;
    return mouseX >= x && mouseX <= x + width && mouseY >= y && mouseY <= y + height;
}

// 행 또는 열 경계선 감지
function getTableLine(mouseX, mouseY) {
    if (!isTableFocused || tableData.width === 0) return null;
    
    const { x, y, rows, cols, rowHeights, colWidths } = tableData;
    const threshold = 5; // 클릭 감지 범위 (픽셀)
    
    // 가로선 (행 경계) 확인 - 첫 번째와 마지막 선은 제외
    let currentY = y;
    for (let i = 1; i < rows; i++) {
        currentY += rowHeights[i - 1];
        if (Math.abs(mouseY - currentY) <= threshold && 
            mouseX >= x && mouseX <= x + tableData.width) {
            return { type: 'row', index: i, position: currentY };
        }
    }
    
    // 세로선 (열 경계) 확인 - 첫 번째와 마지막 선은 제외
    let currentX = x;
    for (let i = 1; i < cols; i++) {
        currentX += colWidths[i - 1];
        if (Math.abs(mouseX - currentX) <= threshold && 
            mouseY >= y && mouseY <= y + tableData.height) {
            return { type: 'col', index: i, position: currentX };
        }
    }
    
    return null;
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
function updateCursor(handle, insideTable = false, tableLine = null) {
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
    } else if (tableLine) {
        // 행/열 경계선 위에 있을 때
        canvas.style.cursor = tableLine.type === 'row' ? 'ns-resize' : 'ew-resize';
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
    
    // 행/열 경계선 체크 (Shift 키를 눌렀을 때만)
    const tableLine = getTableLine(x, y);
    if (tableLine && e.shiftKey) {
        // Shift + 클릭: 경계선 선택 (일단 선택 상태로 만들고, 드래그가 감지되면 크기 조절로 전환)
        selectedLine = tableLine;
        isResizingLine = true; // 드래그 준비 상태
        resizingLineType = tableLine.type;
        resizingLineIndex = tableLine.index;
        lineResizeStartPos = tableLine.type === 'row' ? y : x;
        updateSelectedLineUI();
        redrawCanvas();
        updateStatus(`경계선 선택됨 (${tableLine.type === 'row' ? '행' : '열'} ${tableLine.index}) - 드래그하여 크기 조절 가능`);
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
        // 표 외부를 클릭하면 포커스 및 경계선 선택 해제
        if (isTableFocused) {
            isTableFocused = false;
            redrawCanvas();
            updateStatus('포커스 해제');
        }
        if (selectedLine) {
            selectedLine = null;
            updateSelectedLineUI();
            redrawCanvas();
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
        // 새로운 경로 시작
        ctx.beginPath();
        ctx.moveTo(x, y);
        
        // 새로운 경로 객체 생성
        currentPath = {
            points: [{ x, y }],
            color: currentColor,
            lineWidth: lineWidth,
            mode: currentMode // 'draw' or 'erase'
        };
    }
});

canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // 행/열 경계선 리사이징 중 (드래그 감지되면 크기 조절 모드)
    if (isResizingLine) {
        const currentPos = resizingLineType === 'row' ? y : x;
        const delta = currentPos - lineResizeStartPos;
        
        // 드래그가 감지되면 크기 조절 진행
        if (Math.abs(delta) > 2) { // 2px 이상 움직이면 드래그로 간주
            if (resizingLineType === 'row') {
                // 행 높이 조절
                const prevRowHeight = tableData.rowHeights[resizingLineIndex - 1];
                const currentRowHeight = tableData.rowHeights[resizingLineIndex];
                
                const newPrevHeight = prevRowHeight + delta;
                const newCurrentHeight = currentRowHeight - delta;
                
                // 최소 높이 제한 (20px)
                if (newPrevHeight >= 20 && newCurrentHeight >= 20) {
                    tableData.rowHeights[resizingLineIndex - 1] = newPrevHeight;
                    tableData.rowHeights[resizingLineIndex] = newCurrentHeight;
                    lineResizeStartPos = currentPos;
                    recalculateCells();
                    redrawCanvas();
                    updateStatus(`Shift + 드래그: ${resizingLineType === 'row' ? '행' : '열'} 크기 조절 중...`);
                }
            } else {
                // 열 너비 조절
                const prevColWidth = tableData.colWidths[resizingLineIndex - 1];
                const currentColWidth = tableData.colWidths[resizingLineIndex];
                
                const newPrevWidth = prevColWidth + delta;
                const newCurrentWidth = currentColWidth - delta;
                
                // 최소 너비 제한 (20px)
                if (newPrevWidth >= 20 && newCurrentWidth >= 20) {
                    tableData.colWidths[resizingLineIndex - 1] = newPrevWidth;
                    tableData.colWidths[resizingLineIndex] = newCurrentWidth;
                    lineResizeStartPos = currentPos;
                    recalculateCells();
                    redrawCanvas();
                    updateStatus(`Shift + 드래그: ${resizingLineType === 'row' ? '행' : '열'} 크기 조절 중...`);
                }
            }
        }
        return;
    }
    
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
        
        // 표 안의 텍스트만 위치 업데이트
        textInputs.forEach(textItem => {
            if (textItem.isInTable) {
                textItem.x += deltaX;
                textItem.y += deltaY;
            }
        });
        
        moveStartX = x;
        moveStartY = y;
        
        redrawCanvas();
        return;
    }
    
    // 커서 및 hover 상태 업데이트
    if (!isDrawing && !isResizing && !isMovingTable && !isResizingLine) {
        const handle = getResizeHandle(x, y);
        const insideTable = isInsideTable(x, y);
        
        // Shift 키가 눌린 경우에만 경계선 hover 감지
        const tableLine = e.shiftKey ? getTableLine(x, y) : null;
        
        // hover된 경계선 업데이트 (Shift 키를 누른 경우에만)
        if (tableLine && (!hoveredLine || hoveredLine.type !== tableLine.type || hoveredLine.index !== tableLine.index)) {
            hoveredLine = tableLine;
            redrawCanvas();
        } else if (!tableLine && hoveredLine) {
            hoveredLine = null;
            redrawCanvas();
        }
        
        updateCursor(handle, insideTable, tableLine);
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
            updateTableData(newX, newY, newWidth, newHeight, true);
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
    // 그리기 경로 저장
    if (isDrawing && currentPath && currentPath.points.length > 1) {
        drawingPaths.push(currentPath);
        currentPath = null;
    }
    
    if (isResizingLine) {
        const lineType = resizingLineType; // 저장해두고 사용
        isResizingLine = false;
        resizingLineType = null;
        resizingLineIndex = -1;
        
        // 드래그가 거의 없었다면 "선택됨", 드래그가 있었다면 "크기 조절 완료"
        if (selectedLine) {
            updateStatus(`경계선 선택됨 (${selectedLine.type === 'row' ? '행' : '열'} ${selectedLine.index}) - 두께/색상 조절 가능`);
        }
        return;
    }
    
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
    // 그리기 경로 저장
    if (isDrawing && currentPath && currentPath.points.length > 1) {
        drawingPaths.push(currentPath);
        currentPath = null;
    }
    
    isDrawing = false;
    isResizing = false;
    isMovingTable = false;
    isResizingLine = false;
    
    // hover 상태 초기화 (선택 상태는 유지)
    if (hoveredLine) {
        hoveredLine = null;
        redrawCanvas();
    }
    
    ctx.beginPath();
});

// 텍스트 입력 처리
function handleTextInput(x, y) {
    const text = prompt('입력할 텍스트를 입력하세요:');
    if (text && text.trim()) {
        ctx.font = `${fontSize}px Arial`;
        ctx.fillStyle = currentColor;
        ctx.fillText(text, x, y);
        
        // 표 셀과 연결 확인
        const cell = findCell(x, y);
        const isInTable = cell !== undefined;
        
        // 텍스트 데이터 저장 (표 안에 있는지 여부 포함)
        textInputs.push({ 
            x, 
            y, 
            text, 
            fontSize, 
            color: currentColor,
            isInTable: isInTable,
            cellRow: cell ? cell.row : null,
            cellCol: cell ? cell.col : null
        });
        
        // 표 셀에 텍스트 저장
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
    if (!isDrawing || !currentPath) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // 현재 경로에 점 추가
    currentPath.points.push({ x, y });
    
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
    tableData = { rows: 0, cols: 0, cells: [], x: 0, y: 0, width: 0, height: 0, rowHeights: [], colWidths: [] };
    textInputs = [];
    drawingPaths = [];
    currentPath = null;
    isTableFocused = false;
    isMovingTable = false;
    isResizingLine = false;
    hoveredLine = null;
    selectedLine = null;
    lineThicknesses = { rows: {}, cols: {} };
    lineColors = { rows: {}, cols: {} };
    updateSelectedLineUI();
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

// 선택된 경계선 두께 조절
document.getElementById('selectedLineWidth').addEventListener('input', (e) => {
    const thickness = parseInt(e.target.value);
    document.getElementById('selectedLineValue').textContent = thickness;
    
    if (selectedLine) {
        const key = selectedLine.type === 'row' ? 'rows' : 'cols';
        lineThicknesses[key][selectedLine.index] = thickness;
        redrawCanvas();
    }
});

// 선택된 경계선 색상 조절
document.getElementById('selectedLineColor').addEventListener('input', (e) => {
    const color = e.target.value;
    
    if (selectedLine) {
        const key = selectedLine.type === 'row' ? 'rows' : 'cols';
        lineColors[key][selectedLine.index] = color;
        redrawCanvas();
    }
});

// 선택된 경계선 UI 업데이트
function updateSelectedLineUI() {
    const slider = document.getElementById('selectedLineWidth');
    const colorPicker = document.getElementById('selectedLineColor');
    const valueDisplay = document.getElementById('selectedLineValue');
    const info = document.getElementById('selectedLineInfo');
    
    if (selectedLine) {
        // 활성화
        slider.disabled = false;
        colorPicker.disabled = false;
        
        const key = selectedLine.type === 'row' ? 'rows' : 'cols';
        const currentThickness = lineThicknesses[key][selectedLine.index] || lineWidth;
        const selectedColor = lineColors[key][selectedLine.index] || currentColor;
        slider.value = currentThickness;
        valueDisplay.textContent = currentThickness;
        colorPicker.value = selectedColor;
        info.textContent = `(${selectedLine.type === 'row' ? '행' : '열'} ${selectedLine.index})`;
        info.style.color = '#667eea';
    } else {
        // 비활성화
        slider.disabled = true;
        colorPicker.disabled = true;
        slider.value = 2;
        valueDisplay.textContent = '2';
        colorPicker.value = '#000000';
        info.textContent = '(선택 안 됨)';
        info.style.color = '#999';
    }
}

// 초기화 실행
init();

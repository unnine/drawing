// ============================================================================
// 상수 정의
// ============================================================================
const CONSTANTS = {
    CANVAS: {
        WIDTH: 1000,
        HEIGHT: 700,
        BACKGROUND: 'white'
    },
    TABLE: {
        MIN_SIZE: 50,
        MIN_CELL_SIZE: 20,
        HANDLE_SIZE: 8,
        HANDLE_CLICK_AREA: 12,
        LINE_DETECT_THRESHOLD: 5
    },
    COLORS: {
        PRIMARY: '#667eea',
        DEFAULT_LINE: '#000000',
        DEFAULT_TEXT: '#000000',
        SELECTED_CELL: 'rgba(102, 126, 234, 0.3)',
        SELECTED_CELL_BORDER: '#667eea',
        MERGED_CELL: 'rgba(230, 245, 255, 0.5)'  // 매우 옅은 파란색
    },
    DRAWING: {
        MIN_DRAG_DISTANCE: 2,
        DEFAULT_LINE_WIDTH: 2,
        DEFAULT_FONT_SIZE: 14
    },
    API: {
        BASE_URL: 'http://localhost:8080/api'
    }
};

const MODES = {
    TEXT: 'text',
    DRAW: 'draw',
    ERASE: 'erase',
    CREATE_TABLE: 'createTable'
};

// ============================================================================
// DOM 요소
// ============================================================================
const elements = {
    canvas: document.getElementById('canvas'),
    status: document.getElementById('status'),
    inputs: {
        rows: document.getElementById('rows'),
        cols: document.getElementById('cols'),
        lineWidth: document.getElementById('lineWidth'),
        color: document.getElementById('color'),
        fontSize: document.getElementById('fontSize'),
        selectedLineWidth: document.getElementById('selectedLineWidth'),
        selectedLineColor: document.getElementById('selectedLineColor')
    },
    displays: {
        selectedLineValue: document.getElementById('selectedLineValue'),
        selectedLineInfo: document.getElementById('selectedLineInfo')
    },
    buttons: {
        createTableMode: document.getElementById('createTableMode'),
        textMode: document.getElementById('textMode'),
        drawMode: document.getElementById('drawMode'),
        eraseMode: document.getElementById('eraseMode'),
        mergeCells: document.getElementById('mergeCells'),
        splitCells: document.getElementById('splitCells'),
        clearCanvas: document.getElementById('clearCanvas'),
        exportExcel: document.getElementById('exportExcel'),
        exportPdf: document.getElementById('exportPdf')
    }
};

const ctx = elements.canvas.getContext('2d');

// Canvas 크기 설정
elements.canvas.width = CONSTANTS.CANVAS.WIDTH;
elements.canvas.height = CONSTANTS.CANVAS.HEIGHT;

// ============================================================================
// 상태 관리
// ============================================================================
const state = {
    // 모드 및 드로잉 상태
    currentMode: MODES.TEXT,
    isDrawing: false,
    
    // 표 데이터
    table: {
        rows: 0,
        cols: 0,
        cells: [],
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        rowHeights: [],
        colWidths: []
    },
    
    // 표 조작 상태
    tableControl: {
        isFocused: false,
        isMoving: false,
        isResizing: false,
        resizeHandle: null,
        startX: 0,
        startY: 0,
        moveStartX: 0,
        moveStartY: 0
    },
    
    // 경계선 상태
    line: {
        isResizing: false,
        type: null,
        index: -1,
        startPos: 0,
        hovered: null,
        selected: null,
        thicknesses: { rows: {}, cols: {} },
        colors: { rows: {}, cols: {} }
    },
    
    // 셀 선택 및 병합 상태
    cell: {
        selected: [],      // 선택된 셀들 [{row, col}, ...]
        merged: []         // 병합된 셀 그룹 [{cells: [{row, col}, ...], startRow, startCol, endRow, endCol}, ...]
    },
    
    // 그리기 데이터
    drawing: {
        texts: [],
        paths: [],
        currentPath: null
    },
    
    // 설정
    settings: {
        lineWidth: CONSTANTS.DRAWING.DEFAULT_LINE_WIDTH,
        color: CONSTANTS.COLORS.DEFAULT_LINE,
        fontSize: CONSTANTS.DRAWING.DEFAULT_FONT_SIZE
    }
};

// ============================================================================
// 유틸리티 함수
// ============================================================================
const utils = {
    // 점이 사각형 안에 있는지 확인
    isPointInRect(x, y, rect) {
        return x >= rect.x && x <= rect.x + rect.width &&
               y >= rect.y && y <= rect.y + rect.height;
    },
    
    // 거리 계산
    distance(x1, y1, x2, y2) {
        return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
    },
    
    // 경계선 스타일 가져오기
    getLineStyle(type, index, isHovered, isSelected) {
        const key = type === 'row' ? 'rows' : 'cols';
        const customThickness = state.line.thicknesses[key][index];
        const customColor = state.line.colors[key][index];
        const thickness = customThickness ?? state.settings.lineWidth;
        const color = customColor ?? state.settings.color;
        
        if (isSelected) {
            return { color: CONSTANTS.COLORS.PRIMARY, thickness: thickness + 3 };
        } else if (isHovered) {
            return { color: CONSTANTS.COLORS.PRIMARY, thickness: thickness + 2 };
        } else {
            return { color, thickness };
        }
    }
};

// ============================================================================
// Canvas 렌더링
// ============================================================================
const renderer = {
    // Canvas 초기화
    clear() {
        ctx.fillStyle = CONSTANTS.CANVAS.BACKGROUND;
        ctx.fillRect(0, 0, elements.canvas.width, elements.canvas.height);
    },
    
    // 전체 다시 그리기
    redraw() {
        this.clear();
        this.drawPaths();
        this.drawTable();
        this.drawTexts();
    },
    
    // 저장된 그리기 경로 그리기
    drawPaths() {
        state.drawing.paths.forEach(path => {
            if (path.points.length === 0) return;
            
            ctx.lineWidth = path.lineWidth;
            ctx.lineCap = 'round';
            ctx.globalCompositeOperation = path.mode === MODES.ERASE ? 'destination-out' : 'source-over';
            ctx.strokeStyle = path.color;
            
            ctx.beginPath();
            ctx.moveTo(path.points[0].x, path.points[0].y);
            for (let i = 1; i < path.points.length; i++) {
                ctx.lineTo(path.points[i].x, path.points[i].y);
            }
            ctx.stroke();
        });
        
        ctx.globalCompositeOperation = 'source-over';
    },
    
    // 표 그리기
    drawTable() {
        if (state.table.width === 0) return;
        
        const { x, y, width, height, rows, cols, colWidths, rowHeights } = state.table;
        
        // 세로선 (병합된 셀 내부 경계는 제외)
        let currentX = x;
        for (let i = 0; i <= cols; i++) {
            const isHovered = state.line.hovered?.type === 'col' && state.line.hovered.index === i;
            const isSelected = state.line.selected?.type === 'col' && state.line.selected.index === i;
            const style = utils.getLineStyle('col', i, isHovered, isSelected);
            
            ctx.strokeStyle = style.color;
            ctx.lineWidth = style.thickness;
            
            // 외곽선 (첫 번째 또는 마지막 선)은 항상 전체 그리기
            if (i === 0 || i === cols) {
                ctx.beginPath();
                ctx.moveTo(currentX, y);
                ctx.lineTo(currentX, y + height);
                ctx.stroke();
            } else {
                // 내부 세로선은 각 행마다 세그먼트로 나누어 그리기
                let segmentStartY = y;
                for (let row = 0; row < rows; row++) {
                    const segmentEndY = segmentStartY + rowHeights[row];
                    
                    // 이 세그먼트가 병합된 셀 내부가 아니면 그리기
                    if (!cellManager.isVerticalLineInsideMerge(i, row)) {
                        ctx.beginPath();
                        ctx.moveTo(currentX, segmentStartY);
                        ctx.lineTo(currentX, segmentEndY);
                        ctx.stroke();
                    }
                    
                    segmentStartY = segmentEndY;
                }
            }
            
            if (i < cols) currentX += colWidths[i];
        }
        
        // 가로선 (병합된 셀 내부 경계는 제외)
        let currentY = y;
        for (let i = 0; i <= rows; i++) {
            const isHovered = state.line.hovered?.type === 'row' && state.line.hovered.index === i;
            const isSelected = state.line.selected?.type === 'row' && state.line.selected.index === i;
            const style = utils.getLineStyle('row', i, isHovered, isSelected);
            
            ctx.strokeStyle = style.color;
            ctx.lineWidth = style.thickness;
            
            // 외곽선 (첫 번째 또는 마지막 선)은 항상 전체 그리기
            if (i === 0 || i === rows) {
                ctx.beginPath();
                ctx.moveTo(x, currentY);
                ctx.lineTo(x + width, currentY);
                ctx.stroke();
            } else {
                // 내부 가로선은 각 열마다 세그먼트로 나누어 그리기
                let segmentStartX = x;
                for (let col = 0; col < cols; col++) {
                    const segmentEndX = segmentStartX + colWidths[col];
                    
                    // 이 세그먼트가 병합된 셀 내부가 아니면 그리기
                    if (!cellManager.isHorizontalLineInsideMerge(i, col)) {
                        ctx.beginPath();
                        ctx.moveTo(segmentStartX, currentY);
                        ctx.lineTo(segmentEndX, currentY);
                        ctx.stroke();
                    }
                    
                    segmentStartX = segmentEndX;
                }
            }
            
            if (i < rows) currentY += rowHeights[i];
        }
        
        // 선택된 셀 하이라이트
        this.drawSelectedCells();
        
        // 병합된 셀 하이라이트
        this.drawMergedCells();
        
        // 리사이징 핸들 (포커스 시)
        if (state.tableControl.isFocused) {
            this.drawResizeHandles();
        }
    },
    
    // 선택된 셀 그리기
    drawSelectedCells() {
        const processedMergedGroups = new Set();
        
        state.cell.selected.forEach(selected => {
            const cell = state.table.cells.find(c => c.row === selected.row && c.col === selected.col);
            if (!cell) return;
            
            // 병합된 셀인지 확인
            const mergedGroup = cellManager.getMergedGroup(selected.row, selected.col);
            
            if (mergedGroup) {
                // 병합된 셀 - 그룹 단위로 처리
                const groupKey = `${mergedGroup.startRow}-${mergedGroup.startCol}`;
                
                if (!processedMergedGroups.has(groupKey)) {
                    processedMergedGroups.add(groupKey);
                    
                    // 병합 영역 전체를 하나의 큰 셀처럼 하이라이트
                    const startCell = state.table.cells.find(c => 
                        c.row === mergedGroup.startRow && c.col === mergedGroup.startCol
                    );
                    const endCell = state.table.cells.find(c => 
                        c.row === mergedGroup.endRow && c.col === mergedGroup.endCol
                    );
                    
                    if (startCell && endCell) {
                        const mergedX = startCell.x;
                        const mergedY = startCell.y;
                        const mergedWidth = (endCell.x + endCell.width) - startCell.x;
                        const mergedHeight = (endCell.y + endCell.height) - startCell.y;
                        
                        // 배경색
                        ctx.fillStyle = CONSTANTS.COLORS.SELECTED_CELL;
                        ctx.fillRect(mergedX, mergedY, mergedWidth, mergedHeight);
                        
                        // 테두리
                        ctx.strokeStyle = CONSTANTS.COLORS.SELECTED_CELL_BORDER;
                        ctx.lineWidth = 3;
                        ctx.strokeRect(mergedX, mergedY, mergedWidth, mergedHeight);
                    }
                }
            } else {
                // 일반 셀 - 개별 처리
                // 배경색
                ctx.fillStyle = CONSTANTS.COLORS.SELECTED_CELL;
                ctx.fillRect(cell.x, cell.y, cell.width, cell.height);
                
                // 테두리
                ctx.strokeStyle = CONSTANTS.COLORS.SELECTED_CELL_BORDER;
                ctx.lineWidth = 3;
                ctx.strokeRect(cell.x, cell.y, cell.width, cell.height);
            }
        });
    },
    
    // 병합된 셀 그리기
    drawMergedCells() {
        state.cell.merged.forEach(group => {
            // 병합 영역의 좌표 계산
            const startCell = state.table.cells.find(c => c.row === group.startRow && c.col === group.startCol);
            const endCell = state.table.cells.find(c => c.row === group.endRow && c.col === group.endCol);
            
            if (startCell && endCell) {
                const mergedX = startCell.x;
                const mergedY = startCell.y;
                const mergedWidth = (endCell.x + endCell.width) - startCell.x;
                const mergedHeight = (endCell.y + endCell.height) - startCell.y;
                
                // 배경색만 표시 (매우 옅게)
                ctx.fillStyle = CONSTANTS.COLORS.MERGED_CELL;
                ctx.fillRect(mergedX, mergedY, mergedWidth, mergedHeight);
            }
        });
    },
    
    // 리사이징 핸들 그리기
    drawResizeHandles() {
        const { x, y, width, height } = state.table;
        const size = CONSTANTS.TABLE.HANDLE_SIZE;
        
        ctx.fillStyle = CONSTANTS.COLORS.PRIMARY;
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2;
        
        const handles = [
            { x, y }, { x: x + width, y }, { x, y: y + height }, { x: x + width, y: y + height },
            { x: x + width / 2, y }, { x: x + width / 2, y: y + height },
            { x, y: y + height / 2 }, { x: x + width, y: y + height / 2 }
        ];
        
        handles.forEach(handle => {
            ctx.beginPath();
            ctx.arc(handle.x, handle.y, size, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        });
    },
    
    // 텍스트 그리기
    drawTexts() {
        state.drawing.texts.forEach(item => {
            ctx.font = `${item.fontSize}px Arial`;
            ctx.fillStyle = item.color;
            
            // 병합된 셀의 텍스트인지 확인
            if (item.isInTable && cellManager.isCellMerged(item.cellRow, item.cellCol)) {
                // 병합된 셀 텍스트는 중앙 정렬
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(item.text, item.x, item.y);
                ctx.textAlign = 'left';  // 기본값으로 복원
                ctx.textBaseline = 'alphabetic';  // 기본값으로 복원
            } else {
                // 일반 텍스트
                ctx.fillText(item.text, item.x, item.y);
            }
        });
    }
};

// ============================================================================
// 표 관리
// ============================================================================
const tableManager = {
    // 표 데이터 초기화
    initialize(colWidths, rowHeights) {
        if (!state.table.colWidths || state.table.colWidths.length !== state.table.cols) {
            state.table.colWidths = colWidths;
        }
        if (!state.table.rowHeights || state.table.rowHeights.length !== state.table.rows) {
            state.table.rowHeights = rowHeights;
        }
    },
    
    // 표 생성/업데이트
    update(x, y, width, height, keepSizes = false) {
        const rows = parseInt(elements.inputs.rows.value);
        const cols = parseInt(elements.inputs.cols.value);
        
        let colWidths, rowHeights;
        
        if (keepSizes && state.table.colWidths?.length && state.table.rowHeights?.length) {
            const oldWidth = state.table.colWidths.reduce((sum, w) => sum + w, 0);
            const oldHeight = state.table.rowHeights.reduce((sum, h) => sum + h, 0);
            colWidths = state.table.colWidths.map(w => (w / oldWidth) * width);
            rowHeights = state.table.rowHeights.map(h => (h / oldHeight) * height);
        } else {
            colWidths = new Array(cols).fill(width / cols);
            rowHeights = new Array(rows).fill(height / rows);
        }
        
        const oldCells = state.table.cells || [];
        
        state.table = {
            rows, cols, x, y, width, height, colWidths, rowHeights,
            cells: this.createCells(x, y, rows, cols, colWidths, rowHeights, oldCells)
        };
        
        this.updateTextAssociations();
    },
    
    // 셀 생성
    createCells(x, y, rows, cols, colWidths, rowHeights, oldCells) {
        const cells = [];
        let currentY = y;
        
        for (let i = 0; i < rows; i++) {
            let currentX = x;
            for (let j = 0; j < cols; j++) {
                const existingCell = oldCells.find(c => c.row === i && c.col === j);
                cells.push({
                    row: i, col: j,
                    x: currentX, y: currentY,
                    width: colWidths[j], height: rowHeights[i],
                    text: existingCell?.text || ''
                });
                currentX += colWidths[j];
            }
            currentY += rowHeights[i];
        }
        
        return cells;
    },
    
    // 셀 위치 재계산
    recalculateCells() {
        if (!state.table.cells?.length) return;
        
        const { x, y, rows, cols, rowHeights, colWidths } = state.table;
        let currentY = y;
        
        for (let i = 0; i < rows; i++) {
            let currentX = x;
            for (let j = 0; j < cols; j++) {
                const cell = state.table.cells.find(c => c.row === i && c.col === j);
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
        
        state.table.width = colWidths.reduce((sum, w) => sum + w, 0);
        state.table.height = rowHeights.reduce((sum, h) => sum + h, 0);
    },
    
    // 텍스트-표 연결 업데이트
    updateTextAssociations() {
        state.drawing.texts.forEach(textItem => {
            const cell = this.findCell(textItem.x, textItem.y);
            textItem.isInTable = !!cell;
            textItem.cellRow = cell?.row ?? null;
            textItem.cellCol = cell?.col ?? null;
        });
    },
    
    // 셀 찾기
    findCell(x, y) {
        return state.table.cells.find(cell =>
            utils.isPointInRect(x, y, cell)
        );
    },
    
    // 표 내부 확인
    isInside(x, y) {
        return state.table.width > 0 && utils.isPointInRect(x, y, state.table);
    },
    
    // 리사이징 핸들 감지
    getResizeHandle(x, y) {
        if (!state.table.width || !state.tableControl.isFocused) return null;
        
        const { x: tx, y: ty, width, height } = state.table;
        const threshold = CONSTANTS.TABLE.HANDLE_CLICK_AREA;
        
        const handles = {
            'top-left': { x: tx, y: ty },
            'top-right': { x: tx + width, y: ty },
            'bottom-left': { x: tx, y: ty + height },
            'bottom-right': { x: tx + width, y: ty + height },
            'top': { x: tx + width / 2, y: ty },
            'bottom': { x: tx + width / 2, y: ty + height },
            'left': { x: tx, y: ty + height / 2 },
            'right': { x: tx + width, y: ty + height / 2 }
        };
        
        for (const [name, handle] of Object.entries(handles)) {
            if (utils.distance(x, y, handle.x, handle.y) <= threshold) {
                return name;
            }
        }
        
        return null;
    },
    
    // 경계선 감지
    getTableLine(x, y) {
        if (!state.tableControl.isFocused || !state.table.width) return null;
        
        const { x: tx, y: ty, rows, cols, rowHeights, colWidths } = state.table;
        const threshold = CONSTANTS.TABLE.LINE_DETECT_THRESHOLD;
        
        // 가로선 확인
        let currentY = ty;
        for (let i = 1; i < rows; i++) {
            currentY += rowHeights[i - 1];
            if (Math.abs(y - currentY) <= threshold && 
                x >= tx && x <= tx + state.table.width) {
                return { type: 'row', index: i, position: currentY };
            }
        }
        
        // 세로선 확인
        let currentX = tx;
        for (let i = 1; i < cols; i++) {
            currentX += colWidths[i - 1];
            if (Math.abs(x - currentX) <= threshold && 
                y >= ty && y <= ty + state.table.height) {
                return { type: 'col', index: i, position: currentX };
            }
        }
        
        return null;
    }
};

// ============================================================================
// 셀 관리
// ============================================================================
const cellManager = {
    // 셀 선택
    selectCell(row, col, isMultiSelect = false) {
        // 병합된 셀인지 확인
        const mergedGroup = this.getMergedGroup(row, col);
        
        if (mergedGroup) {
            // 병합된 셀이면 전체 그룹을 선택/해제
            if (!isMultiSelect) {
                state.cell.selected = [];
            }
            
            // 이미 병합 그룹의 모든 셀이 선택되어 있는지 확인
            const allSelected = mergedGroup.cells.every(cell => 
                state.cell.selected.some(s => s.row === cell.row && s.col === cell.col)
            );
            
            if (allSelected) {
                // 모두 선택되어 있으면 전체 해제
                mergedGroup.cells.forEach(cell => {
                    const index = state.cell.selected.findIndex(s => s.row === cell.row && s.col === cell.col);
                    if (index >= 0) {
                        state.cell.selected.splice(index, 1);
                    }
                });
            } else {
                // 하나라도 선택 안 되어 있으면 전체 선택
                mergedGroup.cells.forEach(cell => {
                    if (!state.cell.selected.some(s => s.row === cell.row && s.col === cell.col)) {
                        state.cell.selected.push({ row: cell.row, col: cell.col });
                    }
                });
            }
        } else {
            // 일반 셀
            if (!isMultiSelect) {
                state.cell.selected = [];
            }
            
            const existingIndex = state.cell.selected.findIndex(c => c.row === row && c.col === col);
            
            if (existingIndex >= 0) {
                // 이미 선택된 셀이면 선택 해제
                state.cell.selected.splice(existingIndex, 1);
            } else {
                // 새로 선택
                state.cell.selected.push({ row, col });
            }
        }
        
        uiController.updateCellButtons();
        renderer.redraw();
    },
    
    // 모든 셀 선택 해제
    clearSelection() {
        state.cell.selected = [];
        uiController.updateCellButtons();
        renderer.redraw();
    },
    
    // 선택된 셀들이 병합 가능한지 확인
    canMergeCells() {
        if (state.cell.selected.length < 2) return false;
        
        // 선택된 셀들이 직사각형을 이루는지 확인
        const rows = state.cell.selected.map(c => c.row);
        const cols = state.cell.selected.map(c => c.col);
        
        const minRow = Math.min(...rows);
        const maxRow = Math.max(...rows);
        const minCol = Math.min(...cols);
        const maxCol = Math.max(...cols);
        
        const expectedCount = (maxRow - minRow + 1) * (maxCol - minCol + 1);
        
        if (state.cell.selected.length !== expectedCount) return false;
        
        // 모든 필요한 셀이 선택되어 있는지 확인
        for (let r = minRow; r <= maxRow; r++) {
            for (let c = minCol; c <= maxCol; c++) {
                if (!state.cell.selected.some(cell => cell.row === r && cell.col === c)) {
                    return false;
                }
            }
        }
        
        // 이미 병합된 셀이 포함되어 있는지 확인
        for (const selected of state.cell.selected) {
            if (this.isCellMerged(selected.row, selected.col)) {
                return false;
            }
        }
        
        return true;
    },
    
    // 셀 병합
    mergeCells() {
        if (!this.canMergeCells()) {
            alert('선택된 셀들을 병합할 수 없습니다.\n- 2개 이상의 셀을 선택하세요\n- 직사각형 영역을 선택하세요\n- 이미 병합된 셀은 포함할 수 없습니다');
            return;
        }
        
        const rows = state.cell.selected.map(c => c.row);
        const cols = state.cell.selected.map(c => c.col);
        
        const minRow = Math.min(...rows);
        const maxRow = Math.max(...rows);
        const minCol = Math.min(...cols);
        const maxCol = Math.max(...cols);
        
        // 병합된 셀 그룹 생성
        const mergedGroup = {
            cells: [...state.cell.selected],
            startRow: minRow,
            startCol: minCol,
            endRow: maxRow,
            endCol: maxCol
        };
        
        state.cell.merged.push(mergedGroup);
        state.cell.selected = [];
        
        uiController.updateCellButtons();
        renderer.redraw();
        uiController.updateStatus(`셀 병합 완료 (${minRow},${minCol}) ~ (${maxRow},${maxCol})`);
    },
    
    // 선택된 셀들 분할
    splitCells() {
        const toSplit = [];
        
        // 선택된 셀들 중 병합된 셀 찾기
        for (const selected of state.cell.selected) {
            const mergedIndex = state.cell.merged.findIndex(group =>
                group.cells.some(c => c.row === selected.row && c.col === selected.col)
            );
            
            if (mergedIndex >= 0 && !toSplit.includes(mergedIndex)) {
                toSplit.push(mergedIndex);
            }
        }
        
        if (toSplit.length === 0) {
            alert('분할할 병합된 셀이 선택되지 않았습니다.');
            return;
        }
        
        // 역순으로 제거 (인덱스 변경 방지)
        toSplit.sort((a, b) => b - a);
        for (const index of toSplit) {
            state.cell.merged.splice(index, 1);
        }
        
        state.cell.selected = [];
        uiController.updateCellButtons();
        renderer.redraw();
        uiController.updateStatus(`셀 분할 완료 (${toSplit.length}개 그룹)`);
    },
    
    // 셀이 병합되어 있는지 확인
    isCellMerged(row, col) {
        return state.cell.merged.some(group =>
            group.cells.some(c => c.row === row && c.col === col)
        );
    },
    
    // 병합된 셀 그룹 찾기
    getMergedGroup(row, col) {
        return state.cell.merged.find(group =>
            group.cells.some(c => c.row === row && c.col === col)
        );
    },
    
    // 셀이 병합 그룹의 시작 셀인지 확인
    isMergeStart(row, col) {
        const group = this.getMergedGroup(row, col);
        return group && group.startRow === row && group.startCol === col;
    },
    
    // 세로선이 병합된 셀 내부 경계인지 확인
    isVerticalLineInsideMerge(colIndex, row) {
        // colIndex 왼쪽과 오른쪽 셀이 같은 병합 그룹에 속하는지 확인
        if (colIndex === 0 || colIndex >= state.table.cols) return false;
        
        const leftCell = { row, col: colIndex - 1 };
        const rightCell = { row, col: colIndex };
        
        for (const group of state.cell.merged) {
            const leftInGroup = group.cells.some(c => c.row === leftCell.row && c.col === leftCell.col);
            const rightInGroup = group.cells.some(c => c.row === rightCell.row && c.col === rightCell.col);
            
            if (leftInGroup && rightInGroup) {
                return true;
            }
        }
        
        return false;
    },
    
    // 가로선이 병합된 셀 내부 경계인지 확인
    isHorizontalLineInsideMerge(rowIndex, col) {
        // rowIndex 위와 아래 셀이 같은 병합 그룹에 속하는지 확인
        if (rowIndex === 0 || rowIndex >= state.table.rows) return false;
        
        const topCell = { row: rowIndex - 1, col };
        const bottomCell = { row: rowIndex, col };
        
        for (const group of state.cell.merged) {
            const topInGroup = group.cells.some(c => c.row === topCell.row && c.col === topCell.col);
            const bottomInGroup = group.cells.some(c => c.row === bottomCell.row && c.col === bottomCell.col);
            
            if (topInGroup && bottomInGroup) {
                return true;
            }
        }
        
        return false;
    }
};

// ============================================================================
// 그리기 관리
// ============================================================================
const drawingManager = {
    // 그리기 시작
    startPath(x, y) {
        state.drawing.currentPath = {
            points: [{ x, y }],
            color: state.settings.color,
            lineWidth: state.settings.lineWidth,
            mode: state.currentMode
        };
    },
    
    // 점 추가
    addPoint(x, y) {
        if (!state.drawing.currentPath) return;
        state.drawing.currentPath.points.push({ x, y });
    },
    
    // 경로 저장
    savePath() {
        if (state.drawing.currentPath?.points.length > 1) {
            state.drawing.paths.push(state.drawing.currentPath);
        }
        state.drawing.currentPath = null;
    },
    
    // 텍스트 추가
    addText(x, y, text) {
        const cell = tableManager.findCell(x, y);
        
        if (cell) {
            // 병합된 셀인지 확인
            const mergedGroup = cellManager.getMergedGroup(cell.row, cell.col);
            
            if (mergedGroup) {
                // 병합된 셀이면 병합 영역의 중앙에 텍스트 표시
                const startCell = state.table.cells.find(c => 
                    c.row === mergedGroup.startRow && c.col === mergedGroup.startCol
                );
                const endCell = state.table.cells.find(c => 
                    c.row === mergedGroup.endRow && c.col === mergedGroup.endCol
                );
                
                if (startCell && endCell) {
                    // 병합된 전체 영역의 중앙 계산
                    const mergedWidth = (endCell.x + endCell.width) - startCell.x;
                    const mergedHeight = (endCell.y + endCell.height) - startCell.y;
                    const mergedX = startCell.x + mergedWidth / 2;
                    const mergedY = startCell.y + mergedHeight / 2 + state.settings.fontSize / 3;
                    
                    const textItem = {
                        x: mergedX,
                        y: mergedY,
                        text,
                        fontSize: state.settings.fontSize,
                        color: state.settings.color,
                        isInTable: true,
                        cellRow: mergedGroup.startRow,
                        cellCol: mergedGroup.startCol
                    };
                    
                    state.drawing.texts.push(textItem);
                    startCell.text = text;
                }
            } else {
                // 일반 셀
                const textItem = {
                    x, y, text,
                    fontSize: state.settings.fontSize,
                    color: state.settings.color,
                    isInTable: true,
                    cellRow: cell.row,
                    cellCol: cell.col
                };
                
                state.drawing.texts.push(textItem);
                cell.text = text;
            }
        } else {
            // 표 밖
            const textItem = {
                x, y, text,
                fontSize: state.settings.fontSize,
                color: state.settings.color,
                isInTable: false,
                cellRow: null,
                cellCol: null
            };
            
            state.drawing.texts.push(textItem);
        }
    }
};

// ============================================================================
// 이벤트 핸들러
// ============================================================================
const eventHandlers = {
    mouseDown(e) {
        const rect = elements.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        // 리사이징 핸들 체크
        const handle = tableManager.getResizeHandle(x, y);
        if (handle) {
            state.tableControl.isResizing = true;
            state.tableControl.resizeHandle = handle;
            state.tableControl.startX = x;
            state.tableControl.startY = y;
            return;
        }
        
        // 경계선 체크 (Shift 키)
        const tableLine = tableManager.getTableLine(x, y);
        if (tableLine && e.shiftKey) {
            state.line.selected = tableLine;
            state.line.isResizing = true;
            state.line.type = tableLine.type;
            state.line.index = tableLine.index;
            state.line.startPos = tableLine.type === 'row' ? y : x;
            uiController.updateSelectedLineUI();
            renderer.redraw();
            uiController.updateStatus(`경계선 선택됨 (${tableLine.type === 'row' ? '행' : '열'} ${tableLine.index}) - 드래그하여 크기 조절 가능`);
            return;
        }
        
        // 표 내부 클릭
        if (tableManager.isInside(x, y)) {
            if (!state.tableControl.isFocused) {
                state.tableControl.isFocused = true;
                renderer.redraw();
                uiController.updateStatus(`표 선택됨: ${state.table.rows}x${state.table.cols}`);
            }
            
            // Ctrl 키 + 클릭: 셀 선택
            if (e.ctrlKey || e.metaKey) {
                const cell = tableManager.findCell(x, y);
                if (cell) {
                    const isMultiSelect = e.shiftKey;
                    cellManager.selectCell(cell.row, cell.col, isMultiSelect);
                    uiController.updateStatus(`셀 선택: (${cell.row}, ${cell.col}) - ${state.cell.selected.length}개 선택됨`);
                }
                return;
            }
            
            if (state.currentMode !== MODES.TEXT && state.tableControl.isFocused && !e.ctrlKey && !e.metaKey) {
                state.tableControl.isMoving = true;
                state.tableControl.moveStartX = x;
                state.tableControl.moveStartY = y;
                elements.canvas.style.cursor = 'grabbing';
                uiController.updateStatus('표를 이동하는 중...');
            }
            return;
        } else {
            // 표 외부 클릭
            if (state.tableControl.isFocused) {
                state.tableControl.isFocused = false;
                renderer.redraw();
                uiController.updateStatus('포커스 해제');
            }
            if (state.line.selected) {
                state.line.selected = null;
                uiController.updateSelectedLineUI();
                renderer.redraw();
            }
            if (state.cell.selected.length > 0) {
                cellManager.clearSelection();
            }
        }
        
        // 모드별 처리
        if (state.currentMode === MODES.CREATE_TABLE) {
            state.isDrawing = true;
            state.tableControl.startX = x;
            state.tableControl.startY = y;
            uiController.updateStatus('드래그하여 표 크기를 지정하세요');
        } else if (state.currentMode === MODES.TEXT) {
            this.handleTextInput(x, y);
        } else if (!tableManager.isInside(x, y)) {
            state.isDrawing = true;
            ctx.beginPath();
            ctx.moveTo(x, y);
            drawingManager.startPath(x, y);
        }
    },
    
    mouseMove(e) {
        const rect = elements.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        // 경계선 리사이징
        if (state.line.isResizing) {
            this.handleLineResize(x, y);
            return;
        }
        
        // 표 이동
        if (state.tableControl.isMoving) {
            this.handleTableMove(x, y);
            return;
        }
        
        // 표 리사이징
        if (state.tableControl.isResizing) {
            this.handleTableResize(x, y);
            return;
        }
        
        // 표 그리기 중
        if (state.isDrawing && state.currentMode === MODES.CREATE_TABLE) {
            this.handleTableDrawing(x, y);
            return;
        }
        
        // 자유 그리기
        if (state.isDrawing && state.currentMode !== MODES.TEXT && state.currentMode !== MODES.CREATE_TABLE) {
            this.handleFreeDrawing(x, y);
            return;
        }
        
        // 커서 및 hover 업데이트
        if (!state.isDrawing && !state.tableControl.isResizing && !state.tableControl.isMoving && !state.line.isResizing) {
            this.updateCursorAndHover(x, y, e.shiftKey);
        }
    },
    
    mouseUp(e) {
        // 그리기 경로 저장
        if (state.isDrawing && state.drawing.currentPath?.points.length > 1) {
            drawingManager.savePath();
        }
        
        if (state.line.isResizing) {
            state.line.isResizing = false;
            state.line.type = null;
            state.line.index = -1;
            if (state.line.selected) {
                uiController.updateStatus(`경계선 선택됨 (${state.line.selected.type === 'row' ? '행' : '열'} ${state.line.selected.index}) - 두께/색상 조절 가능`);
            }
            return;
        }
        
        if (state.tableControl.isMoving) {
            state.tableControl.isMoving = false;
            elements.canvas.style.cursor = 'move';
            uiController.updateStatus(`표 이동 완료: ${state.table.rows}x${state.table.cols}`);
            return;
        }
        
        if (state.tableControl.isResizing) {
            state.tableControl.isResizing = false;
            state.tableControl.resizeHandle = null;
            uiController.updateStatus(`표 크기 조절 완료: ${state.table.rows}x${state.table.cols}`);
            return;
        }
        
        if (state.isDrawing && state.currentMode === MODES.CREATE_TABLE) {
            this.completeTableDrawing(e);
        }
        
        state.isDrawing = false;
        ctx.beginPath();
    },
    
    mouseOut() {
        if (state.isDrawing && state.drawing.currentPath?.points.length > 1) {
            drawingManager.savePath();
        }
        
        state.isDrawing = false;
        state.tableControl.isResizing = false;
        state.tableControl.isMoving = false;
        state.line.isResizing = false;
        
        if (state.line.hovered) {
            state.line.hovered = null;
            renderer.redraw();
        }
        
        ctx.beginPath();
    },
    
    // 텍스트 입력 처리
    handleTextInput(x, y) {
        const text = prompt('입력할 텍스트를 입력하세요:');
        if (text?.trim()) {
            ctx.font = `${state.settings.fontSize}px Arial`;
            ctx.fillStyle = state.settings.color;
            ctx.fillText(text, x, y);
            
            drawingManager.addText(x, y, text);
            uiController.updateStatus('텍스트가 추가되었습니다.');
        }
    },
    
    // 경계선 리사이징
    handleLineResize(x, y) {
        const currentPos = state.line.type === 'row' ? y : x;
        const delta = currentPos - state.line.startPos;
        
        if (Math.abs(delta) > CONSTANTS.DRAWING.MIN_DRAG_DISTANCE) {
            const key = state.line.type === 'row' ? 'rowHeights' : 'colWidths';
            const prevSize = state.table[key][state.line.index - 1];
            const currentSize = state.table[key][state.line.index];
            
            const newPrevSize = prevSize + delta;
            const newCurrentSize = currentSize - delta;
            
            if (newPrevSize >= CONSTANTS.TABLE.MIN_CELL_SIZE && newCurrentSize >= CONSTANTS.TABLE.MIN_CELL_SIZE) {
                state.table[key][state.line.index - 1] = newPrevSize;
                state.table[key][state.line.index] = newCurrentSize;
                state.line.startPos = currentPos;
                tableManager.recalculateCells();
                renderer.redraw();
                uiController.updateStatus(`Shift + 드래그: ${state.line.type === 'row' ? '행' : '열'} 크기 조절 중...`);
            }
        }
    },
    
    // 표 이동
    handleTableMove(x, y) {
        const deltaX = x - state.tableControl.moveStartX;
        const deltaY = y - state.tableControl.moveStartY;
        
        state.table.x += deltaX;
        state.table.y += deltaY;
        
        state.table.cells.forEach(cell => {
            cell.x += deltaX;
            cell.y += deltaY;
        });
        
        state.drawing.texts.forEach(textItem => {
            if (textItem.isInTable) {
                textItem.x += deltaX;
                textItem.y += deltaY;
            }
        });
        
        state.tableControl.moveStartX = x;
        state.tableControl.moveStartY = y;
        
        renderer.redraw();
    },
    
    // 표 리사이징
    handleTableResize(x, y) {
        const deltaX = x - state.tableControl.startX;
        const deltaY = y - state.tableControl.startY;
        const handle = state.tableControl.resizeHandle;
        
        let newX = state.table.x;
        let newY = state.table.y;
        let newWidth = state.table.width;
        let newHeight = state.table.height;
        
        if (handle.includes('left')) {
            newX = state.table.x + deltaX;
            newWidth = state.table.width - deltaX;
        } else if (handle.includes('right')) {
            newWidth = state.table.width + deltaX;
        }
        
        if (handle.includes('top')) {
            newY = state.table.y + deltaY;
            newHeight = state.table.height - deltaY;
        } else if (handle.includes('bottom')) {
            newHeight = state.table.height + deltaY;
        }
        
        if (newWidth > CONSTANTS.TABLE.MIN_SIZE && newHeight > CONSTANTS.TABLE.MIN_SIZE) {
            tableManager.update(newX, newY, newWidth, newHeight, true);
            renderer.redraw();
            state.tableControl.startX = x;
            state.tableControl.startY = y;
        }
    },
    
    // 표 그리기 중
    handleTableDrawing(x, y) {
        const width = x - state.tableControl.startX;
        const height = y - state.tableControl.startY;
        
        if (Math.abs(width) > 10 && Math.abs(height) > 10) {
            renderer.redraw();
            ctx.strokeStyle = CONSTANTS.COLORS.PRIMARY;
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.strokeRect(state.tableControl.startX, state.tableControl.startY, width, height);
            ctx.setLineDash([]);
            uiController.updateStatus(`표 크기: ${Math.abs(width).toFixed(0)} x ${Math.abs(height).toFixed(0)}`);
        }
    },
    
    // 자유 그리기
    handleFreeDrawing(x, y) {
        if (!state.drawing.currentPath) return;
        
        drawingManager.addPoint(x, y);
        
        ctx.lineWidth = state.settings.lineWidth;
        ctx.lineCap = 'round';
        
        if (state.currentMode === MODES.DRAW) {
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = state.settings.color;
        } else if (state.currentMode === MODES.ERASE) {
            ctx.globalCompositeOperation = 'destination-out';
        }
        
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y);
    },
    
    // 표 그리기 완료
    completeTableDrawing(e) {
        const rect = elements.canvas.getBoundingClientRect();
        const endX = e.clientX - rect.left;
        const endY = e.clientY - rect.top;
        
        const width = endX - state.tableControl.startX;
        const height = endY - state.tableControl.startY;
        
        if (Math.abs(width) > CONSTANTS.TABLE.MIN_SIZE && Math.abs(height) > CONSTANTS.TABLE.MIN_SIZE) {
            const finalX = width > 0 ? state.tableControl.startX : endX;
            const finalY = height > 0 ? state.tableControl.startY : endY;
            const finalWidth = Math.abs(width);
            const finalHeight = Math.abs(height);
            
            tableManager.update(finalX, finalY, finalWidth, finalHeight);
            state.tableControl.isFocused = true;
            renderer.redraw();
            uiController.updateStatus(`${state.table.rows}x${state.table.cols} 표가 생성되었습니다.`);
        } else {
            renderer.redraw();
            uiController.updateStatus('표가 너무 작습니다. 다시 그려주세요.');
        }
    },
    
    // 커서 및 hover 업데이트
    updateCursorAndHover(x, y, isShiftPressed) {
        const handle = tableManager.getResizeHandle(x, y);
        const tableLine = isShiftPressed ? tableManager.getTableLine(x, y) : null;
        const insideTable = tableManager.isInside(x, y);
        
        // hover 상태 업데이트
        if (tableLine && (!state.line.hovered || state.line.hovered.type !== tableLine.type || state.line.hovered.index !== tableLine.index)) {
            state.line.hovered = tableLine;
            renderer.redraw();
        } else if (!tableLine && state.line.hovered) {
            state.line.hovered = null;
            renderer.redraw();
        }
        
        uiController.updateCursor(handle, insideTable, tableLine);
    }
};

// ============================================================================
// UI 컨트롤러
// ============================================================================
const uiController = {
    updateStatus(message) {
        elements.status.textContent = message;
    },
    
    updateCursor(handle, insideTable, tableLine) {
        if (handle) {
            const cursorMap = {
                'top-left': 'nwse-resize', 'top-right': 'nesw-resize',
                'bottom-left': 'nesw-resize', 'bottom-right': 'nwse-resize',
                'top': 'ns-resize', 'bottom': 'ns-resize',
                'left': 'ew-resize', 'right': 'ew-resize'
            };
            elements.canvas.style.cursor = cursorMap[handle] || 'default';
        } else if (tableLine) {
            elements.canvas.style.cursor = tableLine.type === 'row' ? 'ns-resize' : 'ew-resize';
        } else if (insideTable && state.tableControl.isFocused && state.currentMode !== MODES.TEXT) {
            elements.canvas.style.cursor = 'move';
        } else if (insideTable && !state.tableControl.isFocused) {
            elements.canvas.style.cursor = 'pointer';
        } else {
            const cursors = {
                [MODES.TEXT]: 'text',
                [MODES.DRAW]: 'crosshair',
                [MODES.ERASE]: 'pointer',
                [MODES.CREATE_TABLE]: 'crosshair'
            };
            elements.canvas.style.cursor = cursors[state.currentMode] || 'default';
        }
    },
    
    updateSelectedLineUI() {
        const { selectedLineWidth, selectedLineColor } = elements.inputs;
        const { selectedLineValue, selectedLineInfo } = elements.displays;
        
        if (state.line.selected) {
            selectedLineWidth.disabled = false;
            selectedLineColor.disabled = false;
            
            const key = state.line.selected.type === 'row' ? 'rows' : 'cols';
            const currentThickness = state.line.thicknesses[key][state.line.selected.index] ?? state.settings.lineWidth;
            const selectedColor = state.line.colors[key][state.line.selected.index] ?? state.settings.color;
            
            selectedLineWidth.value = currentThickness;
            selectedLineValue.textContent = currentThickness;
            selectedLineColor.value = selectedColor;
            selectedLineInfo.textContent = `(${state.line.selected.type === 'row' ? '행' : '열'} ${state.line.selected.index})`;
            selectedLineInfo.style.color = CONSTANTS.COLORS.PRIMARY;
        } else {
            selectedLineWidth.disabled = true;
            selectedLineColor.disabled = true;
            selectedLineWidth.value = 2;
            selectedLineValue.textContent = '2';
            selectedLineColor.value = CONSTANTS.COLORS.DEFAULT_LINE;
            selectedLineInfo.textContent = '(선택 안 됨)';
            selectedLineInfo.style.color = '#999';
        }
    },
    
    updateActiveButton(button) {
        document.querySelectorAll('.btn-tool').forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');
    },
    
    updateCellButtons() {
        const canMerge = cellManager.canMergeCells();
        const hasMergedSelected = state.cell.selected.some(selected => 
            cellManager.isCellMerged(selected.row, selected.col)
        );
        
        if (elements.buttons.mergeCells) {
            elements.buttons.mergeCells.disabled = !canMerge;
            elements.buttons.mergeCells.style.opacity = canMerge ? '1' : '0.5';
        }
        
        if (elements.buttons.splitCells) {
            elements.buttons.splitCells.disabled = !hasMergedSelected;
            elements.buttons.splitCells.style.opacity = hasMergedSelected ? '1' : '0.5';
        }
    }
};

// ============================================================================
// API 통신
// ============================================================================
const api = {
    async exportToExcel() {
        if (!state.table.cells.length) {
            alert('먼저 표를 생성해주세요.');
            return;
        }
        
        uiController.updateStatus('Excel 파일 생성 중...');
        
        const data = {
            rows: state.table.rows,
            cols: state.table.cols,
            cells: state.table.cells.map(cell => ({
                row: cell.row,
                col: cell.col,
                text: cell.text
            }))
        };
        
        try {
            const response = await fetch(`${CONSTANTS.API.BASE_URL}/export/excel`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                const blob = await response.blob();
                this.downloadFile(blob, `table_${Date.now()}.xlsx`);
                uiController.updateStatus('Excel 파일이 다운로드되었습니다.');
            } else {
                throw new Error('서버 오류');
            }
        } catch (error) {
            console.error('Error:', error);
            uiController.updateStatus('Excel 파일 생성 실패. 서버가 실행 중인지 확인하세요.');
            alert('서버 연결 실패. Spring Boot 서버가 실행 중인지 확인하세요.');
        }
    },
    
    async exportToPdf() {
        uiController.updateStatus('PDF 파일 생성 중...');
        
        const data = {
            imageData: elements.canvas.toDataURL('image/png'),
            rows: state.table.rows,
            cols: state.table.cols,
            cells: state.table.cells.map(cell => ({
                row: cell.row,
                col: cell.col,
                text: cell.text
            }))
        };
        
        try {
            const response = await fetch(`${CONSTANTS.API.BASE_URL}/export/pdf`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                const blob = await response.blob();
                this.downloadFile(blob, `table_${Date.now()}.pdf`);
                uiController.updateStatus('PDF 파일이 다운로드되었습니다.');
            } else {
                throw new Error('서버 오류');
            }
        } catch (error) {
            console.error('Error:', error);
            uiController.updateStatus('PDF 파일 생성 실패. 서버가 실행 중인지 확인하세요.');
            alert('서버 연결 실패. Spring Boot 서버가 실행 중인지 확인하세요.');
        }
    },
    
    downloadFile(blob, filename) {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    }
};

// ============================================================================
// 초기화 및 이벤트 리스너 등록
// ============================================================================
function initialize() {
    // Canvas 초기화
    renderer.clear();
    uiController.updateStatus('준비 완료');
    
    // Canvas 이벤트
    elements.canvas.addEventListener('mousedown', e => eventHandlers.mouseDown(e));
    elements.canvas.addEventListener('mousemove', e => eventHandlers.mouseMove(e));
    elements.canvas.addEventListener('mouseup', e => eventHandlers.mouseUp(e));
    elements.canvas.addEventListener('mouseout', () => eventHandlers.mouseOut());
    
    // 버튼 이벤트
    elements.buttons.clearCanvas.addEventListener('click', () => {
        state.table = { rows: 0, cols: 0, cells: [], x: 0, y: 0, width: 0, height: 0, rowHeights: [], colWidths: [] };
        state.drawing.texts = [];
        state.drawing.paths = [];
        state.drawing.currentPath = null;
        state.tableControl.isFocused = false;
        state.line.selected = null;
        state.line.thicknesses = { rows: {}, cols: {} };
        state.line.colors = { rows: {}, cols: {} };
        state.cell.selected = [];
        state.cell.merged = [];
        uiController.updateSelectedLineUI();
        uiController.updateCellButtons();
        renderer.clear();
        uiController.updateStatus('준비 완료');
    });
    
    elements.buttons.exportExcel.addEventListener('click', () => api.exportToExcel());
    elements.buttons.exportPdf.addEventListener('click', () => api.exportToPdf());
    
    // 셀 병합/분할 버튼 이벤트
    if (elements.buttons.mergeCells) {
        elements.buttons.mergeCells.addEventListener('click', () => cellManager.mergeCells());
    }
    
    if (elements.buttons.splitCells) {
        elements.buttons.splitCells.addEventListener('click', () => cellManager.splitCells());
    }
    
    // 초기 버튼 상태 업데이트
    uiController.updateCellButtons();
    
    // 모드 전환
    elements.buttons.createTableMode.addEventListener('click', function() {
        state.currentMode = MODES.CREATE_TABLE;
        uiController.updateActiveButton(this);
        uiController.updateStatus('드래그하여 표를 그리세요');
    });
    
    elements.buttons.textMode.addEventListener('click', function() {
        state.currentMode = MODES.TEXT;
        uiController.updateActiveButton(this);
        uiController.updateStatus('텍스트 모드');
    });
    
    elements.buttons.drawMode.addEventListener('click', function() {
        state.currentMode = MODES.DRAW;
        uiController.updateActiveButton(this);
        uiController.updateStatus('그리기 모드');
    });
    
    elements.buttons.eraseMode.addEventListener('click', function() {
        state.currentMode = MODES.ERASE;
        uiController.updateActiveButton(this);
        uiController.updateStatus('지우개 모드');
    });
    
    // 설정 변경
    elements.inputs.lineWidth.addEventListener('input', e => {
        state.settings.lineWidth = parseInt(e.target.value);
    });
    
    elements.inputs.color.addEventListener('input', e => {
        state.settings.color = e.target.value;
    });
    
    elements.inputs.fontSize.addEventListener('input', e => {
        state.settings.fontSize = parseInt(e.target.value);
    });
    
    elements.inputs.selectedLineWidth.addEventListener('input', e => {
        const thickness = parseInt(e.target.value);
        elements.displays.selectedLineValue.textContent = thickness;
        
        if (state.line.selected) {
            const key = state.line.selected.type === 'row' ? 'rows' : 'cols';
            state.line.thicknesses[key][state.line.selected.index] = thickness;
            renderer.redraw();
        }
    });
    
    elements.inputs.selectedLineColor.addEventListener('input', e => {
        if (state.line.selected) {
            const key = state.line.selected.type === 'row' ? 'rows' : 'cols';
            state.line.colors[key][state.line.selected.index] = e.target.value;
            renderer.redraw();
        }
    });
}

// 앱 시작
initialize();

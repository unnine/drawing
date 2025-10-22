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
    NONE: 'none',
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
    contextMenu: {
        menu: document.getElementById('contextMenu'),
        ctxLineWidth: document.getElementById('ctxLineWidth'),
        ctxLineColor: document.getElementById('ctxLineColor'),
        ctxMergeCells: document.getElementById('ctxMergeCells'),
        ctxSplitCells: document.getElementById('ctxSplitCells'),
        ctxCreateTable: document.getElementById('ctxCreateTable'),
        lineStyleMenu: document.getElementById('lineStyleMenu'),
        cellMenu: document.getElementById('cellMenu')
    },
    popup: {
        overlay: document.getElementById('tablePopup'),
        rows: document.getElementById('popupRows'),
        cols: document.getElementById('popupCols'),
        confirm: document.getElementById('popupConfirm'),
        cancel: document.getElementById('popupCancel')
    },
    cellFormatPopup: {
        overlay: document.getElementById('cellFormatPopup'),
        paddingTop: document.getElementById('paddingTop'),
        paddingRight: document.getElementById('paddingRight'),
        paddingBottom: document.getElementById('paddingBottom'),
        paddingLeft: document.getElementById('paddingLeft'),
        confirm: document.getElementById('cellFormatConfirm'),
        cancel: document.getElementById('cellFormatCancel')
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
    currentMode: MODES.NONE,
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
        fontSize: CONSTANTS.DRAWING.DEFAULT_FONT_SIZE,
        eraserSize: 30  // 기본 지우개 크기 (3배)
    },
    
    // 셀 편집 상태
    cellEdit: {
        isEditing: false,
        row: null,
        col: null,
        text: '',
        cursorPosition: 0,
        cursorVisible: true,
        cursorInterval: null
    },
    
    // 셀 서식
    cellFormat: {
        paddingTop: 5,
        paddingRight: 5,
        paddingBottom: 5,
        paddingLeft: 5,
        horizontalAlign: 'left',  // left, center, right
        verticalAlign: 'top'      // top, middle, bottom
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
    getLineStyle(type, index, isHovered, isSelected, forExport = false) {
        const key = type === 'row' ? 'rows' : 'cols';
        const customThickness = state.line.thicknesses[key][index];
        const customColor = state.line.colors[key][index];
        const thickness = customThickness ?? state.settings.lineWidth;
        const color = customColor ?? state.settings.color;
        
        // 두께가 0일 때
        if (thickness === 0) {
            if (forExport) {
                // 출력 시에는 완전히 투명하게
                return { color: 'transparent', thickness: 0.1, isDashed: false };
            } else {
                // 작업 중에는 흐린 회색 점선으로 표시
                return { color: '#cccccc', thickness: 1, isDashed: true };
            }
        }
        
        if (isSelected) {
            return { color: CONSTANTS.COLORS.PRIMARY, thickness: thickness + 3, isDashed: false };
        } else if (isHovered) {
            return { color: CONSTANTS.COLORS.PRIMARY, thickness: thickness + 2, isDashed: false };
        } else {
            return { color, thickness, isDashed: false };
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
    redraw(forExport = false) {
        this.clear();
        this.drawPaths();
        this.drawTable(forExport);
        this.drawTexts();
        if (!forExport) {
            this.drawEditingCell();
        }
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
    drawTable(forExport = false) {
        if (state.table.width === 0) return;
        
        const { x, y, width, height, rows, cols, colWidths, rowHeights } = state.table;
        
        // 세로선 (병합된 셀 내부 경계는 제외)
        let currentX = x;
        for (let i = 0; i <= cols; i++) {
            const isHovered = !forExport && state.line.hovered?.type === 'col' && state.line.hovered.index === i;
            const isSelected = !forExport && state.line.selected?.type === 'col' && state.line.selected.index === i;
            const style = utils.getLineStyle('col', i, isHovered, isSelected, forExport);
            
            ctx.strokeStyle = style.color;
            ctx.lineWidth = style.thickness;
            ctx.setLineDash(style.isDashed ? [5, 5] : []); // 점선 패턴 설정
            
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
        ctx.setLineDash([]); // 점선 패턴 초기화
        
        // 가로선 (병합된 셀 내부 경계는 제외)
        let currentY = y;
        for (let i = 0; i <= rows; i++) {
            const isHovered = !forExport && state.line.hovered?.type === 'row' && state.line.hovered.index === i;
            const isSelected = !forExport && state.line.selected?.type === 'row' && state.line.selected.index === i;
            const style = utils.getLineStyle('row', i, isHovered, isSelected, forExport);
            
            ctx.strokeStyle = style.color;
            ctx.lineWidth = style.thickness;
            ctx.setLineDash(style.isDashed ? [5, 5] : []); // 점선 패턴 설정
            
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
        ctx.setLineDash([]); // 점선 패턴 초기화
        
        // 출력 시에는 하이라이트와 핸들을 그리지 않음
        if (!forExport) {
            // 선택된 셀 하이라이트
            this.drawSelectedCells();
            
            // 병합된 셀 하이라이트
            this.drawMergedCells();
            
            // 리사이징 핸들 (포커스 시)
            if (state.tableControl.isFocused) {
                this.drawResizeHandles();
            }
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
            // 편집 중인 셀은 건너뛰기
            if (state.cellEdit.isEditing && 
                item.cellRow === state.cellEdit.row && 
                item.cellCol === state.cellEdit.col) {
                return;
            }
            
            ctx.font = `${item.fontSize}px Arial`;
            ctx.fillStyle = item.color;
            
            const lines = item.text.split('\n');
            const lineHeight = item.fontSize * 1.4;
            
            // 테이블 내부 텍스트는 정렬 적용
            if (item.isInTable) {
                // 셀 정보 가져오기
                let cell = state.table.cells.find(c => c.row === item.cellRow && c.col === item.cellCol);
                if (!cell) {
                    return;
                }
                
                // 병합된 셀인 경우 전체 영역 계산
                const mergedGroup = cellManager.getMergedGroup(item.cellRow, item.cellCol);
                let cellX = cell.x;
                let cellY = cell.y;
                let cellWidth = cell.width;
                let cellHeight = cell.height;
                
                if (mergedGroup) {
                    const startCell = state.table.cells.find(c => 
                        c.row === mergedGroup.startRow && c.col === mergedGroup.startCol
                    );
                    const endCell = state.table.cells.find(c => 
                        c.row === mergedGroup.endRow && c.col === mergedGroup.endCol
                    );
                    if (startCell && endCell) {
                        cellX = startCell.x;
                        cellY = startCell.y;
                        cellWidth = (endCell.x + endCell.width) - startCell.x;
                        cellHeight = (endCell.y + endCell.height) - startCell.y;
                    }
                }
                
                // 패딩 적용
                const padding = state.cellFormat;
                const contentX = cellX + padding.paddingLeft;
                const contentY = cellY + padding.paddingTop;
                const contentWidth = cellWidth - padding.paddingLeft - padding.paddingRight;
                const contentHeight = cellHeight - padding.paddingTop - padding.paddingBottom;
                
                // 가로 정렬 설정
                if (padding.horizontalAlign === 'left') {
                    ctx.textAlign = 'left';
                } else if (padding.horizontalAlign === 'center') {
                    ctx.textAlign = 'center';
                } else if (padding.horizontalAlign === 'right') {
                    ctx.textAlign = 'right';
                }
                
                // 세로 정렬 설정
                let textX, textY;
                const totalTextHeight = lines.length * lineHeight;
                
                // 가로 정렬에 따른 X 위치
                if (padding.horizontalAlign === 'left') {
                    textX = contentX;
                } else if (padding.horizontalAlign === 'center') {
                    textX = contentX + contentWidth / 2;
                } else { // right
                    textX = contentX + contentWidth;
                }
                
                // 세로 정렬에 따른 Y 위치 (첫 줄 기준)
                if (padding.verticalAlign === 'top') {
                    textY = contentY + lineHeight * 0.8; // 상단 기준
                } else if (padding.verticalAlign === 'middle') {
                    textY = contentY + (contentHeight - totalTextHeight) / 2 + lineHeight * 0.8;
                } else { // bottom
                    textY = contentY + contentHeight - totalTextHeight + lineHeight * 0.8;
                }
                
                // 각 줄 그리기
                lines.forEach((line, index) => {
                    ctx.fillText(line, textX, textY + index * lineHeight);
                });
                
                // 기본값으로 복원
                ctx.textAlign = 'left';
            } else {
                // 일반 텍스트 (테이블 외부)
                lines.forEach((line, index) => {
                    ctx.fillText(line, item.x, item.y + index * lineHeight);
                });
            }
        });
    },
    
    // 편집 중인 셀 그리기
    drawEditingCell() {
        if (!state.cellEdit.isEditing) return;
        
        const cell = state.table.cells.find(c => 
            c.row === state.cellEdit.row && c.col === state.cellEdit.col
        );
        if (!cell) return;
        
        // 병합된 셀인 경우 전체 영역 계산
        const mergedGroup = cellManager.getMergedGroup(state.cellEdit.row, state.cellEdit.col);
        let cellX, cellY, cellWidth, cellHeight;
        
        if (mergedGroup) {
            const startCell = state.table.cells.find(c => 
                c.row === mergedGroup.startRow && c.col === mergedGroup.startCol
            );
            const endCell = state.table.cells.find(c => 
                c.row === mergedGroup.endRow && c.col === mergedGroup.endCol
            );
            
            if (startCell && endCell) {
                cellX = startCell.x;
                cellY = startCell.y;
                cellWidth = (endCell.x + endCell.width) - startCell.x;
                cellHeight = (endCell.y + endCell.height) - startCell.y;
            }
        } else {
            cellX = cell.x;
            cellY = cell.y;
            cellWidth = cell.width;
            cellHeight = cell.height;
        }
        
        // 셀 하이라이트
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.fillRect(cellX, cellY, cellWidth, cellHeight);
        
        ctx.strokeStyle = CONSTANTS.COLORS.PRIMARY;
        ctx.lineWidth = 2;
        ctx.strokeRect(cellX, cellY, cellWidth, cellHeight);
        
        // 텍스트 그리기
        const padding = state.cellFormat;
        const textX = cellX + padding.paddingLeft;
        const textY = cellY + padding.paddingTop + state.settings.fontSize;
        
        ctx.font = `${state.settings.fontSize}px Arial`;
        ctx.fillStyle = state.settings.color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        
        const lines = state.cellEdit.text.split('\n');
        const lineHeight = state.settings.fontSize * 1.4;
        
        lines.forEach((line, index) => {
            ctx.fillText(line, textX, textY + index * lineHeight);
        });
        
        // 커서 그리기
        if (state.cellEdit.cursorVisible) {
            // 커서 위치까지의 텍스트 길이 계산
            const textBeforeCursor = state.cellEdit.text.substring(0, state.cellEdit.cursorPosition);
            const lastNewlineIndex = textBeforeCursor.lastIndexOf('\n');
            
            let currentLine = 0;
            let textInCurrentLine = textBeforeCursor;
            
            if (lastNewlineIndex !== -1) {
                currentLine = textBeforeCursor.split('\n').length - 1;
                textInCurrentLine = textBeforeCursor.substring(lastNewlineIndex + 1);
            }
            
            const cursorX = textX + ctx.measureText(textInCurrentLine).width;
            const cursorY = textY + currentLine * lineHeight - state.settings.fontSize;
            
            ctx.strokeStyle = state.settings.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cursorX, cursorY);
            ctx.lineTo(cursorX, cursorY + state.settings.fontSize + 2);
            ctx.stroke();
        }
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
        const rows = state.table.rows;
        const cols = state.table.cols;
        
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
// 셀 편집 관리
// ============================================================================
const cellEditManager = {
    startEdit(row, col) {
        // 이미 편집 중이면 완료 처리
        if (state.cellEdit.isEditing) {
            this.finishEdit();
        }
        
        const cell = state.table.cells.find(c => c.row === row && c.col === col);
        if (!cell) return;
        
        // 기존 텍스트 가져오기
        const existingText = cell.text || '';
        
        state.cellEdit.isEditing = true;
        state.cellEdit.row = row;
        state.cellEdit.col = col;
        state.cellEdit.text = existingText;
        state.cellEdit.cursorPosition = existingText.length;
        state.cellEdit.cursorVisible = true;
        
        // 커서 깜박임 시작
        if (state.cellEdit.cursorInterval) {
            clearInterval(state.cellEdit.cursorInterval);
        }
        state.cellEdit.cursorInterval = setInterval(() => {
            state.cellEdit.cursorVisible = !state.cellEdit.cursorVisible;
            renderer.redraw();
        }, 500);
        
        renderer.redraw();
    },
    
    finishEdit() {
        if (!state.cellEdit.isEditing) return;
        
        // 커서 깜박임 중지
        if (state.cellEdit.cursorInterval) {
            clearInterval(state.cellEdit.cursorInterval);
            state.cellEdit.cursorInterval = null;
        }
        
        const text = state.cellEdit.text;
        const row = state.cellEdit.row;
        const col = state.cellEdit.col;
        
        const cell = state.table.cells.find(c => c.row === row && c.col === col);
        if (cell) {
            cell.text = text;
            
            // 기존 텍스트 제거 (같은 셀에 있던 것)
            state.drawing.texts = state.drawing.texts.filter(t => 
                !(t.cellRow === row && t.cellCol === col)
            );
            
            // 텍스트가 있으면 추가
            if (text) {
                const mergedGroup = cellManager.getMergedGroup(row, col);
                let textX, textY;
                
                if (mergedGroup) {
                    // 병합된 셀: 중앙 위치
                    const startCell = state.table.cells.find(c => 
                        c.row === mergedGroup.startRow && c.col === mergedGroup.startCol
                    );
                    const endCell = state.table.cells.find(c => 
                        c.row === mergedGroup.endRow && c.col === mergedGroup.endCol
                    );
                    
                    if (startCell && endCell) {
                        const mergedWidth = (endCell.x + endCell.width) - startCell.x;
                        const mergedHeight = (endCell.y + endCell.height) - startCell.y;
                        textX = startCell.x + mergedWidth / 2;
                        textY = startCell.y + mergedHeight / 2 + state.settings.fontSize / 3;
                    }
                } else {
                    // 일반 셀: 좌측 상단 (패딩 적용)
                    textX = cell.x + state.cellFormat.paddingLeft;
                    textY = cell.y + state.cellFormat.paddingTop + state.settings.fontSize;
                }
                
                if (textX !== undefined) {
                    state.drawing.texts.push({
                        x: textX,
                        y: textY,
                        text,
                        fontSize: state.settings.fontSize,
                        color: state.settings.color,
                        isInTable: true,
                        cellRow: row,
                        cellCol: col
                    });
                }
            }
        }
        
        state.cellEdit.isEditing = false;
        state.cellEdit.row = null;
        state.cellEdit.col = null;
        state.cellEdit.text = '';
        state.cellEdit.cursorPosition = 0;
        
        renderer.redraw();
    },
    
    cancelEdit() {
        if (!state.cellEdit.isEditing) return;
        
        // 커서 깜박임 중지
        if (state.cellEdit.cursorInterval) {
            clearInterval(state.cellEdit.cursorInterval);
            state.cellEdit.cursorInterval = null;
        }
        
        state.cellEdit.isEditing = false;
        state.cellEdit.row = null;
        state.cellEdit.col = null;
        state.cellEdit.text = '';
        state.cellEdit.cursorPosition = 0;
        
        renderer.redraw();
    },
    
    handleKeyInput(e) {
        if (!state.cellEdit.isEditing) return;
        
        const key = e.key;
        
        if (key === 'Escape') {
            this.cancelEdit();
            return;
        }
        
        if (key === 'Enter') {
            if (e.shiftKey) {
                // Shift+Enter: 줄바꿈
                const before = state.cellEdit.text.substring(0, state.cellEdit.cursorPosition);
                const after = state.cellEdit.text.substring(state.cellEdit.cursorPosition);
                state.cellEdit.text = before + '\n' + after;
                state.cellEdit.cursorPosition++;
            } else {
                // Enter: 완료
                this.finishEdit();
                return;
            }
        } else if (key === 'Backspace') {
            if (state.cellEdit.cursorPosition > 0) {
                const before = state.cellEdit.text.substring(0, state.cellEdit.cursorPosition - 1);
                const after = state.cellEdit.text.substring(state.cellEdit.cursorPosition);
                state.cellEdit.text = before + after;
                state.cellEdit.cursorPosition--;
            }
        } else if (key === 'Delete') {
            const before = state.cellEdit.text.substring(0, state.cellEdit.cursorPosition);
            const after = state.cellEdit.text.substring(state.cellEdit.cursorPosition + 1);
            state.cellEdit.text = before + after;
        } else if (key === 'ArrowLeft') {
            if (state.cellEdit.cursorPosition > 0) {
                state.cellEdit.cursorPosition--;
            }
        } else if (key === 'ArrowRight') {
            if (state.cellEdit.cursorPosition < state.cellEdit.text.length) {
                state.cellEdit.cursorPosition++;
            }
        } else if (key === 'Home') {
            state.cellEdit.cursorPosition = 0;
        } else if (key === 'End') {
            state.cellEdit.cursorPosition = state.cellEdit.text.length;
        } else if (key.length === 1 && !e.ctrlKey && !e.metaKey) {
            // 일반 문자 입력
            const before = state.cellEdit.text.substring(0, state.cellEdit.cursorPosition);
            const after = state.cellEdit.text.substring(state.cellEdit.cursorPosition);
            state.cellEdit.text = before + key + after;
            state.cellEdit.cursorPosition++;
        }
        
        state.cellEdit.cursorVisible = true;
        renderer.redraw();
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
        const lineWidth = state.currentMode === MODES.ERASE 
            ? state.settings.eraserSize 
            : state.settings.lineWidth;
            
        state.drawing.currentPath = {
            points: [{ x, y }],
            color: state.settings.color,
            lineWidth: lineWidth,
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
            // 셀 선택 해제 (경계선 선택과 상호 배타적)
            if (state.cell.selected.length > 0) {
                cellManager.clearSelection();
            }
            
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
            
            // Shift 키 + 클릭: 셀 선택 (경계선이 아닐 때만)
            if (e.shiftKey) {
                // 경계선인지 먼저 확인
                const tableLine = tableManager.getTableLine(x, y);
                if (!tableLine) {
                    // 경계선 선택 해제 (셀 선택과 상호 배타적)
                    if (state.line.selected) {
                        state.line.selected = null;
                        uiController.updateSelectedLineUI();
                    }
                    
                    // 경계선이 아니면 셀 선택
                    const cell = tableManager.findCell(x, y);
                    if (cell) {
                        // 이미 선택된 셀이 있으면 다중 선택 모드
                        const isMultiSelect = state.cell.selected.length > 0;
                        cellManager.selectCell(cell.row, cell.col, isMultiSelect);
                        uiController.updateStatus(`셀 선택: (${cell.row}, ${cell.col}) - ${state.cell.selected.length}개 선택됨`);
                    }
                    return;
                }
            }
            
            // 표 이동 (TEXT 모드가 아니고, Shift 키 없을 때)
            if (state.currentMode !== MODES.TEXT && state.tableControl.isFocused && !e.shiftKey) {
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
            
            // 셀 편집 중이면 완료
            if (state.cellEdit.isEditing) {
                cellEditManager.finishEdit();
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
        } else if ((state.currentMode === MODES.DRAW || state.currentMode === MODES.ERASE) && !tableManager.isInside(x, y)) {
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
        if (state.isDrawing && (state.currentMode === MODES.DRAW || state.currentMode === MODES.ERASE)) {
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
    
    doubleClick(e) {
        const rect = elements.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        // 표 내부 더블클릭: 셀 편집
        if (tableManager.isInside(x, y)) {
            const cell = tableManager.findCell(x, y);
            if (cell) {
                cellEditManager.startEdit(cell.row, cell.col);
            }
        }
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
        
        ctx.lineCap = 'round';
        
        if (state.currentMode === MODES.DRAW) {
            ctx.lineWidth = state.settings.lineWidth;
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = state.settings.color;
        } else if (state.currentMode === MODES.ERASE) {
            ctx.lineWidth = state.settings.eraserSize;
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
            
            // 표 생성 완료 후 기본 모드로 전환
            state.currentMode = MODES.NONE;
            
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
        // 더 이상 우측 패널이 없으므로 아무것도 하지 않음
    },
    
    updateContextMenuActiveMode() {
        // 컨텍스트 메뉴에서 현재 모드 표시
        document.querySelectorAll('#ctxTextMode, #ctxDrawMode, #eraserMenu').forEach(item => {
            item.classList.remove('active');
        });
        
        // 지우개 서브메뉴 아이템들도 초기화
        document.querySelectorAll('[id^="eraser"]').forEach(item => {
            item.classList.remove('active');
        });
        
        const modeMap = {
            [MODES.TEXT]: 'ctxTextMode',
            [MODES.DRAW]: 'ctxDrawMode',
            [MODES.ERASE]: 'eraserMenu'
        };
        
        const activeId = modeMap[state.currentMode];
        if (activeId) {
            const activeItem = document.getElementById(activeId);
            if (activeItem) activeItem.classList.add('active');
            
            // 지우개 모드면 현재 크기도 표시
            if (state.currentMode === MODES.ERASE) {
                document.querySelectorAll('[id^="eraser"]').forEach(item => {
                    const size = parseInt(item.dataset.size);
                    if (size === state.settings.eraserSize) {
                        item.classList.add('active');
                    }
                });
            }
        }
    },
    
    updateCellButtons() {
        // 더 이상 버튼이 없으므로 아무것도 하지 않음
    }
};

// ============================================================================
// 컨텍스트 메뉴 관리
// ============================================================================
const contextMenuManager = {
    lastClickPosition: { x: 0, y: 0 },
    
    show(x, y) {
        this.lastClickPosition = { x, y };
        const menu = elements.contextMenu.menu;
        
        // 메뉴 위치 설정
        menu.style.left = `${x}px`;
        menu.style.top = `${y}px`;
        menu.style.display = 'block';
        
        // 메뉴 항목 활성화/비활성화 업데이트
        this.updateMenuItems();
        
        // 화면 밖으로 나가지 않도록 조정
        const rect = menu.getBoundingClientRect();
        if (rect.right > window.innerWidth) {
            menu.style.left = `${window.innerWidth - rect.width - 10}px`;
        }
        if (rect.bottom > window.innerHeight) {
            menu.style.top = `${window.innerHeight - rect.height - 10}px`;
        }
    },
    
    hide() {
        elements.contextMenu.menu.style.display = 'none';
    },
    
    updateMenuItems() {
        // 선 스타일 메뉴 업데이트
        if (state.line.selected) {
            elements.contextMenu.lineStyleMenu.classList.remove('disabled');
            const key = state.line.selected.type === 'row' ? 'rows' : 'cols';
            const thickness = state.line.thicknesses[key][state.line.selected.index] ?? state.settings.lineWidth;
            const color = state.line.colors[key][state.line.selected.index] ?? state.settings.color;
            
            elements.contextMenu.ctxLineWidth.value = thickness;
            elements.contextMenu.ctxLineColor.value = color;
        } else {
            elements.contextMenu.lineStyleMenu.classList.add('disabled');
        }
        
        // 셀 메뉴 업데이트
        const canMerge = cellManager.canMergeCells();
        const hasMergedSelected = state.cell.selected.some(selected => 
            cellManager.isCellMerged(selected.row, selected.col)
        );
        const hasCellSelected = state.cell.selected.length > 0;
        
        if (hasCellSelected || canMerge || hasMergedSelected) {
            elements.contextMenu.cellMenu.classList.remove('disabled');
            elements.contextMenu.cellMenu.classList.add('active');
            
            if (canMerge) {
                elements.contextMenu.ctxMergeCells.classList.remove('disabled');
            } else {
                elements.contextMenu.ctxMergeCells.classList.add('disabled');
            }
            
            if (hasMergedSelected) {
                elements.contextMenu.ctxSplitCells.classList.remove('disabled');
            } else {
                elements.contextMenu.ctxSplitCells.classList.add('disabled');
            }
        } else {
            elements.contextMenu.cellMenu.classList.remove('active');
            elements.contextMenu.cellMenu.classList.add('disabled');
        }
    },
    
    showTablePopup() {
        elements.popup.overlay.style.display = 'flex';
        elements.popup.rows.value = 3;
        elements.popup.cols.value = 3;
        elements.popup.rows.focus();
    },
    
    hideTablePopup() {
        elements.popup.overlay.style.display = 'none';
    },
    
    createTableFromPopup() {
        const rows = parseInt(elements.popup.rows.value);
        const cols = parseInt(elements.popup.cols.value);
        
        if (rows > 0 && cols > 0) {
            // state에 행/열 수 저장
            state.table.rows = rows;
            state.table.cols = cols;
            
            // 표 생성 모드로 전환
            state.currentMode = MODES.CREATE_TABLE;
            
            this.hideTablePopup();
            uiController.updateStatus('드래그하여 표를 그리세요');
        }
    },
    
    showCellFormatPopup() {
        // 이전 값 저장 (취소 시 복원용)
        this._previousCellFormat = {
            paddingTop: state.cellFormat.paddingTop,
            paddingRight: state.cellFormat.paddingRight,
            paddingBottom: state.cellFormat.paddingBottom,
            paddingLeft: state.cellFormat.paddingLeft,
            horizontalAlign: state.cellFormat.horizontalAlign,
            verticalAlign: state.cellFormat.verticalAlign
        };
        
        elements.cellFormatPopup.overlay.style.display = 'flex';
        elements.cellFormatPopup.paddingTop.value = state.cellFormat.paddingTop;
        elements.cellFormatPopup.paddingRight.value = state.cellFormat.paddingRight;
        elements.cellFormatPopup.paddingBottom.value = state.cellFormat.paddingBottom;
        elements.cellFormatPopup.paddingLeft.value = state.cellFormat.paddingLeft;
        
        // 정렬 라디오 버튼 설정
        document.querySelector(`input[name="horizontalAlign"][value="${state.cellFormat.horizontalAlign}"]`).checked = true;
        document.querySelector(`input[name="verticalAlign"][value="${state.cellFormat.verticalAlign}"]`).checked = true;
        
        elements.cellFormatPopup.paddingTop.focus();
    },
    
    hideCellFormatPopup() {
        elements.cellFormatPopup.overlay.style.display = 'none';
        delete this._previousCellFormat;
    },
    
    cancelCellFormat() {
        // 이전 값으로 복원
        if (this._previousCellFormat) {
            state.cellFormat = { ...this._previousCellFormat };
            renderer.redraw();
        }
        this.hideCellFormatPopup();
    },
    
    updateCellFormatRealtime() {
        // 실시간 적용
        state.cellFormat.paddingTop = parseInt(elements.cellFormatPopup.paddingTop.value) || 0;
        state.cellFormat.paddingRight = parseInt(elements.cellFormatPopup.paddingRight.value) || 0;
        state.cellFormat.paddingBottom = parseInt(elements.cellFormatPopup.paddingBottom.value) || 0;
        state.cellFormat.paddingLeft = parseInt(elements.cellFormatPopup.paddingLeft.value) || 0;
        
        // 정렬 옵션 적용
        const horizontalAlignInput = document.querySelector('input[name="horizontalAlign"]:checked');
        const verticalAlignInput = document.querySelector('input[name="verticalAlign"]:checked');
        
        if (horizontalAlignInput) {
            state.cellFormat.horizontalAlign = horizontalAlignInput.value;
        }
        if (verticalAlignInput) {
            state.cellFormat.verticalAlign = verticalAlignInput.value;
        }
        
        renderer.redraw();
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
            rowHeights: state.table.rowHeights,
            colWidths: state.table.colWidths,
            cells: state.table.cells.map(cell => ({
                row: cell.row,
                col: cell.col,
                text: cell.text
            })),
            merged: state.cell.merged,
            lineThicknesses: {
                rows: state.line.thicknesses.rows,
                cols: state.line.thicknesses.cols
            },
            lineColors: {
                rows: state.line.colors.rows,
                cols: state.line.colors.cols
            }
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
    
    // 출력용 이미지 생성 (두께 0인 선은 투명하게)
    generateExportImage() {
        // 임시 캔버스 생성
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = elements.canvas.width;
        tempCanvas.height = elements.canvas.height;
        const tempCtx = tempCanvas.getContext('2d');
        
        // 배경 그리기
        tempCtx.fillStyle = 'white';
        tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
        
        // 기존 ctx를 임시로 저장하고 tempCtx로 교체
        const originalCtx = window.ctx;
        window.ctx = tempCtx;
        
        // forExport = true로 렌더링
        renderer.redraw(true);
        
        // 원래 ctx로 복원
        window.ctx = originalCtx;
        
        // 이미지 데이터 반환
        return tempCanvas.toDataURL('image/png');
    },
    
    async exportToPdf() {
        uiController.updateStatus('PDF 파일 생성 중...');
        
        // 출력용 이미지 데이터 생성 (두께 0인 선은 투명하게)
        const exportImageData = this.generateExportImage();
        
        const data = {
            imageData: exportImageData,
            rows: state.table.rows,
            cols: state.table.cols,
            rowHeights: state.table.rowHeights,
            colWidths: state.table.colWidths,
            cells: state.table.cells.map(cell => ({
                row: cell.row,
                col: cell.col,
                text: cell.text
            })),
            merged: state.cell.merged,
            lineThicknesses: {
                rows: state.line.thicknesses.rows,
                cols: state.line.thicknesses.cols
            },
            lineColors: {
                rows: state.line.colors.rows,
                cols: state.line.colors.cols
            }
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
    elements.canvas.addEventListener('dblclick', e => eventHandlers.doubleClick(e));
    
    // 키보드 이벤트 (셀 편집용)
    document.addEventListener('keydown', e => {
        if (state.cellEdit.isEditing) {
            e.preventDefault();
            cellEditManager.handleKeyInput(e);
        }
    });
    
    // 우클릭 컨텍스트 메뉴
    elements.canvas.addEventListener('contextmenu', e => {
        e.preventDefault();
        contextMenuManager.show(e.clientX, e.clientY);
    });
    
    // 컨텍스트 메뉴 외부 클릭 시 숨기기
    document.addEventListener('click', (e) => {
        // 컨텍스트 메뉴 내부를 클릭한 경우는 숨기지 않음
        if (elements.contextMenu.menu.contains(e.target)) {
            return;
        }
        contextMenuManager.hide();
    });
    
    // 컨텍스트 메뉴 항목 클릭 이벤트
    elements.contextMenu.ctxMergeCells.addEventListener('click', () => {
        cellManager.mergeCells();
        contextMenuManager.hide();
    });
    
    elements.contextMenu.ctxSplitCells.addEventListener('click', () => {
        cellManager.splitCells();
        contextMenuManager.hide();
    });
    
    elements.contextMenu.ctxCreateTable.addEventListener('click', () => {
        contextMenuManager.hide();
        contextMenuManager.showTablePopup();
    });
    
    // 텍스트 모드
    document.getElementById('ctxTextMode').addEventListener('click', () => {
        if (state.currentMode === MODES.TEXT) {
            state.currentMode = MODES.NONE;
            uiController.updateStatus('기본 모드');
        } else {
            state.currentMode = MODES.TEXT;
            uiController.updateStatus('텍스트 모드');
        }
        uiController.updateContextMenuActiveMode();
        contextMenuManager.hide();
    });
    
    // 그리기 모드
    document.getElementById('ctxDrawMode').addEventListener('click', () => {
        if (state.currentMode === MODES.DRAW) {
            state.currentMode = MODES.NONE;
            uiController.updateStatus('기본 모드');
        } else {
            state.currentMode = MODES.DRAW;
            uiController.updateStatus('그리기 모드');
        }
        uiController.updateContextMenuActiveMode();
        contextMenuManager.hide();
    });
    
    // 지우개 크기 선택
    document.querySelectorAll('[id^="eraser"]').forEach(item => {
        item.addEventListener('click', (e) => {
            const size = parseInt(e.currentTarget.dataset.size);
            
            // 이미 지우개 모드이고 같은 크기면 토글
            if (state.currentMode === MODES.ERASE && state.settings.eraserSize === size) {
                state.currentMode = MODES.NONE;
                uiController.updateStatus('기본 모드');
            } else {
                state.settings.eraserSize = size;
                state.currentMode = MODES.ERASE;
                uiController.updateStatus(`지우개 모드 (크기: ${size}px)`);
            }
            uiController.updateContextMenuActiveMode();
            contextMenuManager.hide();
        });
    });
    
    // 컨텍스트 메뉴의 선 스타일 조절
    elements.contextMenu.ctxLineWidth.addEventListener('input', e => {
        const thickness = parseInt(e.target.value) || 0;
        
        if (state.line.selected) {
            const key = state.line.selected.type === 'row' ? 'rows' : 'cols';
            state.line.thicknesses[key][state.line.selected.index] = thickness;
            renderer.redraw();
        }
    });
    
    // 엔터 키로 포커스 해제 (이미 실시간 적용되므로)
    elements.contextMenu.ctxLineWidth.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
            e.target.blur();
        }
    });
    
    elements.contextMenu.ctxLineColor.addEventListener('input', e => {
        if (state.line.selected) {
            const key = state.line.selected.type === 'row' ? 'rows' : 'cols';
            state.line.colors[key][state.line.selected.index] = e.target.value;
            renderer.redraw();
        }
    });
    
    // 팝업 이벤트
    elements.popup.confirm.addEventListener('click', () => {
        contextMenuManager.createTableFromPopup();
    });
    
    elements.popup.cancel.addEventListener('click', () => {
        contextMenuManager.hideTablePopup();
    });
    
    elements.popup.overlay.addEventListener('click', e => {
        if (e.target === elements.popup.overlay) {
            contextMenuManager.hideTablePopup();
        }
    });
    
    // 표 생성 팝업 입력칸에서 엔터 키 처리
    [elements.popup.rows, elements.popup.cols].forEach(input => {
        input.addEventListener('keydown', e => {
            if (e.key === 'Enter') {
                contextMenuManager.createTableFromPopup();
            }
        });
    });
    
    // 셀 서식 팝업 이벤트
    elements.cellFormatPopup.confirm.addEventListener('click', () => {
        contextMenuManager.hideCellFormatPopup();
    });
    
    elements.cellFormatPopup.cancel.addEventListener('click', () => {
        contextMenuManager.cancelCellFormat();
    });
    
    elements.cellFormatPopup.overlay.addEventListener('click', e => {
        if (e.target === elements.cellFormatPopup.overlay) {
            contextMenuManager.cancelCellFormat();
        }
    });
    
    // 셀 서식 팝업 입력칸 실시간 적용
    [
        elements.cellFormatPopup.paddingTop,
        elements.cellFormatPopup.paddingRight,
        elements.cellFormatPopup.paddingBottom,
        elements.cellFormatPopup.paddingLeft
    ].forEach(input => {
        // 실시간 적용
        input.addEventListener('input', () => {
            contextMenuManager.updateCellFormatRealtime();
        });
        
        // 엔터 키로 팝업 닫기 (이미 실시간 적용되므로)
        input.addEventListener('keydown', e => {
            if (e.key === 'Enter') {
                contextMenuManager.hideCellFormatPopup();
            }
        });
    });
    
    // 정렬 라디오 버튼 실시간 적용
    document.querySelectorAll('input[name="horizontalAlign"], input[name="verticalAlign"]').forEach(radio => {
        radio.addEventListener('change', () => {
            contextMenuManager.updateCellFormatRealtime();
        });
    });
    
    // 셀 서식 컨텍스트 메뉴 아이템
    document.getElementById('ctxCellFormat').addEventListener('click', () => {
        contextMenuManager.hide();
        contextMenuManager.showCellFormatPopup();
    });
    
    // 컨텍스트 메뉴: 전체 지우기
    document.getElementById('ctxClearCanvas').addEventListener('click', () => {
        contextMenuManager.hide();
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
    
    // 컨텍스트 메뉴: Excel/PDF 저장
    document.getElementById('ctxExportExcel').addEventListener('click', () => {
        contextMenuManager.hide();
        api.exportToExcel();
    });
    
    document.getElementById('ctxExportPdf').addEventListener('click', () => {
        contextMenuManager.hide();
        api.exportToPdf();
    });
}

// 앱 시작
initialize();

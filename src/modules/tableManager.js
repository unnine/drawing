// ============================================================================
// 표 관리
// ============================================================================

import { state } from './state.js';
import { utils } from './utils.js';
import { CONSTANTS } from './constants.js';

export const tableManager = {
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
            // 이미 셀에 속한 텍스트는 cellRow/cellCol 유지 (절대 좌표 무시)
            if (textItem.isInTable && textItem.cellRow !== null && textItem.cellCol !== null) {
                // 해당 셀이 여전히 존재하는지 확인
                const cell = state.table.cells.find(c => c.row === textItem.cellRow && c.col === textItem.cellCol);
                if (cell) {
                    // 셀이 존재하면 연결 유지
                    return;
                }
                // 셀이 없으면 (표 크기가 줄어든 경우) isInTable을 false로
                textItem.isInTable = false;
                textItem.cellRow = null;
                textItem.cellCol = null;
            } else {
                // 새로운 텍스트이거나 표 외부 텍스트인 경우 위치 기반으로 판단
                const cell = this.findCell(textItem.x, textItem.y);
                textItem.isInTable = !!cell;
                textItem.cellRow = cell?.row ?? null;
                textItem.cellCol = cell?.col ?? null;
            }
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
    },

    // 표 완전 삭제 (메모리 누수 방지)
    destroyTable() {
        // 표 관련 상태 초기화
        state.table = {
            rows: 0,
            cols: 0,
            cells: [],
            x: 0,
            y: 0,
            width: 0,
            height: 0,
            rowHeights: [],
            colWidths: [],
        };

        // 표 컨트롤 상태 초기화
        state.tableControl = {
            isFocused: false,
            isMoving: false,
            isResizing: false,
            resizeHandle: null,
            startX: 0,
            startY: 0,
            moveStartX: 0,
            moveStartY: 0,
        };

        // 경계선 상태 초기화
        state.line = {
            isResizing: false,
            type: null,
            index: -1,
            startPos: 0,
            hovered: null,
            selected: null,
            thicknesses: { rows: {}, cols: {} },
            colors: { rows: {}, cols: {} },
            shiftReleasedDuringResize: false,
        };

        // 셀 관련 상태 초기화
        state.cell.selected = [];
        state.cell.merged = [];
        state.cell.labels = {};
        state.cell.formats = {};
        state.cell.dragSelection = {
            isActive: false,
            startCell: null,
            currentCell: null,
        };

        // 표 안의 텍스트 제거
        state.drawing.texts = state.drawing.texts.filter(t => !t.isInTable);

        // 표 안의 경로 제거 (isInTable이 true인 것들)
        state.drawing.paths = state.drawing.paths.filter(p => !p.isInTable);

        // 셀 편집 중이었다면 종료
        if (state.cellEdit.isEditing) {
            if (state.cellEdit.cursorInterval) {
                clearInterval(state.cellEdit.cursorInterval);
            }
            state.cellEdit.isEditing = false;
            state.cellEdit.row = null;
            state.cellEdit.col = null;
            state.cellEdit.text = '';
            state.cellEdit.cursorPosition = 0;
            state.cellEdit.cursorVisible = true;
            state.cellEdit.cursorInterval = null;
        }
    }
};


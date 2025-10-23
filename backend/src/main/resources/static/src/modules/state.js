// ============================================================================
// 상태 관리
// ============================================================================

import { MODES, CONSTANTS } from './constants.js';

export const state = {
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
        merged: [],        // 병합된 셀 그룹 [{cells: [{row, col}, ...], startRow, startCol, endRow, endCol}, ...]
        dragSelection: {   // 드래그 선택 상태
            isActive: false,
            startCell: null,  // {row, col}
            currentCell: null // {row, col}
        }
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


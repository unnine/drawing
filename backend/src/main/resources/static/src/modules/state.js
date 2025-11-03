import { MODES, CONSTANTS } from './constants.js';

export const state = {
    currentMode: MODES.NONE,
    isDrawing: false,
    
    table: {
        rows: 0,
        cols: 0,
        cells: [],
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        rowHeights: [],
        colWidths: [],
    },
    
    tableControl: {
        isFocused: false,
        isMoving: false,
        isResizing: false,
        resizeHandle: null,
        startX: 0,
        startY: 0,
        moveStartX: 0,
        moveStartY: 0,
    },
    
    line: {
        isResizing: false,
        type: null,
        index: -1,
        startPos: 0,
        hovered: null,
        selected: null,
        thicknesses: { rows: {}, cols: {} },
        colors: { rows: {}, cols: {} },
        shiftReleasedDuringResize: false,  // 리사이징 중 Shift를 뗐는지 추적
    },

    cell: {
        selected: [],      // [{row, col}, ...]
        merged: [],        // [{cells: [{row, col}, ...], startRow, startCol, endRow, endCol}, ...]
        labels: {},        // {"R0C0": "label_name", ...}
        formats: {},       // {"R0C0": {horizontalAlign, verticalAlign, padding...}, ...}
        dragSelection: {
            isActive: false,
            startCell: null,   // {row, col}
            currentCell: null, // {row, col}
        },
    },
    
    drawing: {
        texts: [],
        paths: [],
        currentPath: null,
    },
    
    settings: {
        lineWidth: CONSTANTS.DRAWING.DEFAULT_LINE_WIDTH,
        color: CONSTANTS.COLORS.DEFAULT_LINE,
        fontSize: CONSTANTS.DRAWING.DEFAULT_FONT_SIZE,
        eraserSize: 30,
    },
    
    cellEdit: {
        isEditing: false,
        row: null,
        col: null,
        text: '',
        cursorPosition: 0,
        cursorVisible: true,
        cursorInterval: null,
        scrollOffsetY: 0,  // 세로 스크롤 오프셋
        scrollOffsetX: 0,  // 가로 스크롤 오프셋
    },
    
    cellFormat: {
        paddingTop: 5,
        paddingRight: 5,
        paddingBottom: 5,
        paddingLeft: 5,
        horizontalAlign: 'left',  // left, center, right
        verticalAlign: 'top',     // top, middle, bottom
    },
};


// ============================================================================
// 상수 정의
// ============================================================================

export const CONSTANTS = {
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
        MERGED_CELL: 'rgba(230, 245, 255, 0.5)'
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

export const MODES = {
    NONE: 'none',
    TEXT: 'text',
    DRAW: 'draw',
    ERASE: 'erase',
    CREATE_TABLE: 'createTable'
};


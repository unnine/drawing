// ============================================================================
// DOM 요소 및 Canvas 컨텍스트
// ============================================================================

import { CONSTANTS } from './constants.js';

export const elements = {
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

export const ctx = elements.canvas.getContext('2d');

// Canvas 크기 설정
elements.canvas.width = CONSTANTS.CANVAS.WIDTH;
elements.canvas.height = CONSTANTS.CANVAS.HEIGHT;


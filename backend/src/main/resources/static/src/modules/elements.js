import { CONSTANTS } from './constants.js';

export const elements = {
    canvas: document.getElementById('canvas'),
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
    },
    labelPopup: {
        overlay: document.getElementById('labelPopup'),
        input: document.getElementById('labelInput'),
        cellInfo: document.getElementById('labelCellInfo'),
        currentLabel: document.getElementById('labelCurrentLabel'),
        confirm: document.getElementById('labelConfirm'),
        remove: document.getElementById('labelRemove'),
        cancel: document.getElementById('labelCancel')
    },
    extractPopup: {
        overlay: document.getElementById('extractPopup'),
        result: document.getElementById('extractResult'),
        copyBtn: document.getElementById('extractCopyBtn'),
        downloadBtn: document.getElementById('extractDownloadBtn'),
        close: document.getElementById('extractClose')
    }
};

export const ctx = elements.canvas.getContext('2d');

elements.canvas.width = CONSTANTS.CANVAS.WIDTH;
elements.canvas.height = CONSTANTS.CANVAS.HEIGHT;


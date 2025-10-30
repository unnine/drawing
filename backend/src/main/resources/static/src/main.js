import { MODES } from './modules/constants.js';
import { state } from './modules/state.js';
import { elements, ctx } from './modules/elements.js';
import { canvas } from './modules/canvas.js';
import { tableManager } from './modules/tableManager.js';
import { cellManager, setDependencies as setCellManagerDeps } from './modules/cellManager.js';
import { cellEditManager, setDependencies as setCellEditManagerDeps } from './modules/cellEditManager.js';
import { drawingManager, setDependencies as setDrawingManagerDeps } from './modules/drawingManager.js';
import { eventHandlers, setDependencies as setEventHandlersDeps } from './modules/eventHandlers.js';
import { uiController } from './modules/uiController.js';
import { contextMenuManager, setDependencies as setContextMenuManagerDeps } from './modules/contextMenuManager.js';
import { api, setDependencies as setApiDeps } from './modules/api.js';

function setupDependencies() {
    canvas.initialize(cellManager);
    
    // cellManager에 의존성 주입
    setCellManagerDeps(canvas, uiController);
    
    // cellEditManager에 의존성 주입
    setCellEditManagerDeps(canvas, cellManager);
    
    // drawingManager에 의존성 주입
    setDrawingManagerDeps(tableManager, cellManager);
    
    // eventHandlers에 의존성 주입
    setEventHandlersDeps({
        tableManager,
        cellManager,
        cellEditManager,
        drawingManager,
        renderer: canvas,
        uiController
    });
    
    // contextMenuManager에 의존성 주입
    setContextMenuManagerDeps({
        cellManager,
        renderer: canvas,
        uiController
    });
    
    // api에 의존성 주입
    setApiDeps({
        renderer: canvas,
        uiController
    });
}

// ============================================================================
// 이벤트 리스너 등록
// ============================================================================
function setupEventListeners() {
    // Canvas 이벤트
    elements.canvas.addEventListener('mousedown', e => eventHandlers.mouseDown(e));
    elements.canvas.addEventListener('mousemove', e => eventHandlers.mouseMove(e));
    elements.canvas.addEventListener('mouseup', e => eventHandlers.mouseUp(e));
    elements.canvas.addEventListener('mouseout', () => eventHandlers.mouseOut());
    elements.canvas.addEventListener('dblclick', e => eventHandlers.doubleClick(e));
    
    // 키보드 이벤트 (셀 편집용 및 ESC 키)
    document.addEventListener('keydown', e => {
        // ESC 키: 그리기/텍스트 모드에서 기본 모드로 전환
        if (e.key === 'Escape') {
            if (state.currentMode === MODES.DRAW || state.currentMode === MODES.TEXT || state.currentMode === MODES.ERASE) {
                state.currentMode = MODES.NONE;
                uiController.updateStatus('기본 모드');
                uiController.updateContextMenuActiveMode();
                canvas.redraw();
            }
            return;
        }

        // 셀 편집 중일 때만 키 입력 처리
        if (state.cellEdit.isEditing) {
            e.preventDefault();
            cellEditManager.handleKeyInput(e);
        }
    });

    // Shift 키를 떼면 경계선 선택 해제 (또는 플래그 설정)
    document.addEventListener('keyup', e => {
        if (e.key === 'Shift' && state.line.selected) {
            if (state.line.isResizing) {
                // 리사이징 중이면 플래그만 설정 (mouseUp에서 처리)
                state.line.shiftReleasedDuringResize = true;
            } else {
                // 리사이징 중이 아니면 즉시 해제
                state.line.selected = null;
                uiController.updateSelectedLineUI();
                canvas.redraw();
                uiController.updateStatus('경계선 선택 해제');
            }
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
    
    // 컨텍스트 메뉴 항목 - 셀 병합/분할
    elements.contextMenu.ctxMergeCells.addEventListener('click', () => {
        cellManager.mergeCells();
        contextMenuManager.hide();
    });
    
    elements.contextMenu.ctxSplitCells.addEventListener('click', () => {
        cellManager.splitCells();
        contextMenuManager.hide();
    });
    
    // 컨텍스트 메뉴 항목 - 표 생성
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
            canvas.redraw();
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
            canvas.redraw();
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
    
    // 정렬 메뉴 아이템 클릭
    document.querySelectorAll('.align-item').forEach(item => {
        item.addEventListener('click', () => {
            const alignType = item.dataset.alignType; // 'horizontal' or 'vertical'
            const alignValue = item.dataset.alignValue; // 'left', 'center', 'right', 'top', 'middle', 'bottom'

            if (alignType === 'horizontal') {
                state.cellFormat.horizontalAlign = alignValue;
            } else if (alignType === 'vertical') {
                state.cellFormat.verticalAlign = alignValue;
            }

            // 현재 활성 표시 업데이트
            document.querySelectorAll(`.align-item[data-align-type="${alignType}"]`).forEach(el => {
                el.classList.remove('active');
            });
            item.classList.add('active');

            // 즉시 렌더링 반영
            canvas.redraw();
            contextMenuManager.hide();
            uiController.updateStatus(`정렬 변경: ${alignType === 'horizontal' ? '가로' : '세로'} - ${alignValue}`);
        });
    });

    // 셀 패딩 컨텍스트 메뉴 아이템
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
        canvas.clear();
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

function initialize() {
    setupDependencies();
    canvas.clear();
    setupEventListeners();
}

initialize();

// ctx를 전역에 노출 (api.js에서 사용)
window.ctx = ctx;


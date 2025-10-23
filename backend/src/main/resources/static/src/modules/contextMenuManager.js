// ============================================================================
// 컨텍스트 메뉴 관리
// ============================================================================

import { state } from './state.js';
import { MODES } from './constants.js';
import { elements } from './elements.js';

// 다른 모듈들은 순환 참조를 피하기 위해 나중에 설정
let cellManager = null;
let renderer = null;
let uiController = null;

export function setDependencies(deps) {
    cellManager = deps.cellManager;
    renderer = deps.renderer;
    uiController = deps.uiController;
}

export const contextMenuManager = {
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


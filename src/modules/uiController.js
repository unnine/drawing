// ============================================================================
// UI 컨트롤러
// ============================================================================

import { state } from './state.js';
import { MODES } from './constants.js';
import { elements } from './elements.js';

export const uiController = {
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


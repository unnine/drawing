// ============================================================================
// 셀 편집 관리
// ============================================================================

import { state } from './state.js';

// renderer와 cellManager는 순환 참조를 피하기 위해 나중에 설정
let renderer = null;
let cellManager = null;

export function setDependencies(rendererModule, cellManagerModule) {
    renderer = rendererModule;
    cellManager = cellManagerModule;
}

export const cellEditManager = {
    startEdit(row, col) {
        // 이미 편집 중이면 완료 처리
        if (state.cellEdit.isEditing) {
            this.finishEdit();
        }

        const cell = state.table.cells.find(c => c.row === row && c.col === col);
        if (!cell) return;

        // 기존 텍스트 가져오기
        const existingText = cell.text || '';

        // 편집 시작 시점의 크기 저장
        state.cellEdit.initialColWidth = state.table.colWidths[col];
        state.cellEdit.initialRowHeight = state.table.rowHeights[row];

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
        state.cellEdit.initialColWidth = null;
        state.cellEdit.initialRowHeight = null;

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
        state.cellEdit.initialColWidth = null;
        state.cellEdit.initialRowHeight = null;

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


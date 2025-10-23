// ============================================================================
// 셀 관리
// ============================================================================

import { state } from './state.js';

// renderer와 uiController는 순환 참조를 피하기 위해 나중에 설정
let renderer = null;
let uiController = null;

export function setDependencies(rendererModule, uiControllerModule) {
    renderer = rendererModule;
    uiController = uiControllerModule;
}

export const cellManager = {
    // 셀 선택
    selectCell(row, col, isMultiSelect = false) {
        // 병합된 셀인지 확인
        const mergedGroup = this.getMergedGroup(row, col);
        
        if (mergedGroup) {
            // 병합된 셀이면 전체 그룹을 선택/해제
            if (!isMultiSelect) {
                state.cell.selected = [];
            }
            
            // 이미 병합 그룹의 모든 셀이 선택되어 있는지 확인
            const allSelected = mergedGroup.cells.every(cell => 
                state.cell.selected.some(s => s.row === cell.row && s.col === cell.col)
            );
            
            if (allSelected) {
                // 모두 선택되어 있으면 전체 해제
                mergedGroup.cells.forEach(cell => {
                    const index = state.cell.selected.findIndex(s => s.row === cell.row && s.col === cell.col);
                    if (index >= 0) {
                        state.cell.selected.splice(index, 1);
                    }
                });
            } else {
                // 하나라도 선택 안 되어 있으면 전체 선택
                mergedGroup.cells.forEach(cell => {
                    if (!state.cell.selected.some(s => s.row === cell.row && s.col === cell.col)) {
                        state.cell.selected.push({ row: cell.row, col: cell.col });
                    }
                });
            }
        } else {
            // 일반 셀
            if (!isMultiSelect) {
                state.cell.selected = [];
            }
            
            const existingIndex = state.cell.selected.findIndex(c => c.row === row && c.col === col);
            
            if (existingIndex >= 0) {
                // 이미 선택된 셀이면 선택 해제
                state.cell.selected.splice(existingIndex, 1);
            } else {
                // 새로 선택
                state.cell.selected.push({ row, col });
            }
        }
        
        uiController.updateCellButtons();
        renderer.redraw();
    },
    
    // 모든 셀 선택 해제
    clearSelection() {
        state.cell.selected = [];
        uiController.updateCellButtons();
        renderer.redraw();
    },
    
    // 선택된 셀들이 병합 가능한지 확인
    canMergeCells() {
        if (state.cell.selected.length < 2) return false;
        
        // 선택된 셀들이 직사각형을 이루는지 확인
        const rows = state.cell.selected.map(c => c.row);
        const cols = state.cell.selected.map(c => c.col);
        
        const minRow = Math.min(...rows);
        const maxRow = Math.max(...rows);
        const minCol = Math.min(...cols);
        const maxCol = Math.max(...cols);
        
        const expectedCount = (maxRow - minRow + 1) * (maxCol - minCol + 1);
        
        if (state.cell.selected.length !== expectedCount) return false;
        
        // 모든 필요한 셀이 선택되어 있는지 확인
        for (let r = minRow; r <= maxRow; r++) {
            for (let c = minCol; c <= maxCol; c++) {
                if (!state.cell.selected.some(cell => cell.row === r && cell.col === c)) {
                    return false;
                }
            }
        }
        
        // 이미 병합된 셀이 포함되어 있는지 확인
        for (const selected of state.cell.selected) {
            if (this.isCellMerged(selected.row, selected.col)) {
                return false;
            }
        }
        
        return true;
    },
    
    // 셀 병합
    mergeCells() {
        if (!this.canMergeCells()) {
            alert('선택된 셀들을 병합할 수 없습니다.\n- 2개 이상의 셀을 선택하세요\n- 직사각형 영역을 선택하세요\n- 이미 병합된 셀은 포함할 수 없습니다');
            return;
        }
        
        const rows = state.cell.selected.map(c => c.row);
        const cols = state.cell.selected.map(c => c.col);
        
        const minRow = Math.min(...rows);
        const maxRow = Math.max(...rows);
        const minCol = Math.min(...cols);
        const maxCol = Math.max(...cols);
        
        // 병합된 셀 그룹 생성
        const mergedGroup = {
            cells: [...state.cell.selected],
            startRow: minRow,
            startCol: minCol,
            endRow: maxRow,
            endCol: maxCol
        };
        
        state.cell.merged.push(mergedGroup);
        state.cell.selected = [];
        
        uiController.updateCellButtons();
        renderer.redraw();
        uiController.updateStatus(`셀 병합 완료 (${minRow},${minCol}) ~ (${maxRow},${maxCol})`);
    },
    
    // 선택된 셀들 분할
    splitCells() {
        const toSplit = [];
        
        // 선택된 셀들 중 병합된 셀 찾기
        for (const selected of state.cell.selected) {
            const mergedIndex = state.cell.merged.findIndex(group =>
                group.cells.some(c => c.row === selected.row && c.col === selected.col)
            );
            
            if (mergedIndex >= 0 && !toSplit.includes(mergedIndex)) {
                toSplit.push(mergedIndex);
            }
        }
        
        if (toSplit.length === 0) {
            alert('분할할 병합된 셀이 선택되지 않았습니다.');
            return;
        }
        
        // 역순으로 제거 (인덱스 변경 방지)
        toSplit.sort((a, b) => b - a);
        for (const index of toSplit) {
            state.cell.merged.splice(index, 1);
        }
        
        state.cell.selected = [];
        uiController.updateCellButtons();
        renderer.redraw();
        uiController.updateStatus(`셀 분할 완료 (${toSplit.length}개 그룹)`);
    },
    
    // 셀이 병합되어 있는지 확인
    isCellMerged(row, col) {
        return state.cell.merged.some(group =>
            group.cells.some(c => c.row === row && c.col === col)
        );
    },
    
    // 병합된 셀 그룹 찾기
    getMergedGroup(row, col) {
        return state.cell.merged.find(group =>
            group.cells.some(c => c.row === row && c.col === col)
        );
    },
    
    // 셀이 병합 그룹의 시작 셀인지 확인
    isMergeStart(row, col) {
        const group = this.getMergedGroup(row, col);
        return group && group.startRow === row && group.startCol === col;
    },
    
    // 세로선이 병합된 셀 내부 경계인지 확인
    isVerticalLineInsideMerge(colIndex, row) {
        // colIndex 왼쪽과 오른쪽 셀이 같은 병합 그룹에 속하는지 확인
        if (colIndex === 0 || colIndex >= state.table.cols) return false;
        
        const leftCell = { row, col: colIndex - 1 };
        const rightCell = { row, col: colIndex };
        
        for (const group of state.cell.merged) {
            const leftInGroup = group.cells.some(c => c.row === leftCell.row && c.col === leftCell.col);
            const rightInGroup = group.cells.some(c => c.row === rightCell.row && c.col === rightCell.col);
            
            if (leftInGroup && rightInGroup) {
                return true;
            }
        }
        
        return false;
    },
    
    // 가로선이 병합된 셀 내부 경계인지 확인
    isHorizontalLineInsideMerge(rowIndex, col) {
        // rowIndex 위와 아래 셀이 같은 병합 그룹에 속하는지 확인
        if (rowIndex === 0 || rowIndex >= state.table.rows) return false;
        
        const topCell = { row: rowIndex - 1, col };
        const bottomCell = { row: rowIndex, col };
        
        for (const group of state.cell.merged) {
            const topInGroup = group.cells.some(c => c.row === topCell.row && c.col === topCell.col);
            const bottomInGroup = group.cells.some(c => c.row === bottomCell.row && c.col === bottomCell.col);
            
            if (topInGroup && bottomInGroup) {
                return true;
            }
        }
        
        return false;
    }
};


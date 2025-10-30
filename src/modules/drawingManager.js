// ============================================================================
// 그리기 관리
// ============================================================================

import { state } from './state.js';
import { MODES } from './constants.js';

// tableManager와 cellManager는 순환 참조를 피하기 위해 나중에 설정
let tableManager = null;
let cellManager = null;

export function setDependencies(tableManagerModule, cellManagerModule) {
    tableManager = tableManagerModule;
    cellManager = cellManagerModule;
}

export const drawingManager = {
    // 그리기 시작
    startPath(x, y) {
        const lineWidth = state.currentMode === MODES.ERASE
            ? state.settings.eraserSize
            : state.settings.lineWidth;

        state.drawing.currentPath = {
            points: [{ x, y }],
            color: state.settings.color,
            lineWidth: lineWidth,
            mode: state.currentMode,
            isInTable: false,
            tableX: null,
            tableY: null
        };
    },

    // 점 추가
    addPoint(x, y) {
        if (!state.drawing.currentPath) return;
        state.drawing.currentPath.points.push({ x, y });
    },

    // 경로 저장
    savePath() {
        if (state.drawing.currentPath?.points.length > 1) {
            const path = state.drawing.currentPath;

            // 경로의 일부 점이라도 표 내부에 있는지 확인
            const hasPointInTable = path.points.some(point =>
                tableManager.isInside(point.x, point.y)
            );

            if (hasPointInTable) {
                // 일부 점이라도 표 안에 있으면 전체 경로를 상대 좌표로 변환
                path.isInTable = true;
                path.points = path.points.map(point => ({
                    x: point.x - state.table.x,
                    y: point.y - state.table.y
                }));
            } else {
                // 모든 점이 표 밖에 있으면 절대 좌표 유지
                path.isInTable = false;
            }

            state.drawing.paths.push(state.drawing.currentPath);
        }
        state.drawing.currentPath = null;
    },

    // 표 이동/리사이즈 시 경로 업데이트 (더 이상 필요 없음, 렌더링 시 처리)
    updatePathsForTable() {
        // 각 점이 이미 isInTable 플래그를 가지고 있으므로
        // 렌더링 시 자동으로 처리됨
        // 이 함수는 하위 호환성을 위해 유지
    },
    
    // 텍스트 추가
    addText(x, y, text) {
        const cell = tableManager.findCell(x, y);
        
        if (cell) {
            // 병합된 셀인지 확인
            const mergedGroup = cellManager.getMergedGroup(cell.row, cell.col);
            
            if (mergedGroup) {
                // 병합된 셀이면 병합 영역의 중앙에 텍스트 표시
                const startCell = state.table.cells.find(c => 
                    c.row === mergedGroup.startRow && c.col === mergedGroup.startCol
                );
                const endCell = state.table.cells.find(c => 
                    c.row === mergedGroup.endRow && c.col === mergedGroup.endCol
                );
                
                if (startCell && endCell) {
                    // 병합된 전체 영역의 중앙 계산
                    const mergedWidth = (endCell.x + endCell.width) - startCell.x;
                    const mergedHeight = (endCell.y + endCell.height) - startCell.y;
                    const mergedX = startCell.x + mergedWidth / 2;
                    const mergedY = startCell.y + mergedHeight / 2 + state.settings.fontSize / 3;
                    
                    const textItem = {
                        x: mergedX,
                        y: mergedY,
                        text,
                        fontSize: state.settings.fontSize,
                        color: state.settings.color,
                        isInTable: true,
                        cellRow: mergedGroup.startRow,
                        cellCol: mergedGroup.startCol
                    };
                    
                    state.drawing.texts.push(textItem);
                    startCell.text = text;
                }
            } else {
                // 일반 셀
                const textItem = {
                    x, y, text,
                    fontSize: state.settings.fontSize,
                    color: state.settings.color,
                    isInTable: true,
                    cellRow: cell.row,
                    cellCol: cell.col
                };
                
                state.drawing.texts.push(textItem);
                cell.text = text;
            }
        } else {
            // 표 밖
            const textItem = {
                x, y, text,
                fontSize: state.settings.fontSize,
                color: state.settings.color,
                isInTable: false,
                cellRow: null,
                cellCol: null
            };
            
            state.drawing.texts.push(textItem);
        }
    }
};


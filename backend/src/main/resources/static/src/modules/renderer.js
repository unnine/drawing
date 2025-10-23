// ============================================================================
// Canvas 렌더링
// ============================================================================

import { CONSTANTS, MODES } from './constants.js';
import { state } from './state.js';
import { utils } from './utils.js';
import { elements, ctx } from './elements.js';

// cellManager는 순환 참조를 피하기 위해 나중에 설정
let cellManager = null;

export function setCellManager(manager) {
    cellManager = manager;
}

export const renderer = {
    // Canvas 초기화
    clear() {
        ctx.fillStyle = CONSTANTS.CANVAS.BACKGROUND;
        ctx.fillRect(0, 0, elements.canvas.width, elements.canvas.height);
    },
    
    // 전체 다시 그리기
    redraw(forExport = false) {
        this.clear();
        this.drawPaths();
        this.drawTable(forExport);
        this.drawTexts();
        if (!forExport) {
            this.drawEditingCell();
        }
    },
    
    // 저장된 그리기 경로 그리기
    drawPaths() {
        state.drawing.paths.forEach(path => {
            if (path.points.length === 0) return;
            
            ctx.lineWidth = path.lineWidth;
            ctx.lineCap = 'round';
            ctx.globalCompositeOperation = path.mode === MODES.ERASE ? 'destination-out' : 'source-over';
            ctx.strokeStyle = path.color;
            
            ctx.beginPath();
            ctx.moveTo(path.points[0].x, path.points[0].y);
            for (let i = 1; i < path.points.length; i++) {
                ctx.lineTo(path.points[i].x, path.points[i].y);
            }
            ctx.stroke();
        });
        
        ctx.globalCompositeOperation = 'source-over';
    },
    
    // 표 그리기
    drawTable(forExport = false) {
        if (state.table.width === 0) return;
        
        const { x, y, width, height, rows, cols, colWidths, rowHeights } = state.table;
        
        // 세로선 (병합된 셀 내부 경계는 제외)
        let currentX = x;
        for (let i = 0; i <= cols; i++) {
            const isHovered = !forExport && state.line.hovered?.type === 'col' && state.line.hovered.index === i;
            const isSelected = !forExport && state.line.selected?.type === 'col' && state.line.selected.index === i;
            const style = utils.getLineStyle('col', i, isHovered, isSelected, forExport);
            
            ctx.strokeStyle = style.color;
            ctx.lineWidth = style.thickness;
            ctx.setLineDash(style.isDashed ? [5, 5] : []);
            
            // 외곽선 (첫 번째 또는 마지막 선)은 항상 전체 그리기
            if (i === 0 || i === cols) {
                ctx.beginPath();
                ctx.moveTo(currentX, y);
                ctx.lineTo(currentX, y + height);
                ctx.stroke();
            } else {
                // 내부 세로선은 각 행마다 세그먼트로 나누어 그리기
                let segmentStartY = y;
                for (let row = 0; row < rows; row++) {
                    const segmentEndY = segmentStartY + rowHeights[row];
                    
                    // 이 세그먼트가 병합된 셀 내부가 아니면 그리기
                    if (!cellManager.isVerticalLineInsideMerge(i, row)) {
                        ctx.beginPath();
                        ctx.moveTo(currentX, segmentStartY);
                        ctx.lineTo(currentX, segmentEndY);
                        ctx.stroke();
                    }
                    
                    segmentStartY = segmentEndY;
                }
            }
            
            if (i < cols) currentX += colWidths[i];
        }
        ctx.setLineDash([]);
        
        // 가로선 (병합된 셀 내부 경계는 제외)
        let currentY = y;
        for (let i = 0; i <= rows; i++) {
            const isHovered = !forExport && state.line.hovered?.type === 'row' && state.line.hovered.index === i;
            const isSelected = !forExport && state.line.selected?.type === 'row' && state.line.selected.index === i;
            const style = utils.getLineStyle('row', i, isHovered, isSelected, forExport);
            
            ctx.strokeStyle = style.color;
            ctx.lineWidth = style.thickness;
            ctx.setLineDash(style.isDashed ? [5, 5] : []);
            
            // 외곽선 (첫 번째 또는 마지막 선)은 항상 전체 그리기
            if (i === 0 || i === rows) {
                ctx.beginPath();
                ctx.moveTo(x, currentY);
                ctx.lineTo(x + width, currentY);
                ctx.stroke();
            } else {
                // 내부 가로선은 각 열마다 세그먼트로 나누어 그리기
                let segmentStartX = x;
                for (let col = 0; col < cols; col++) {
                    const segmentEndX = segmentStartX + colWidths[col];
                    
                    // 이 세그먼트가 병합된 셀 내부가 아니면 그리기
                    if (!cellManager.isHorizontalLineInsideMerge(i, col)) {
                        ctx.beginPath();
                        ctx.moveTo(segmentStartX, currentY);
                        ctx.lineTo(segmentEndX, currentY);
                        ctx.stroke();
                    }
                    
                    segmentStartX = segmentEndX;
                }
            }
            
            if (i < rows) currentY += rowHeights[i];
        }
        ctx.setLineDash([]);
        
        // 출력 시에는 하이라이트와 핸들을 그리지 않음
        if (!forExport) {
            // 선택된 셀 하이라이트
            this.drawSelectedCells();
            
            // 병합된 셀 하이라이트
            this.drawMergedCells();
            
            // 리사이징 핸들 (포커스 시)
            if (state.tableControl.isFocused) {
                this.drawResizeHandles();
            }
        }
    },
    
    // 선택된 셀 그리기
    drawSelectedCells() {
        const processedMergedGroups = new Set();
        
        state.cell.selected.forEach(selected => {
            const cell = state.table.cells.find(c => c.row === selected.row && c.col === selected.col);
            if (!cell) return;
            
            // 병합된 셀인지 확인
            const mergedGroup = cellManager.getMergedGroup(selected.row, selected.col);
            
            if (mergedGroup) {
                // 병합된 셀 - 그룹 단위로 처리
                const groupKey = `${mergedGroup.startRow}-${mergedGroup.startCol}`;
                
                if (!processedMergedGroups.has(groupKey)) {
                    processedMergedGroups.add(groupKey);
                    
                    // 병합 영역 전체를 하나의 큰 셀처럼 하이라이트
                    const startCell = state.table.cells.find(c => 
                        c.row === mergedGroup.startRow && c.col === mergedGroup.startCol
                    );
                    const endCell = state.table.cells.find(c => 
                        c.row === mergedGroup.endRow && c.col === mergedGroup.endCol
                    );
                    
                    if (startCell && endCell) {
                        const mergedX = startCell.x;
                        const mergedY = startCell.y;
                        const mergedWidth = (endCell.x + endCell.width) - startCell.x;
                        const mergedHeight = (endCell.y + endCell.height) - startCell.y;
                        
                        // 배경색
                        ctx.fillStyle = CONSTANTS.COLORS.SELECTED_CELL;
                        ctx.fillRect(mergedX, mergedY, mergedWidth, mergedHeight);
                        
                        // 테두리
                        ctx.strokeStyle = CONSTANTS.COLORS.SELECTED_CELL_BORDER;
                        ctx.lineWidth = 3;
                        ctx.strokeRect(mergedX, mergedY, mergedWidth, mergedHeight);
                    }
                }
            } else {
                // 일반 셀 - 개별 처리
                // 배경색
                ctx.fillStyle = CONSTANTS.COLORS.SELECTED_CELL;
                ctx.fillRect(cell.x, cell.y, cell.width, cell.height);
                
                // 테두리
                ctx.strokeStyle = CONSTANTS.COLORS.SELECTED_CELL_BORDER;
                ctx.lineWidth = 3;
                ctx.strokeRect(cell.x, cell.y, cell.width, cell.height);
            }
        });
    },
    
    // 병합된 셀 그리기
    drawMergedCells() {
        state.cell.merged.forEach(group => {
            // 병합 영역의 좌표 계산
            const startCell = state.table.cells.find(c => c.row === group.startRow && c.col === group.startCol);
            const endCell = state.table.cells.find(c => c.row === group.endRow && c.col === group.endCol);
            
            if (startCell && endCell) {
                const mergedX = startCell.x;
                const mergedY = startCell.y;
                const mergedWidth = (endCell.x + endCell.width) - startCell.x;
                const mergedHeight = (endCell.y + endCell.height) - startCell.y;
                
                // 배경색만 표시 (매우 옅게)
                ctx.fillStyle = CONSTANTS.COLORS.MERGED_CELL;
                ctx.fillRect(mergedX, mergedY, mergedWidth, mergedHeight);
            }
        });
    },
    
    // 리사이징 핸들 그리기
    drawResizeHandles() {
        const { x, y, width, height } = state.table;
        const size = CONSTANTS.TABLE.HANDLE_SIZE;
        
        ctx.fillStyle = CONSTANTS.COLORS.PRIMARY;
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2;
        
        const handles = [
            { x, y }, { x: x + width, y }, { x, y: y + height }, { x: x + width, y: y + height },
            { x: x + width / 2, y }, { x: x + width / 2, y: y + height },
            { x, y: y + height / 2 }, { x: x + width, y: y + height / 2 }
        ];
        
        handles.forEach(handle => {
            ctx.beginPath();
            ctx.arc(handle.x, handle.y, size, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        });
    },
    
    // 텍스트 그리기
    drawTexts() {
        state.drawing.texts.forEach(item => {
            // 편집 중인 셀은 건너뛰기
            if (state.cellEdit.isEditing && 
                item.cellRow === state.cellEdit.row && 
                item.cellCol === state.cellEdit.col) {
                return;
            }
            
            ctx.font = `${item.fontSize}px Arial`;
            ctx.fillStyle = item.color;
            
            const lines = item.text.split('\n');
            const lineHeight = item.fontSize * 1.4;
            
            // 테이블 내부 텍스트는 정렬 적용
            if (item.isInTable) {
                // 셀 정보 가져오기
                let cell = state.table.cells.find(c => c.row === item.cellRow && c.col === item.cellCol);
                if (!cell) {
                    return;
                }
                
                // 병합된 셀인 경우 전체 영역 계산
                const mergedGroup = cellManager.getMergedGroup(item.cellRow, item.cellCol);
                let cellX = cell.x;
                let cellY = cell.y;
                let cellWidth = cell.width;
                let cellHeight = cell.height;
                
                if (mergedGroup) {
                    const startCell = state.table.cells.find(c => 
                        c.row === mergedGroup.startRow && c.col === mergedGroup.startCol
                    );
                    const endCell = state.table.cells.find(c => 
                        c.row === mergedGroup.endRow && c.col === mergedGroup.endCol
                    );
                    if (startCell && endCell) {
                        cellX = startCell.x;
                        cellY = startCell.y;
                        cellWidth = (endCell.x + endCell.width) - startCell.x;
                        cellHeight = (endCell.y + endCell.height) - startCell.y;
                    }
                }
                
                // 패딩 적용
                const padding = state.cellFormat;
                const contentX = cellX + padding.paddingLeft;
                const contentY = cellY + padding.paddingTop;
                const contentWidth = cellWidth - padding.paddingLeft - padding.paddingRight;
                const contentHeight = cellHeight - padding.paddingTop - padding.paddingBottom;
                
                // 가로 정렬 설정
                if (padding.horizontalAlign === 'left') {
                    ctx.textAlign = 'left';
                } else if (padding.horizontalAlign === 'center') {
                    ctx.textAlign = 'center';
                } else if (padding.horizontalAlign === 'right') {
                    ctx.textAlign = 'right';
                }
                
                // 세로 정렬 설정
                let textX, textY;
                const totalTextHeight = lines.length * lineHeight;
                
                // 가로 정렬에 따른 X 위치
                if (padding.horizontalAlign === 'left') {
                    textX = contentX;
                } else if (padding.horizontalAlign === 'center') {
                    textX = contentX + contentWidth / 2;
                } else { // right
                    textX = contentX + contentWidth;
                }
                
                // 세로 정렬에 따른 Y 위치 (첫 줄 기준)
                if (padding.verticalAlign === 'top') {
                    textY = contentY + lineHeight * 0.8;
                } else if (padding.verticalAlign === 'middle') {
                    textY = contentY + (contentHeight - totalTextHeight) / 2 + lineHeight * 0.8;
                } else { // bottom
                    textY = contentY + contentHeight - totalTextHeight + lineHeight * 0.8;
                }
                
                // 각 줄 그리기
                lines.forEach((line, index) => {
                    ctx.fillText(line, textX, textY + index * lineHeight);
                });
                
                // 기본값으로 복원
                ctx.textAlign = 'left';
            } else {
                // 일반 텍스트 (테이블 외부)
                lines.forEach((line, index) => {
                    ctx.fillText(line, item.x, item.y + index * lineHeight);
                });
            }
        });
    },
    
    // 편집 중인 셀 그리기
    drawEditingCell() {
        if (!state.cellEdit.isEditing) return;
        
        const cell = state.table.cells.find(c => 
            c.row === state.cellEdit.row && c.col === state.cellEdit.col
        );
        if (!cell) return;
        
        // 병합된 셀인 경우 전체 영역 계산
        const mergedGroup = cellManager.getMergedGroup(state.cellEdit.row, state.cellEdit.col);
        let cellX, cellY, cellWidth, cellHeight;
        
        if (mergedGroup) {
            const startCell = state.table.cells.find(c => 
                c.row === mergedGroup.startRow && c.col === mergedGroup.startCol
            );
            const endCell = state.table.cells.find(c => 
                c.row === mergedGroup.endRow && c.col === mergedGroup.endCol
            );
            
            if (startCell && endCell) {
                cellX = startCell.x;
                cellY = startCell.y;
                cellWidth = (endCell.x + endCell.width) - startCell.x;
                cellHeight = (endCell.y + endCell.height) - startCell.y;
            }
        } else {
            cellX = cell.x;
            cellY = cell.y;
            cellWidth = cell.width;
            cellHeight = cell.height;
        }
        
        // 셀 하이라이트
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.fillRect(cellX, cellY, cellWidth, cellHeight);
        
        ctx.strokeStyle = CONSTANTS.COLORS.PRIMARY;
        ctx.lineWidth = 2;
        ctx.strokeRect(cellX, cellY, cellWidth, cellHeight);
        
        // 텍스트 그리기
        const padding = state.cellFormat;
        const textX = cellX + padding.paddingLeft;
        const textY = cellY + padding.paddingTop + state.settings.fontSize;
        
        ctx.font = `${state.settings.fontSize}px Arial`;
        ctx.fillStyle = state.settings.color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        
        const lines = state.cellEdit.text.split('\n');
        const lineHeight = state.settings.fontSize * 1.4;
        
        lines.forEach((line, index) => {
            ctx.fillText(line, textX, textY + index * lineHeight);
        });
        
        // 커서 그리기
        if (state.cellEdit.cursorVisible) {
            // 커서 위치까지의 텍스트 길이 계산
            const textBeforeCursor = state.cellEdit.text.substring(0, state.cellEdit.cursorPosition);
            const lastNewlineIndex = textBeforeCursor.lastIndexOf('\n');
            
            let currentLine = 0;
            let textInCurrentLine = textBeforeCursor;
            
            if (lastNewlineIndex !== -1) {
                currentLine = textBeforeCursor.split('\n').length - 1;
                textInCurrentLine = textBeforeCursor.substring(lastNewlineIndex + 1);
            }
            
            const cursorX = textX + ctx.measureText(textInCurrentLine).width;
            const cursorY = textY + currentLine * lineHeight - state.settings.fontSize;
            
            ctx.strokeStyle = state.settings.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cursorX, cursorY);
            ctx.lineTo(cursorX, cursorY + state.settings.fontSize + 2);
            ctx.stroke();
        }
    }
};


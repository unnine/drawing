// ============================================================================
// 이벤트 핸들러
// ============================================================================

import { state } from './state.js';
import { MODES, CONSTANTS } from './constants.js';
import { elements, ctx } from './elements.js';

// 다른 모듈들은 순환 참조를 피하기 위해 나중에 설정
let tableManager = null;
let cellManager = null;
let cellEditManager = null;
let drawingManager = null;
let renderer = null;
let uiController = null;

export function setDependencies(deps) {
    tableManager = deps.tableManager;
    cellManager = deps.cellManager;
    cellEditManager = deps.cellEditManager;
    drawingManager = deps.drawingManager;
    renderer = deps.renderer;
    uiController = deps.uiController;
}

export const eventHandlers = {
    async mouseDown(e) {
        const rect = elements.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // 그리기/지우개 모드: 표 관련 모든 기능 비활성화
        if (state.currentMode === MODES.DRAW || state.currentMode === MODES.ERASE) {
            state.isDrawing = true;
            ctx.beginPath();
            ctx.moveTo(x, y);
            drawingManager.startPath(x, y);
            return;
        }

        // 리사이징 핸들 체크
        const handle = tableManager.getResizeHandle(x, y);
        if (handle) {
            state.tableControl.isResizing = true;
            state.tableControl.resizeHandle = handle;
            state.tableControl.startX = x;
            state.tableControl.startY = y;
            return;
        }

        // 경계선 체크 (Shift 키)
        const tableLine = tableManager.getTableLine(x, y);
        if (tableLine && e.shiftKey) {
            // 셀 선택 해제 (경계선 선택과 상호 배타적)
            if (state.cell.selected.length > 0) {
                cellManager.clearSelection();
            }

            state.line.selected = tableLine;
            state.line.isResizing = true;
            state.line.type = tableLine.type;
            state.line.index = tableLine.index;
            state.line.startPos = tableLine.type === 'row' ? y : x;
            uiController.updateSelectedLineUI();
            renderer.redraw();
            uiController.updateStatus(`경계선 선택됨 (${tableLine.type === 'row' ? '행' : '열'} ${tableLine.index}) - 드래그하여 크기 조절 가능`);
            return;
        }

        // 표 내부 클릭
        if (tableManager.isInside(x, y)) {
            // 편집 중인 셀이 있고, 다른 셀을 클릭한 경우 편집 완료
            if (state.cellEdit.isEditing) {
                const clickedCell = tableManager.findCell(x, y);
                if (clickedCell &&
                    (clickedCell.row !== state.cellEdit.row || clickedCell.col !== state.cellEdit.col)) {
                    await cellEditManager.finishEdit();
                }
            }

            if (!state.tableControl.isFocused) {
                state.tableControl.isFocused = true;
                renderer.redraw();
                uiController.updateStatus(`표 선택됨: ${state.table.rows}x${state.table.cols}`);
            }

            // Shift 키 없이 좌클릭: 셀 선택 해제 (표만 선택)
            // 우클릭(컨텍스트 메뉴)은 제외
            if (!e.shiftKey && state.cell.selected.length > 0 && e.button === 0) {
                state.cell.selected = [];
                renderer.redraw();
            }

            // Shift 키 + 클릭: 셀 선택 (경계선이 아닐 때만)
            if (e.shiftKey) {
                // 셀 편집 중이면 편집 완료
                if (state.cellEdit.isEditing) {
                    await cellEditManager.finishEdit();
                }

                // 경계선인지 먼저 확인
                const tableLine = tableManager.getTableLine(x, y);
                if (!tableLine) {
                    // 경계선 선택 해제 (셀 선택과 상호 배타적)
                    if (state.line.selected) {
                        state.line.selected = null;
                        uiController.updateSelectedLineUI();
                    }

                    // 경계선이 아니면 셀 선택
                    const cell = tableManager.findCell(x, y);
                    if (cell) {
                        // 드래그 선택 시작
                        state.cell.dragSelection.isActive = true;
                        state.cell.dragSelection.startCell = { row: cell.row, col: cell.col };
                        state.cell.dragSelection.currentCell = { row: cell.row, col: cell.col };
                        
                        // 이미 선택된 셀이 있으면 다중 선택 모드
                        const isMultiSelect = state.cell.selected.length > 0;
                        cellManager.selectCell(cell.row, cell.col, isMultiSelect);
                        uiController.updateStatus(`셀 선택: (${cell.row}, ${cell.col}) - ${state.cell.selected.length}개 선택됨`);
                    }
                    return;
                }
            }
            
            // 표 이동 (TEXT 모드가 아니고, Shift 키 없을 때)
            if (state.currentMode !== MODES.TEXT && state.tableControl.isFocused && !e.shiftKey) {
                state.tableControl.isMoving = true;
                state.tableControl.moveStartX = x;
                state.tableControl.moveStartY = y;
                elements.canvas.style.cursor = 'grabbing';
                uiController.updateStatus('표를 이동하는 중...');
            }
            return;
        } else {
            // 표 외부 클릭
            if (state.tableControl.isFocused) {
                state.tableControl.isFocused = false;
                renderer.redraw();
                uiController.updateStatus('포커스 해제');
            }
            if (state.line.selected) {
                state.line.selected = null;
                uiController.updateSelectedLineUI();
                renderer.redraw();
            }
            if (state.cell.selected.length > 0) {
                cellManager.clearSelection();
            }
            
            // 셀 편집 중이면 완료
            if (state.cellEdit.isEditing) {
                await cellEditManager.finishEdit();
            }
        }
        
        // 모드별 처리
        if (state.currentMode === MODES.CREATE_TABLE) {
            state.isDrawing = true;
            state.tableControl.startX = x;
            state.tableControl.startY = y;
            uiController.updateStatus('드래그하여 표 크기를 지정하세요');
        } else if (state.currentMode === MODES.TEXT) {
            this.handleTextInput(x, y);
        } else if ((state.currentMode === MODES.DRAW || state.currentMode === MODES.ERASE) && !tableManager.isInside(x, y)) {
            state.isDrawing = true;
            ctx.beginPath();
            ctx.moveTo(x, y);
            drawingManager.startPath(x, y);
        }
    },
    
    mouseMove(e) {
        const rect = elements.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        // 셀 드래그 선택 처리
        if (state.cell.dragSelection.isActive && e.shiftKey) {
            this.handleCellDragSelection(x, y);
            return;
        }
        
        // 경계선 리사이징
        if (state.line.isResizing) {
            this.handleLineResize(x, y);
            return;
        }
        
        // 표 이동
        if (state.tableControl.isMoving) {
            this.handleTableMove(x, y);
            return;
        }
        
        // 표 리사이징
        if (state.tableControl.isResizing) {
            this.handleTableResize(x, y);
            return;
        }
        
        // 표 그리기 중
        if (state.isDrawing && state.currentMode === MODES.CREATE_TABLE) {
            this.handleTableDrawing(x, y);
            return;
        }
        
        // 자유 그리기
        if (state.isDrawing && (state.currentMode === MODES.DRAW || state.currentMode === MODES.ERASE)) {
            this.handleFreeDrawing(x, y);
            return;
        }
        
        // 커서 및 hover 업데이트
        if (!state.isDrawing && !state.tableControl.isResizing && !state.tableControl.isMoving && !state.line.isResizing) {
            this.updateCursorAndHover(x, y, e.shiftKey);
        }
    },
    
    mouseUp(e) {
        // 셀 드래그 선택 종료
        if (state.cell.dragSelection.isActive) {
            state.cell.dragSelection.isActive = false;
            state.cell.dragSelection.startCell = null;
            state.cell.dragSelection.currentCell = null;
            uiController.updateStatus(`셀 선택 완료: ${state.cell.selected.length}개 선택됨`);
            return;
        }
        
        // 그리기 경로 저장
        if (state.isDrawing && state.drawing.currentPath?.points.length > 1) {
            drawingManager.savePath();
        }
        
        if (state.line.isResizing) {
            state.line.isResizing = false;
            state.line.type = null;
            state.line.index = -1;

            // 리사이징 중 Shift를 뗐으면 선택 해제
            if (state.line.shiftReleasedDuringResize) {
                state.line.selected = null;
                state.line.shiftReleasedDuringResize = false;
                uiController.updateSelectedLineUI();
                renderer.redraw();
                uiController.updateStatus('경계선 리사이징 완료 및 선택 해제');
            } else if (state.line.selected) {
                uiController.updateStatus(`경계선 선택됨 (${state.line.selected.type === 'row' ? '행' : '열'} ${state.line.selected.index}) - 두께/색상 조절 가능`);
            }
            return;
        }
        
        if (state.tableControl.isMoving) {
            state.tableControl.isMoving = false;
            elements.canvas.style.cursor = 'move';

            // 표 이동 완료 후 경로 업데이트
            drawingManager.updatePathsForTable();

            uiController.updateStatus(`표 이동 완료: ${state.table.rows}x${state.table.cols}`);
            return;
        }

        if (state.tableControl.isResizing) {
            state.tableControl.isResizing = false;
            state.tableControl.resizeHandle = null;

            // 표 리사이즈 완료 후 경로 업데이트
            drawingManager.updatePathsForTable();

            uiController.updateStatus(`표 크기 조절 완료: ${state.table.rows}x${state.table.cols}`);
            return;
        }
        
        if (state.isDrawing && state.currentMode === MODES.CREATE_TABLE) {
            this.completeTableDrawing(e);
        }
        
        state.isDrawing = false;
        ctx.beginPath();
    },
    
    mouseOut() {
        if (state.isDrawing && state.drawing.currentPath?.points.length > 1) {
            drawingManager.savePath();
        }
        
        state.isDrawing = false;
        state.tableControl.isResizing = false;
        state.tableControl.isMoving = false;
        state.line.isResizing = false;
        
        if (state.line.hovered) {
            state.line.hovered = null;
            renderer.redraw();
        }
        
        ctx.beginPath();
    },
    
    doubleClick(e) {
        // 그리기/지우개 모드: 더블클릭 비활성화
        if (state.currentMode === MODES.DRAW || state.currentMode === MODES.ERASE) {
            return;
        }

        const rect = elements.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // 표 내부 더블클릭: 셀 편집
        if (tableManager.isInside(x, y)) {
            const cell = tableManager.findCell(x, y);
            if (cell) {
                // 셀 편집 시작 전 표 포커스와 셀 선택 해제 (상호 배타적)
                state.tableControl.isFocused = false;

                if (state.cell.selected.length > 0) {
                    cellManager.clearSelection();
                }

                // 표 포커스 해제 상태를 즉시 렌더링
                renderer.redraw();

                cellEditManager.startEdit(cell.row, cell.col);
            }
        }
    },
    
    // 텍스트 입력 처리
    handleTextInput(x, y) {
        const text = prompt('입력할 텍스트를 입력하세요:');
        if (text?.trim()) {
            ctx.font = `${state.settings.fontSize}px Arial`;
            ctx.fillStyle = state.settings.color;
            ctx.fillText(text, x, y);
            
            drawingManager.addText(x, y, text);
            uiController.updateStatus('텍스트가 추가되었습니다.');
        }
    },
    
    // 경계선 리사이징
    handleLineResize(x, y) {
        const currentPos = state.line.type === 'row' ? y : x;
        const delta = currentPos - state.line.startPos;
        
        if (Math.abs(delta) > CONSTANTS.DRAWING.MIN_DRAG_DISTANCE) {
            const key = state.line.type === 'row' ? 'rowHeights' : 'colWidths';
            const prevSize = state.table[key][state.line.index - 1];
            const currentSize = state.table[key][state.line.index];
            
            const newPrevSize = prevSize + delta;
            const newCurrentSize = currentSize - delta;
            
            if (newPrevSize >= CONSTANTS.TABLE.MIN_CELL_SIZE && newCurrentSize >= CONSTANTS.TABLE.MIN_CELL_SIZE) {
                state.table[key][state.line.index - 1] = newPrevSize;
                state.table[key][state.line.index] = newCurrentSize;
                state.line.startPos = currentPos;
                tableManager.recalculateCells();
                renderer.redraw();
                uiController.updateStatus(`Shift + 드래그: ${state.line.type === 'row' ? '행' : '열'} 크기 조절 중...`);
            }
        }
    },
    
    // 표 이동
    handleTableMove(x, y) {
        const deltaX = x - state.tableControl.moveStartX;
        const deltaY = y - state.tableControl.moveStartY;
        
        state.table.x += deltaX;
        state.table.y += deltaY;
        
        state.table.cells.forEach(cell => {
            cell.x += deltaX;
            cell.y += deltaY;
        });
        
        state.drawing.texts.forEach(textItem => {
            if (textItem.isInTable) {
                textItem.x += deltaX;
                textItem.y += deltaY;
            }
        });
        
        state.tableControl.moveStartX = x;
        state.tableControl.moveStartY = y;
        
        renderer.redraw();
    },
    
    // 표 리사이징
    handleTableResize(x, y) {
        const deltaX = x - state.tableControl.startX;
        const deltaY = y - state.tableControl.startY;
        const handle = state.tableControl.resizeHandle;
        
        let newX = state.table.x;
        let newY = state.table.y;
        let newWidth = state.table.width;
        let newHeight = state.table.height;
        
        if (handle.includes('left')) {
            newX = state.table.x + deltaX;
            newWidth = state.table.width - deltaX;
        } else if (handle.includes('right')) {
            newWidth = state.table.width + deltaX;
        }
        
        if (handle.includes('top')) {
            newY = state.table.y + deltaY;
            newHeight = state.table.height - deltaY;
        } else if (handle.includes('bottom')) {
            newHeight = state.table.height + deltaY;
        }
        
        if (newWidth > CONSTANTS.TABLE.MIN_SIZE && newHeight > CONSTANTS.TABLE.MIN_SIZE) {
            tableManager.update(newX, newY, newWidth, newHeight, true);
            renderer.redraw();
            state.tableControl.startX = x;
            state.tableControl.startY = y;
        }
    },
    
    // 표 그리기 중
    handleTableDrawing(x, y) {
        const width = x - state.tableControl.startX;
        const height = y - state.tableControl.startY;
        
        if (Math.abs(width) > 10 && Math.abs(height) > 10) {
            renderer.redraw();
            ctx.strokeStyle = CONSTANTS.COLORS.PRIMARY;
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.strokeRect(state.tableControl.startX, state.tableControl.startY, width, height);
            ctx.setLineDash([]);
            uiController.updateStatus(`표 크기: ${Math.abs(width).toFixed(0)} x ${Math.abs(height).toFixed(0)}`);
        }
    },
    
    // 자유 그리기
    handleFreeDrawing(x, y) {
        if (!state.drawing.currentPath) return;
        
        drawingManager.addPoint(x, y);
        
        ctx.lineCap = 'round';
        
        if (state.currentMode === MODES.DRAW) {
            ctx.lineWidth = state.settings.lineWidth;
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = state.settings.color;
        } else if (state.currentMode === MODES.ERASE) {
            ctx.lineWidth = state.settings.eraserSize;
            ctx.globalCompositeOperation = 'destination-out';
        }
        
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y);
    },
    
    // 표 그리기 완료
    completeTableDrawing(e) {
        const rect = elements.canvas.getBoundingClientRect();
        const endX = e.clientX - rect.left;
        const endY = e.clientY - rect.top;

        const width = endX - state.tableControl.startX;
        const height = endY - state.tableControl.startY;

        if (Math.abs(width) > CONSTANTS.TABLE.MIN_SIZE && Math.abs(height) > CONSTANTS.TABLE.MIN_SIZE) {
            const finalX = width > 0 ? state.tableControl.startX : endX;
            const finalY = height > 0 ? state.tableControl.startY : endY;
            const finalWidth = Math.abs(width);
            const finalHeight = Math.abs(height);

            // rows/cols가 설정되지 않았으면 기본값 사용 (팝업 없이 드래그 생성 시)
            if (!state.table.rows || !state.table.cols || state.table.rows === 0 || state.table.cols === 0) {
                // 크기에 따라 적절한 행/열 수 계산 (최소 2, 최대 10)
                const estimatedCols = Math.max(2, Math.min(10, Math.floor(finalWidth / 100)));
                const estimatedRows = Math.max(2, Math.min(10, Math.floor(finalHeight / 80)));
                state.table.rows = estimatedRows;
                state.table.cols = estimatedCols;
                console.log('🔄 자동 계산된 표 크기:', { rows: estimatedRows, cols: estimatedCols, width: finalWidth, height: finalHeight });
            }

            console.log('📊 표 생성 시작:', { x: finalX, y: finalY, width: finalWidth, height: finalHeight, rows: state.table.rows, cols: state.table.cols });

            tableManager.update(finalX, finalY, finalWidth, finalHeight);

            console.log('📊 표 생성 완료:', {
                cells: state.table.cells.length,
                colWidths: state.table.colWidths,
                rowHeights: state.table.rowHeights,
                tableWidth: state.table.width,
                tableHeight: state.table.height
            });

            state.tableControl.isFocused = true;

            // 표 생성 완료 후 기본 모드로 전환
            state.currentMode = MODES.NONE;

            renderer.redraw();
            uiController.updateStatus(`${state.table.rows}x${state.table.cols} 표가 생성되었습니다.`);
        } else {
            renderer.redraw();
            uiController.updateStatus('표가 너무 작습니다. 다시 그려주세요.');
        }
    },
    
    // 커서 및 hover 업데이트
    updateCursorAndHover(x, y, isShiftPressed) {
        const handle = tableManager.getResizeHandle(x, y);
        const tableLine = isShiftPressed ? tableManager.getTableLine(x, y) : null;
        const insideTable = tableManager.isInside(x, y);
        
        // hover 상태 업데이트
        if (tableLine && (!state.line.hovered || state.line.hovered.type !== tableLine.type || state.line.hovered.index !== tableLine.index)) {
            state.line.hovered = tableLine;
            renderer.redraw();
        } else if (!tableLine && state.line.hovered) {
            state.line.hovered = null;
            renderer.redraw();
        }
        
        uiController.updateCursor(handle, insideTable, tableLine);
    },
    
    // 셀 드래그 선택 처리
    handleCellDragSelection(x, y) {
        // 현재 마우스 위치의 셀 찾기
        const currentCell = tableManager.findCell(x, y);
        if (!currentCell) return;
        
        const startCell = state.cell.dragSelection.startCell;
        if (!startCell) return;
        
        // 현재 셀이 변경되었는지 확인
        if (state.cell.dragSelection.currentCell &&
            state.cell.dragSelection.currentCell.row === currentCell.row &&
            state.cell.dragSelection.currentCell.col === currentCell.col) {
            return; // 같은 셀이면 업데이트 불필요
        }
        
        state.cell.dragSelection.currentCell = { row: currentCell.row, col: currentCell.col };
        
        // 시작 셀부터 현재 셀까지의 사각형 영역 계산
        const minRow = Math.min(startCell.row, currentCell.row);
        const maxRow = Math.max(startCell.row, currentCell.row);
        const minCol = Math.min(startCell.col, currentCell.col);
        const maxCol = Math.max(startCell.col, currentCell.col);
        
        // 해당 영역의 모든 셀 선택
        state.cell.selected = [];
        for (let row = minRow; row <= maxRow; row++) {
            for (let col = minCol; col <= maxCol; col++) {
                // 병합된 셀 확인
                const mergedGroup = cellManager.getMergedGroup(row, col);
                if (mergedGroup) {
                    // 병합된 셀의 모든 셀 추가 (중복 방지)
                    mergedGroup.cells.forEach(cell => {
                        if (!state.cell.selected.some(s => s.row === cell.row && s.col === cell.col)) {
                            state.cell.selected.push({ row: cell.row, col: cell.col });
                        }
                    });
                } else {
                    // 일반 셀 추가
                    if (!state.cell.selected.some(s => s.row === row && s.col === col)) {
                        state.cell.selected.push({ row, col });
                    }
                }
            }
        }
        
        renderer.redraw();
        uiController.updateStatus(`셀 선택 중: ${state.cell.selected.length}개 선택됨`);
    }
};


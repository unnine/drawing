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
import { dataExtractor } from './modules/dataExtractor.js';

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

    // 마우스 휠 이벤트 (셀 편집 중 스크롤)
    elements.canvas.addEventListener('wheel', e => {
        if (state.cellEdit.isEditing) {
            e.preventDefault();

            // ctx는 이미 import되어 있음
            ctx.font = `${state.settings.fontSize}px Arial`;
            const lines = state.cellEdit.text.split('\n');
            const lineHeight = state.settings.fontSize * 1.4;
            const padding = state.cellFormat;

            // 셀 크기 가져오기
            const cell = state.table.cells.find(c => c.row === state.cellEdit.row && c.col === state.cellEdit.col);
            if (!cell) return;

            const mergedGroup = cellManager.getMergedGroup(state.cellEdit.row, state.cellEdit.col);
            let cellHeight = cell.height;
            let cellWidth = cell.width;

            if (mergedGroup) {
                const startCell = state.table.cells.find(c =>
                    c.row === mergedGroup.startRow && c.col === mergedGroup.startCol
                );
                const endCell = state.table.cells.find(c =>
                    c.row === mergedGroup.endRow && c.col === mergedGroup.endCol
                );
                if (startCell && endCell) {
                    cellHeight = (endCell.y + endCell.height) - startCell.y;
                    cellWidth = (endCell.x + endCell.width) - startCell.x;
                }
            }

            // Shift 키: 가로 스크롤
            if (e.shiftKey) {
                // 텍스트 최대 너비 계산
                let maxTextWidth = 0;
                lines.forEach(line => {
                    const textWidth = ctx.measureText(line).width;
                    if (textWidth > maxTextWidth) {
                        maxTextWidth = textWidth;
                    }
                });
                const totalTextWidth = maxTextWidth + padding.paddingLeft + padding.paddingRight;

                // 가로 스크롤 가능 여부 확인
                if (totalTextWidth > cellWidth) {
                    const scrollAmount = e.deltaY;
                    state.cellEdit.scrollOffsetX += scrollAmount;

                    // 스크롤 범위 제한
                    const maxScroll = Math.max(0, totalTextWidth - cellWidth + padding.paddingRight);
                    state.cellEdit.scrollOffsetX = Math.max(0, Math.min(state.cellEdit.scrollOffsetX, maxScroll));

                    canvas.redraw();
                }
            } else {
                // 일반 휠: 세로 스크롤
                const totalTextHeight = lines.length * lineHeight + padding.paddingTop + padding.paddingBottom;

                // 세로 스크롤 가능 여부 확인
                if (totalTextHeight > cellHeight) {
                    const scrollAmount = e.deltaY;
                    state.cellEdit.scrollOffsetY += scrollAmount;

                    // 스크롤 범위 제한
                    const maxScroll = Math.max(0, totalTextHeight - cellHeight + padding.paddingBottom);
                    state.cellEdit.scrollOffsetY = Math.max(0, Math.min(state.cellEdit.scrollOffsetY, maxScroll));

                    canvas.redraw();
                }
            }
        }
    }, { passive: false });
    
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

        // Delete 키: 표 또는 셀 내용 삭제
        // Mac: Backspace (Delete 키), Windows: Delete 키
        if (e.key === 'Delete' || e.key === 'Backspace') {
            // 셀 편집 중이면 Delete/Backspace는 문자 삭제로 동작 (cellEditManager가 처리)
            if (state.cellEdit.isEditing) {
                return;
            }

            // 표가 포커스되어 있으면 표 삭제
            if (state.tableControl.isFocused) {
                e.preventDefault();
                tableManager.destroyTable();
                uiController.updateStatus('표가 삭제되었습니다');
                return;
            }

            // 셀이 선택되어 있으면 셀 내용 삭제
            if (state.cell.selected.length > 0) {
                e.preventDefault();
                state.cell.selected.forEach(({ row, col }) => {
                    const cell = state.table.cells.find(c => c.row === row && c.col === col);
                    if (cell) {
                        cell.text = '';
                    }
                    // 해당 셀의 텍스트 제거
                    state.drawing.texts = state.drawing.texts.filter(t =>
                        !(t.cellRow === row && t.cellCol === col)
                    );
                });
                canvas.redraw();
                uiController.updateStatus(`${state.cell.selected.length}개 셀 내용 삭제`);
                return;
            }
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

            // 선택된 셀이 없으면 전역 기본값 변경
            if (state.cell.selected.length === 0) {
                if (alignType === 'horizontal') {
                    state.cellFormat.horizontalAlign = alignValue;
                } else if (alignType === 'vertical') {
                    state.cellFormat.verticalAlign = alignValue;
                }
                uiController.updateStatus(`기본 정렬 변경: ${alignType === 'horizontal' ? '가로' : '세로'} - ${alignValue}`);
            } else {
                // 선택된 셀에만 정렬 적용
                state.cell.selected.forEach(selected => {
                    const coordKey = `R${selected.row}C${selected.col}`;

                    // 해당 셀의 포맷이 없으면 기본값으로 초기화
                    if (!state.cell.formats[coordKey]) {
                        state.cell.formats[coordKey] = {
                            horizontalAlign: state.cellFormat.horizontalAlign,
                            verticalAlign: state.cellFormat.verticalAlign,
                            paddingTop: state.cellFormat.paddingTop,
                            paddingRight: state.cellFormat.paddingRight,
                            paddingBottom: state.cellFormat.paddingBottom,
                            paddingLeft: state.cellFormat.paddingLeft
                        };
                    }

                    // 정렬 값 변경
                    if (alignType === 'horizontal') {
                        state.cell.formats[coordKey].horizontalAlign = alignValue;
                    } else if (alignType === 'vertical') {
                        state.cell.formats[coordKey].verticalAlign = alignValue;
                    }
                });

                uiController.updateStatus(`${state.cell.selected.length}개 셀 정렬 변경: ${alignType === 'horizontal' ? '가로' : '세로'} - ${alignValue}`);
            }

            // 현재 활성 표시 업데이트
            document.querySelectorAll(`.align-item[data-align-type="${alignType}"]`).forEach(el => {
                el.classList.remove('active');
            });
            item.classList.add('active');

            // 즉시 렌더링 반영
            canvas.redraw();
            contextMenuManager.hide();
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
    
    // 컨텍스트 메뉴: 프로젝트 저장/불러오기
    document.getElementById('ctxSaveCanvas').addEventListener('click', async () => {
        contextMenuManager.hide();
        const projectName = prompt('프로젝트 이름을 입력하세요:', 'My Canvas Project');
        if (projectName) {
            await api.saveCanvas(projectName);
        }
    });

    document.getElementById('ctxLoadCanvas').addEventListener('click', async () => {
        contextMenuManager.hide();

        // 프로젝트 목록 조회
        const projects = await api.getProjectList();

        if (projects.length === 0) {
            alert('저장된 프로젝트가 없습니다.');
            return;
        }

        // 프로젝트 목록 표시
        const projectList = projects.map((p, index) =>
            `${index + 1}. [ID: ${p.id}] ${p.name}\n   수정: ${new Date(p.updatedAt).toLocaleString()}`
        ).join('\n\n');

        const projectId = prompt(
            `저장된 프로젝트:\n\n${projectList}\n\n불러올 프로젝트 ID를 입력하세요:`
        );

        if (projectId) {
            await api.loadCanvas(parseInt(projectId));
        }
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

    // 컨텍스트 메뉴: 셀 라벨 지정
    document.getElementById('ctxSetLabel').addEventListener('click', () => {
        contextMenuManager.hide();

        if (state.cell.selected.length === 0) {
            alert('먼저 셀을 선택하세요 (Shift + 클릭)');
            return;
        }

        if (state.cell.selected.length > 1) {
            alert('한 번에 하나의 셀만 라벨을 지정할 수 있습니다.');
            return;
        }

        const selected = state.cell.selected[0];

        // 병합된 셀인지 확인하고, 병합된 셀이면 대표 셀(시작 셀) 사용
        const mergedGroup = cellManager.getMergedGroup(selected.row, selected.col);
        const targetRow = mergedGroup ? mergedGroup.startRow : selected.row;
        const targetCol = mergedGroup ? mergedGroup.startCol : selected.col;

        const currentLabel = dataExtractor.getLabel(targetRow, targetCol);
        const excelNotation = dataExtractor.toExcelNotation(targetRow, targetCol);

        // 팝업 정보 업데이트
        const cellInfo = mergedGroup
            ? `${excelNotation} (병합된 셀: ${mergedGroup.startRow}-${mergedGroup.endRow}, ${mergedGroup.startCol}-${mergedGroup.endCol})`
            : `${excelNotation} (행 ${targetRow}, 열 ${targetCol})`;

        elements.labelPopup.cellInfo.textContent = cellInfo;
        elements.labelPopup.currentLabel.textContent = currentLabel || '없음';
        elements.labelPopup.input.value = currentLabel || '';

        // 대상 셀 정보를 임시 저장
        elements.labelPopup.targetRow = targetRow;
        elements.labelPopup.targetCol = targetCol;

        // 팝업 표시
        elements.labelPopup.overlay.style.display = 'flex';
        elements.labelPopup.input.focus();
    });

    // 라벨 팝업: 확인
    elements.labelPopup.confirm.addEventListener('click', () => {
        const targetRow = elements.labelPopup.targetRow;
        const targetCol = elements.labelPopup.targetCol;

        if (targetRow === undefined || targetCol === undefined) return;

        const label = elements.labelPopup.input.value.trim();

        if (label) {
            // 라벨 유효성 검사 (영문, 한글, 숫자, 언더스코어 허용)
            if (!/^[a-zA-Z0-9가-힣_]+$/.test(label)) {
                alert('라벨은 영문, 한글, 숫자, 언더스코어(_)만 사용할 수 있습니다.');
                return;
            }

            dataExtractor.setLabel(targetRow, targetCol, label);
            uiController.updateStatus(`라벨 지정: ${label}`);
        }

        elements.labelPopup.overlay.style.display = 'none';
        canvas.redraw();
    });

    // 라벨 팝업: 라벨 제거
    elements.labelPopup.remove.addEventListener('click', () => {
        const targetRow = elements.labelPopup.targetRow;
        const targetCol = elements.labelPopup.targetCol;

        if (targetRow === undefined || targetCol === undefined) return;

        dataExtractor.removeLabel(targetRow, targetCol);

        elements.labelPopup.overlay.style.display = 'none';
        canvas.redraw();
        uiController.updateStatus('라벨 제거됨');
    });

    // 라벨 팝업: 취소
    elements.labelPopup.cancel.addEventListener('click', () => {
        elements.labelPopup.overlay.style.display = 'none';
    });

    // 라벨 팝업: Escape 키로 닫기
    elements.labelPopup.overlay.addEventListener('click', (e) => {
        if (e.target === elements.labelPopup.overlay) {
            elements.labelPopup.overlay.style.display = 'none';
        }
    });

    // 라벨 입력: Enter 키로 확인
    elements.labelPopup.input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            elements.labelPopup.confirm.click();
        }
    });

    // 컨텍스트 메뉴: 데이터 추출
    document.getElementById('ctxExtractData').addEventListener('click', () => {
        contextMenuManager.hide();

        if (state.table.cells.length === 0) {
            alert('추출할 데이터가 없습니다.');
            return;
        }

        // 데이터 추출
        const data = dataExtractor.extractAll();
        const json = JSON.stringify(data, null, 2);

        // 결과 표시
        elements.extractPopup.result.value = json;
        elements.extractPopup.overlay.style.display = 'flex';

        uiController.updateStatus(`데이터 추출 완료 (${Object.keys(data).length}개 항목)`);
    });

    // 추출 팝업: 클립보드 복사
    elements.extractPopup.copyBtn.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(elements.extractPopup.result.value);
            uiController.updateStatus('클립보드에 복사되었습니다');
            alert('클립보드에 복사되었습니다!');
        } catch (error) {
            console.error('Copy error:', error);
            alert('복사 실패. 수동으로 복사해주세요.');
        }
    });

    // 추출 팝업: JSON 다운로드
    elements.extractPopup.downloadBtn.addEventListener('click', () => {
        const data = elements.extractPopup.result.value;
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `canvas-data-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        uiController.updateStatus('JSON 파일 다운로드 완료');
    });

    // 추출 팝업: 닫기
    elements.extractPopup.close.addEventListener('click', () => {
        elements.extractPopup.overlay.style.display = 'none';
    });

    elements.extractPopup.overlay.addEventListener('click', (e) => {
        if (e.target === elements.extractPopup.overlay) {
            elements.extractPopup.overlay.style.display = 'none';
        }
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


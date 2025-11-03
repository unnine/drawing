// ============================================================================
// API 통신
// ============================================================================

import { state } from './state.js';
import { CONSTANTS } from './constants.js';
import { elements } from './elements.js';

// 다른 모듈들은 순환 참조를 피하기 위해 나중에 설정
let renderer = null;
let uiController = null;

export function setDependencies(deps) {
    renderer = deps.renderer;
    uiController = deps.uiController;
}

export const api = {
    async exportToExcel() {
        if (!state.table.cells.length) {
            alert('먼저 표를 생성해주세요.');
            return;
        }
        
        uiController.updateStatus('Excel 파일 생성 중...');
        
        const data = {
            rows: state.table.rows,
            cols: state.table.cols,
            rowHeights: state.table.rowHeights,
            colWidths: state.table.colWidths,
            cells: state.table.cells.map(cell => ({
                row: cell.row,
                col: cell.col,
                text: cell.text
            })),
            merged: state.cell.merged,
            lineThicknesses: {
                rows: state.line.thicknesses.rows,
                cols: state.line.thicknesses.cols
            },
            lineColors: {
                rows: state.line.colors.rows,
                cols: state.line.colors.cols
            }
        };
        
        try {
            const response = await fetch(`${CONSTANTS.API.BASE_URL}/export/excel`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                const blob = await response.blob();
                this.downloadFile(blob, `table_${Date.now()}.xlsx`);
                uiController.updateStatus('Excel 파일이 다운로드되었습니다.');
            } else {
                throw new Error('서버 오류');
            }
        } catch (error) {
            console.error('Error:', error);
            uiController.updateStatus('Excel 파일 생성 실패. 서버가 실행 중인지 확인하세요.');
            alert('서버 연결 실패. Spring Boot 서버가 실행 중인지 확인하세요.');
        }
    },
    
    // 출력용 이미지 생성 (두께 0인 선은 투명하게)
    generateExportImage() {
        // 임시 캔버스 생성
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = elements.canvas.width;
        tempCanvas.height = elements.canvas.height;
        const tempCtx = tempCanvas.getContext('2d');
        
        // 배경 그리기
        tempCtx.fillStyle = 'white';
        tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
        
        // 기존 ctx를 임시로 저장하고 tempCtx로 교체
        const originalCtx = window.ctx;
        window.ctx = tempCtx;
        
        // forExport = true로 렌더링
        renderer.redraw(true);
        
        // 원래 ctx로 복원
        window.ctx = originalCtx;
        
        // 이미지 데이터 반환
        return tempCanvas.toDataURL('image/png');
    },
    
    async exportToPdf() {
        uiController.updateStatus('PDF 파일 생성 중...');
        
        // 출력용 이미지 데이터 생성 (두께 0인 선은 투명하게)
        const exportImageData = this.generateExportImage();
        
        const data = {
            imageData: exportImageData,
            rows: state.table.rows,
            cols: state.table.cols,
            rowHeights: state.table.rowHeights,
            colWidths: state.table.colWidths,
            cells: state.table.cells.map(cell => ({
                row: cell.row,
                col: cell.col,
                text: cell.text
            })),
            merged: state.cell.merged,
            lineThicknesses: {
                rows: state.line.thicknesses.rows,
                cols: state.line.thicknesses.cols
            },
            lineColors: {
                rows: state.line.colors.rows,
                cols: state.line.colors.cols
            }
        };
        
        try {
            const response = await fetch(`${CONSTANTS.API.BASE_URL}/export/pdf`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                const blob = await response.blob();
                this.downloadFile(blob, `table_${Date.now()}.pdf`);
                uiController.updateStatus('PDF 파일이 다운로드되었습니다.');
            } else {
                throw new Error('서버 오류');
            }
        } catch (error) {
            console.error('Error:', error);
            uiController.updateStatus('PDF 파일 생성 실패. 서버가 실행 중인지 확인하세요.');
            alert('서버 연결 실패. Spring Boot 서버가 실행 중인지 확인하세요.');
        }
    },
    
    downloadFile(blob, filename) {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    },

    // ========================================
    // 캔버스 프로젝트 저장/로드
    // ========================================

    /**
     * 현재 캔버스 데이터를 서버에 저장
     */
    async saveCanvas(projectName = 'Untitled') {
        const canvasData = {
            table: state.table,
            drawing: state.drawing,
            cell: {
                merged: state.cell.merged,
                labels: state.cell.labels,  // 라벨 정보 포함
                formats: state.cell.formats  // 개별 셀 포맷 포함
            },
            line: {
                thicknesses: state.line.thicknesses,
                colors: state.line.colors
            },
            cellFormat: state.cellFormat,
            settings: state.settings
        };

        const projectData = {
            name: projectName,
            description: `Saved at ${new Date().toLocaleString()}`,
            canvasData: canvasData
        };

        try {
            uiController.updateStatus('저장 중...');
            const response = await fetch(`${CONSTANTS.API.BASE_URL}/canvas/save`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(projectData)
            });

            if (response.ok) {
                const saved = await response.json();
                uiController.updateStatus(`저장 완료! (ID: ${saved.id})`);
                alert(`프로젝트가 저장되었습니다!\nID: ${saved.id}\n이름: ${saved.name}`);
                return saved;
            } else {
                throw new Error('저장 실패');
            }
        } catch (error) {
            console.error('Save error:', error);
            uiController.updateStatus('저장 실패');
            alert('저장 중 오류가 발생했습니다. 서버를 확인해주세요.');
        }
    },

    /**
     * 서버에서 캔버스 데이터 불러오기
     */
    async loadCanvas(projectId) {
        try {
            uiController.updateStatus('불러오는 중...');
            const response = await fetch(`${CONSTANTS.API.BASE_URL}/canvas/${projectId}`);

            if (response.ok) {
                const project = await response.json();
                const data = project.canvasData;

                // State 복원
                state.table = data.table || { rows: 0, cols: 0, cells: [], x: 0, y: 0, width: 0, height: 0, rowHeights: [], colWidths: [] };
                state.drawing = data.drawing || { texts: [], paths: [], currentPath: null };
                state.cell.merged = data.cell?.merged || [];
                state.cell.labels = data.cell?.labels || {};  // 라벨 정보 복원
                state.cell.formats = data.cell?.formats || {};  // 개별 셀 포맷 복원
                state.line.thicknesses = data.line?.thicknesses || { rows: {}, cols: {} };
                state.line.colors = data.line?.colors || { rows: {}, cols: {} };
                state.cellFormat = data.cellFormat || state.cellFormat;
                state.settings = data.settings || state.settings;

                // 재계산 및 렌더링
                if (state.table.cells.length > 0) {
                    const tableManager = await import('./tableManager.js').then(m => m.tableManager);
                    tableManager.recalculateCells();
                }
                renderer.redraw();

                uiController.updateStatus(`불러오기 완료! (${project.name})`);
                alert(`프로젝트를 불러왔습니다!\n이름: ${project.name}\n수정: ${new Date(project.updatedAt).toLocaleString()}`);
                return project;
            } else {
                throw new Error('불러오기 실패');
            }
        } catch (error) {
            console.error('Load error:', error);
            uiController.updateStatus('불러오기 실패');
            alert('불러오기 중 오류가 발생했습니다. 서버를 확인해주세요.');
        }
    },

    /**
     * 저장된 프로젝트 목록 조회
     */
    async getProjectList() {
        try {
            const response = await fetch(`${CONSTANTS.API.BASE_URL}/canvas/list`);

            if (response.ok) {
                const projects = await response.json();
                return projects;
            } else {
                throw new Error('목록 조회 실패');
            }
        } catch (error) {
            console.error('List error:', error);
            alert('프로젝트 목록을 불러올 수 없습니다.');
            return [];
        }
    }
};


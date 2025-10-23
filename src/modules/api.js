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
    }
};


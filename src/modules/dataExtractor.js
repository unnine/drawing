// ============================================================================
// 데이터 추출 모듈 - 라벨링 시스템
// ============================================================================

import { state } from './state.js';

export const dataExtractor = {

    /**
     * 좌표를 Key로 변환 (R0C0 형식)
     */
    toCoordKey(row, col) {
        return `R${row}C${col}`;
    },

    /**
     * Excel 스타일 좌표 (A1, B2 형식)
     */
    toExcelNotation(row, col) {
        let colLetter = '';
        let c = col;
        while (c >= 0) {
            colLetter = String.fromCharCode(65 + (c % 26)) + colLetter;
            c = Math.floor(c / 26) - 1;
        }
        return `${colLetter}${row + 1}`;
    },

    /**
     * 셀에 라벨 지정
     */
    setLabel(row, col, label) {
        const key = this.toCoordKey(row, col);
        if (label && label.trim()) {
            state.cell.labels[key] = label.trim();
            console.log(`✓ Label set: ${key} → "${label}"`);
        } else {
            delete state.cell.labels[key];
            console.log(`✓ Label removed: ${key}`);
        }
    },

    /**
     * 선택된 셀들에 라벨 일괄 지정
     */
    setLabelsForSelected(labelPrefix) {
        if (state.cell.selected.length === 0) {
            return 0;
        }

        state.cell.selected.forEach((selected, index) => {
            const label = state.cell.selected.length === 1
                ? labelPrefix
                : `${labelPrefix}_${index + 1}`;
            this.setLabel(selected.row, selected.col, label);
        });

        return state.cell.selected.length;
    },

    /**
     * 셀의 라벨 조회
     */
    getLabel(row, col) {
        const key = this.toCoordKey(row, col);
        return state.cell.labels[key] || null;
    },

    /**
     * 모든 라벨 조회
     */
    getAllLabels() {
        return { ...state.cell.labels };
    },

    /**
     * 라벨 삭제
     */
    removeLabel(row, col) {
        const key = this.toCoordKey(row, col);
        delete state.cell.labels[key];
    },

    /**
     * 모든 셀 데이터를 라벨 기반으로 추출
     * 라벨이 있으면 라벨을, 없으면 좌표(A1, B2 등)를 Key로 사용
     */
    extractAll() {
        const data = {};

        state.table.cells.forEach(cell => {
            const coordKey = this.toCoordKey(cell.row, cell.col);
            const label = state.cell.labels[coordKey];
            const key = label || this.toExcelNotation(cell.row, cell.col);

            data[key] = cell.text || '';
        });

        return data;
    },

    /**
     * 라벨이 지정된 셀만 추출
     */
    extractLabeled() {
        const data = {};

        Object.entries(state.cell.labels).forEach(([coordKey, label]) => {
            // coordKey를 row, col로 파싱
            const match = coordKey.match(/R(\d+)C(\d+)/);
            if (match) {
                const row = parseInt(match[1]);
                const col = parseInt(match[2]);

                const cell = state.table.cells.find(c =>
                    c.row === row && c.col === col
                );

                if (cell) {
                    data[label] = cell.text || '';
                }
            }
        });

        return data;
    },

    /**
     * 테이블 형태로 추출 (헤더 행 기반)
     * @param {number} headerRow - 헤더가 있는 행 번호
     * @param {number} dataStartRow - 데이터 시작 행 번호
     * @param {boolean} useLabels - 헤더에 라벨 사용 여부
     */
    extractTable(headerRow = 0, dataStartRow = 1, useLabels = true) {
        // 헤더 추출
        const headerCells = state.table.cells
            .filter(cell => cell.row === headerRow)
            .sort((a, b) => a.col - b.col);

        const headers = headerCells.map(cell => {
            if (useLabels) {
                const label = this.getLabel(cell.row, cell.col);
                return label || cell.text || `col_${cell.col}`;
            }
            return cell.text || `col_${cell.col}`;
        });

        // 데이터 행 추출
        const rows = [];
        const maxRow = Math.max(...state.table.cells.map(c => c.row));

        for (let r = dataStartRow; r <= maxRow; r++) {
            const rowData = {};
            let hasData = false;

            headerCells.forEach((headerCell, colIndex) => {
                const cell = state.table.cells.find(c =>
                    c.row === r && c.col === headerCell.col
                );

                const value = cell?.text || '';
                rowData[headers[colIndex]] = value;

                if (value) hasData = true;
            });

            // 빈 행은 제외
            if (hasData) {
                rows.push(rowData);
            }
        }

        return rows;
    },

    /**
     * 특정 영역만 추출
     */
    extractRange(startRow, startCol, endRow, endCol, useLabels = true) {
        const data = {};

        for (let r = startRow; r <= endRow; r++) {
            for (let c = startCol; c <= endCol; c++) {
                const cell = state.table.cells.find(cell =>
                    cell.row === r && cell.col === c
                );

                if (cell) {
                    const coordKey = this.toCoordKey(r, c);
                    const label = useLabels ? state.cell.labels[coordKey] : null;
                    const key = label || this.toExcelNotation(r, c);

                    data[key] = cell.text || '';
                }
            }
        }

        return data;
    },

    /**
     * 데이터 주입 (역방향 - key:value → 캔버스)
     */
    injectData(data) {
        let injectedCount = 0;

        Object.entries(data).forEach(([key, value]) => {
            // 라벨로 셀 찾기
            const coordKey = Object.entries(state.cell.labels)
                .find(([coord, label]) => label === key)?.[0];

            if (coordKey) {
                const match = coordKey.match(/R(\d+)C(\d+)/);
                if (match) {
                    const row = parseInt(match[1]);
                    const col = parseInt(match[2]);

                    const cell = state.table.cells.find(c =>
                        c.row === row && c.col === col
                    );

                    if (cell) {
                        cell.text = String(value);
                        injectedCount++;
                    }
                }
            }
        });

        console.log(`✓ Injected ${injectedCount} values into canvas`);
        return injectedCount;
    },

    /**
     * 추출 데이터 미리보기 (JSON 문자열)
     */
    previewJSON() {
        const data = this.extractAll();
        return JSON.stringify(data, null, 2);
    },

    /**
     * 라벨 맵 미리보기
     */
    previewLabels() {
        const labels = [];

        Object.entries(state.cell.labels).forEach(([coordKey, label]) => {
            const match = coordKey.match(/R(\d+)C(\d+)/);
            if (match) {
                const row = parseInt(match[1]);
                const col = parseInt(match[2]);
                const excel = this.toExcelNotation(row, col);
                const cell = state.table.cells.find(c =>
                    c.row === row && c.col === col
                );

                labels.push({
                    coord: coordKey,
                    excel: excel,
                    label: label,
                    value: cell?.text || ''
                });
            }
        });

        return labels;
    }
};

// ============================================================================
// 유틸리티 함수
// ============================================================================

import { state } from './state.js';
import { CONSTANTS } from './constants.js';

export const utils = {
    // 점이 사각형 안에 있는지 확인
    isPointInRect(x, y, rect) {
        return x >= rect.x && x <= rect.x + rect.width &&
               y >= rect.y && y <= rect.y + rect.height;
    },
    
    // 거리 계산
    distance(x1, y1, x2, y2) {
        return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
    },
    
    // 경계선 스타일 가져오기
    getLineStyle(type, index, isHovered, isSelected, forExport = false) {
        const key = type === 'row' ? 'rows' : 'cols';
        const customThickness = state.line.thicknesses[key][index];
        const customColor = state.line.colors[key][index];
        const thickness = customThickness ?? state.settings.lineWidth;
        const color = customColor ?? state.settings.color;
        
        // 두께가 0일 때
        if (thickness === 0) {
            if (forExport) {
                // 출력 시에는 완전히 투명하게
                return { color: 'transparent', thickness: 0.1, isDashed: false };
            } else {
                // 작업 중에는 흐린 회색 점선으로 표시
                return { color: '#cccccc', thickness: 1, isDashed: true };
            }
        }
        
        if (isSelected) {
            return { color: CONSTANTS.COLORS.PRIMARY, thickness: thickness + 3, isDashed: false };
        } else if (isHovered) {
            return { color: CONSTANTS.COLORS.PRIMARY, thickness: thickness + 2, isDashed: false };
        } else {
            return { color, thickness, isDashed: false };
        }
    }
};


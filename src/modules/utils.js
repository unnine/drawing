import { state } from './state.js';
import { CONSTANTS } from './constants.js';

export const utils = {
    isPointInRect(x, y, rect) {
        return x >= rect.x && x <= rect.x + rect.width &&
               y >= rect.y && y <= rect.y + rect.height;
    },
    
    distance(x1, y1, x2, y2) {
        return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
    },
    
    getLineStyle(type, index, isHovered, isSelected, forExport = false) {
        const key = type === 'row' ? 'rows' : 'cols';
        const customThickness = state.line.thicknesses[key][index];
        const customColor = state.line.colors[key][index];
        const thickness = customThickness ?? state.settings.lineWidth;
        const color = customColor ?? state.settings.color;
        
        if (thickness === 0) {
            if (forExport) {
                const transparentLine = { color: 'transparent', thickness: 0.1, isDashed: false };
                return transparentLine;
            }

            const grayDotLine = { color: '#cccccc', thickness: 1, isDashed: true };
            return grayDotLine;
        }
        
        if (isSelected) {
            const selectedLine = { color: CONSTANTS.COLORS.PRIMARY, thickness: thickness + 3, isDashed: false };
            return selectedLine;
        }
        
        if (isHovered) {
            const hoveredLine = { color: CONSTANTS.COLORS.PRIMARY, thickness: thickness + 2, isDashed: false };
            return hoveredLine;
        }

        const normalLine = { color, thickness, isDashed: false };
        return normalLine;
    }
};


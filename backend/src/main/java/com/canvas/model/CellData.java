package com.canvas.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 셀 데이터 모델
 * 표의 각 셀 정보를 담는 DTO
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CellData {
    
    /** 행 인덱스 (0부터 시작) */
    private int row;
    
    /** 열 인덱스 (0부터 시작) */
    private int col;
    
    /** 셀 내용 */
    private String text;
    
    /**
     * 셀 데이터 유효성 검증
     */
    public boolean isValid() {
        return row >= 0 && col >= 0;
    }
}

package com.canvas.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * 표 데이터 모델
 * Canvas에서 생성된 표 정보를 담는 DTO
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TableData {
    
    /** 행 개수 */
    private int rows;
    
    /** 열 개수 */
    private int cols;
    
    /** 셀 데이터 리스트 */
    private List<CellData> cells;
    
    /** Canvas 이미지 데이터 (base64, PDF 생성 시 사용) */
    private String imageData;
    
    /**
     * 표 데이터 유효성 검증
     */
    public boolean isValid() {
        return rows > 0 && cols > 0 && cells != null;
    }
}

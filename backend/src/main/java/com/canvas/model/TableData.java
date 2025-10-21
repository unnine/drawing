package com.canvas.model;

import lombok.Data;
import java.util.List;

@Data
public class TableData {
    private int rows;
    private int cols;
    private List<CellData> cells;
    private String imageData; // PDF용 이미지 데이터 (base64)
}


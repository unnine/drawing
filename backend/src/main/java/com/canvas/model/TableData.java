package com.canvas.model;

import lombok.*;

import java.util.List;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TableData {
    
    private int rows;

    private int cols;

    private List<CellData> cells;

    private String imageData;
    
    public boolean isValid() {
        return rows > 0 && cols > 0 && cells != null;
    }
}

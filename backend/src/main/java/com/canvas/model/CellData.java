package com.canvas.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CellData {
    
    private int row;
    
    private int col;
    
    private String text;
    
    public boolean isValid() {
        return row >= 0 && col >= 0;
    }
}

package com.canvas.domain.builder;

import com.canvas.config.ExcelConfig;
import com.canvas.model.CellData;
import com.canvas.model.TableData;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;

@RequiredArgsConstructor
public class ExcelBuilder {
    
    private final Workbook workbook;
    private final ExcelConfig config;
    private Sheet currentSheet;


    public ExcelBuilder createSheet() {
        this.currentSheet = workbook.createSheet(config.getSheet().getName());
        return this;
    }

    public ExcelBuilder populateTable(TableData tableData) {
        if (currentSheet == null) {
            throw new IllegalStateException("Sheet must be created before populating");
        }
        
        CellStyle headerStyle = createHeaderStyle();
        CellStyle dataStyle = createDataStyle();
        
        for (int i = 0; i < tableData.getRows(); i++) {
            Row row = currentSheet.createRow(i);
            
            for (int j = 0; j < tableData.getCols(); j++) {
                Cell cell = row.createCell(j);
                String cellText = findCellText(tableData, i, j);
                cell.setCellValue(cellText);
                cell.setCellStyle(i == 0 ? headerStyle : dataStyle);
            }
        }
        
        return this;
    }
    
    public ExcelBuilder adjustColumnWidths(int columnCount) {
        if (currentSheet == null) {
            throw new IllegalStateException("Sheet must be created before adjusting widths");
        }
        
        for (int i = 0; i < columnCount; i++) {
            currentSheet.autoSizeColumn(i);
            
            int currentWidth = currentSheet.getColumnWidth(i);
            if (currentWidth < config.getColumn().getMinWidth()) {
                currentSheet.setColumnWidth(i, config.getColumn().getMinWidth());
            }
        }
        
        return this;
    }
    
    public Workbook build() {
        return workbook;
    }
    
    private CellStyle createHeaderStyle() {
        CellStyle style = workbook.createCellStyle();
        
        Font font = workbook.createFont();
        font.setBold(config.getStyle().isBoldHeader());
        font.setFontHeightInPoints(config.getStyle().getHeaderFontSize());
        style.setFont(font);
        
        style.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        applyBorders(style);
        
        style.setAlignment(HorizontalAlignment.CENTER);
        style.setVerticalAlignment(VerticalAlignment.CENTER);
        
        return style;
    }
    
    private CellStyle createDataStyle() {
        CellStyle style = workbook.createCellStyle();

        Font font = workbook.createFont();
        font.setFontHeightInPoints(config.getStyle().getDataFontSize());
        style.setFont(font);

        applyBorders(style);

        style.setAlignment(HorizontalAlignment.LEFT);
        style.setVerticalAlignment(VerticalAlignment.CENTER);

        return style;
    }
    
    private void applyBorders(CellStyle style) {
        style.setBorderBottom(BorderStyle.THIN);
        style.setBorderTop(BorderStyle.THIN);
        style.setBorderLeft(BorderStyle.THIN);
        style.setBorderRight(BorderStyle.THIN);
    }
    
    private String findCellText(TableData tableData, int row, int col) {
        return tableData.getCells().stream()
            .filter(cell -> cell.getRow() == row && cell.getCol() == col)
            .map(CellData::getText)
            .findFirst()
            .orElse("");
    }
}


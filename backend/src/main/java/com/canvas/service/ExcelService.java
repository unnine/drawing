package com.canvas.service;

import com.canvas.model.CellData;
import com.canvas.model.TableData;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;

/**
 * Excel 파일 생성 서비스
 * Apache POI를 사용하여 표 데이터를 Excel 파일로 변환
 */
@Slf4j
@Service
public class ExcelService {

    private static final String SHEET_NAME = "Table";
    private static final int MIN_COLUMN_WIDTH = 3000;
    private static final short HEADER_FONT_SIZE = 12;
    private static final short DATA_FONT_SIZE = 11;

    /**
     * 표 데이터를 Excel 파일로 변환
     */
    public byte[] generateExcel(TableData tableData) throws IOException {
        log.debug("Excel 생성 시작 - {}x{}", tableData.getRows(), tableData.getCols());
        
        try (Workbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream outputStream = new ByteArrayOutputStream()) {
            
            Sheet sheet = workbook.createSheet(SHEET_NAME);
            
            // 스타일 생성
            CellStyle headerStyle = createHeaderStyle(workbook);
            CellStyle dataStyle = createDataStyle(workbook);
            
            // 표 데이터 채우기
            populateSheet(sheet, tableData, headerStyle, dataStyle);
            
            // 열 너비 조정
            adjustColumnWidths(sheet, tableData.getCols());
            
            // ByteArray로 변환
            workbook.write(outputStream);
            byte[] result = outputStream.toByteArray();
            
            log.debug("Excel 생성 완료 - {} bytes", result.length);
            return result;
        }
    }

    /**
     * 시트에 데이터 채우기
     */
    private void populateSheet(Sheet sheet, TableData tableData, 
                                CellStyle headerStyle, CellStyle dataStyle) {
        for (int i = 0; i < tableData.getRows(); i++) {
            Row row = sheet.createRow(i);
            
            for (int j = 0; j < tableData.getCols(); j++) {
                Cell cell = row.createCell(j);
                String cellText = findCellText(tableData, i, j);
                cell.setCellValue(cellText);
                cell.setCellStyle(i == 0 ? headerStyle : dataStyle);
            }
        }
    }

    /**
     * 열 너비 자동 조정
     */
    private void adjustColumnWidths(Sheet sheet, int columnCount) {
        for (int i = 0; i < columnCount; i++) {
            sheet.autoSizeColumn(i);
            
            // 최소 너비 보장
            int currentWidth = sheet.getColumnWidth(i);
            if (currentWidth < MIN_COLUMN_WIDTH) {
                sheet.setColumnWidth(i, MIN_COLUMN_WIDTH);
            }
        }
    }

    /**
     * 특정 셀의 텍스트 찾기
     */
    private String findCellText(TableData tableData, int row, int col) {
        return tableData.getCells().stream()
                .filter(cell -> cell.getRow() == row && cell.getCol() == col)
                .map(CellData::getText)
                .findFirst()
                .orElse("");
    }

    /**
     * 헤더 스타일 생성
     */
    private CellStyle createHeaderStyle(Workbook workbook) {
        CellStyle style = workbook.createCellStyle();
        
        // 폰트 설정
        Font font = workbook.createFont();
        font.setBold(true);
        font.setFontHeightInPoints(HEADER_FONT_SIZE);
        style.setFont(font);
        
        // 배경색 및 테두리 설정
        style.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        applyBorders(style);
        
        // 정렬 설정
        style.setAlignment(HorizontalAlignment.CENTER);
        style.setVerticalAlignment(VerticalAlignment.CENTER);
        
        return style;
    }

    /**
     * 데이터 스타일 생성
     */
    private CellStyle createDataStyle(Workbook workbook) {
        CellStyle style = workbook.createCellStyle();
        
        // 폰트 설정
        Font font = workbook.createFont();
        font.setFontHeightInPoints(DATA_FONT_SIZE);
        style.setFont(font);
        
        // 테두리 설정
        applyBorders(style);
        
        // 정렬 설정
        style.setAlignment(HorizontalAlignment.LEFT);
        style.setVerticalAlignment(VerticalAlignment.CENTER);
        
        return style;
    }

    /**
     * 셀에 테두리 적용
     */
    private void applyBorders(CellStyle style) {
        style.setBorderBottom(BorderStyle.THIN);
        style.setBorderTop(BorderStyle.THIN);
        style.setBorderLeft(BorderStyle.THIN);
        style.setBorderRight(BorderStyle.THIN);
    }
}

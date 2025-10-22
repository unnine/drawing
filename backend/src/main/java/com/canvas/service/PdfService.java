package com.canvas.service;

import com.canvas.model.CellData;
import com.canvas.model.TableData;
import com.itextpdf.text.*;
import com.itextpdf.text.pdf.PdfPCell;
import com.itextpdf.text.pdf.PdfPTable;
import com.itextpdf.text.pdf.PdfWriter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Base64;

/**
 * PDF 파일 생성 서비스
 * iText를 사용하여 표 데이터를 PDF 파일로 변환
 */
@Slf4j
@Service
public class PdfService {

    private static final String TITLE = "Canvas Table Export";
    private static final int TITLE_FONT_SIZE = 18;
    private static final int HEADER_FONT_SIZE = 11;
    private static final int CELL_FONT_SIZE = 10;
    private static final float CELL_PADDING = 8f;
    private static final float TABLE_WIDTH_PERCENTAGE = 100f;
    private static final float TABLE_SPACING = 10f;
    private static final float TITLE_SPACING = 20f;
    private static final float PAGE_MARGIN = 100f;
    private static final float IMAGE_MAX_HEIGHT_OFFSET = 200f;

    /**
     * 표 데이터를 PDF 파일로 변환
     */
    public byte[] generatePdf(TableData tableData) throws DocumentException, IOException {
        log.debug("PDF 생성 시작 - {}x{}", tableData.getRows(), tableData.getCols());
        
        Document document = new Document(PageSize.A4);
        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();

        try {
            PdfWriter.getInstance(document, outputStream);
            document.open();

            // 제목 추가
            addTitle(document);

            // Canvas 이미지 추가
            addCanvasImage(document, tableData);

            // 표 추가
            addTable(document, tableData);

        } finally {
            document.close();
        }

        byte[] result = outputStream.toByteArray();
        log.debug("PDF 생성 완료 - {} bytes", result.length);
        return result;
    }

    /**
     * 제목 추가
     */
    private void addTitle(Document document) throws DocumentException {
        Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, TITLE_FONT_SIZE, BaseColor.BLACK);
        Paragraph title = new Paragraph(TITLE, titleFont);
        title.setAlignment(Element.ALIGN_CENTER);
        title.setSpacingAfter(TITLE_SPACING);
        document.add(title);
    }

    /**
     * Canvas 이미지 추가
     */
    private void addCanvasImage(Document document, TableData tableData) {
        if (tableData.getImageData() == null || tableData.getImageData().isEmpty()) {
            return;
        }

        try {
            byte[] imageBytes = decodeBase64Image(tableData.getImageData());
            Image image = Image.getInstance(imageBytes);
            
            // 이미지 크기 조정
            float maxWidth = document.getPageSize().getWidth() - PAGE_MARGIN;
            float maxHeight = document.getPageSize().getHeight() - IMAGE_MAX_HEIGHT_OFFSET;
            image.scaleToFit(maxWidth, maxHeight);
            image.setAlignment(Element.ALIGN_CENTER);
            
            document.add(image);
            document.add(new Paragraph("\n"));
            
            log.debug("Canvas 이미지 추가 완료");
        } catch (Exception e) {
            log.warn("이미지 처리 실패 (계속 진행)", e);
        }
    }

    /**
     * Base64 이미지 디코딩
     */
    private byte[] decodeBase64Image(String base64Data) {
        String imageData = base64Data.contains(",") 
            ? base64Data.split(",")[1] 
            : base64Data;
        return Base64.getDecoder().decode(imageData);
    }

    /**
     * 표 추가
     */
    private void addTable(Document document, TableData tableData) throws DocumentException {
        if (tableData.getRows() <= 0 || tableData.getCols() <= 0) {
            log.debug("표 데이터가 없어 생략");
            return;
        }

        PdfPTable table = new PdfPTable(tableData.getCols());
        table.setWidthPercentage(TABLE_WIDTH_PERCENTAGE);
        table.setSpacingBefore(TABLE_SPACING);
        table.setSpacingAfter(TABLE_SPACING);

        // 폰트 생성
        Font headerFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, HEADER_FONT_SIZE, BaseColor.BLACK);
        Font cellFont = FontFactory.getFont(FontFactory.HELVETICA, CELL_FONT_SIZE, BaseColor.BLACK);

        // 표 데이터 채우기
        populateTable(table, tableData, headerFont, cellFont);
        
        document.add(table);
        log.debug("표 추가 완료");
    }

    /**
     * 표에 데이터 채우기
     */
    private void populateTable(PdfPTable table, TableData tableData, Font headerFont, Font cellFont) {
        for (int i = 0; i < tableData.getRows(); i++) {
            for (int j = 0; j < tableData.getCols(); j++) {
                String cellText = findCellText(tableData, i, j);
                Font font = i == 0 ? headerFont : cellFont;
                
                PdfPCell cell = createCell(cellText, font, i == 0);
                table.addCell(cell);
            }
        }
    }

    /**
     * PDF 셀 생성
     */
    private PdfPCell createCell(String text, Font font, boolean isHeader) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        
        cell.setPadding(CELL_PADDING);
        cell.setHorizontalAlignment(Element.ALIGN_CENTER);
        cell.setVerticalAlignment(Element.ALIGN_MIDDLE);
        
        if (isHeader) {
            cell.setBackgroundColor(BaseColor.LIGHT_GRAY);
        }
        
        return cell;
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
}

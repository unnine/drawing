package com.canvas.domain.builder;

import com.canvas.config.PdfConfig;
import com.canvas.model.CellData;
import com.canvas.model.TableData;
import com.lowagie.text.Font;
import com.lowagie.text.Image;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import java.awt.*;
import java.util.Base64;

@Slf4j
@RequiredArgsConstructor
public class PdfBuilder {
    
    private final Document document;
    private final PdfConfig config;


    public PdfBuilder addTitle() throws DocumentException {
        Font titleFont = FontFactory.getFont(
            FontFactory.HELVETICA_BOLD, 
            config.getTitle().getFontSize(),
            config.getTitle().getColor()
        );
        
        Paragraph title = new Paragraph(config.getTitle().getText(), titleFont);
        title.setAlignment(Element.ALIGN_CENTER);
        title.setSpacingAfter(config.getTitle().getSpacingAfter());
        
        document.add(title);
        return this;
    }
    
    public PdfBuilder addCanvasImage(String imageData) {
        if (imageData == null || imageData.isEmpty()) {
            return this;
        }
        
        try {
            byte[] imageBytes = decodeBase64Image(imageData);
            Image image = Image.getInstance(imageBytes);
            
            float maxWidth = document.getPageSize().getWidth() - config.getPage().getMargin();
            float maxHeight = document.getPageSize().getHeight() - config.getImage().getMaxHeightOffset();
            
            image.scaleToFit(maxWidth, maxHeight);
            image.setAlignment(Element.ALIGN_CENTER);
            
            document.add(image);
            document.add(new Paragraph("\n"));
            
        } catch (Exception e) {
            log.warn("Failed to process image", e);
        }
        
        return this;
    }
    
    /**
     * 테이블 추가
     */
    public PdfBuilder addTable(TableData tableData) throws DocumentException {
        if (tableData.getRows() <= 0 || tableData.getCols() <= 0) {
            return this;
        }
        
        PdfPTable table = createTable(tableData);
        populateTable(table, tableData);
        
        document.add(table);
        return this;
    }
    
    public Document build() {
        return document;
    }
    
    private PdfPTable createTable(TableData tableData) {
        PdfPTable table = new PdfPTable(tableData.getCols());
        table.setWidthPercentage(config.getTable().getWidthPercentage());
        table.setSpacingBefore(config.getTable().getSpacingBefore());
        table.setSpacingAfter(config.getTable().getSpacingAfter());
        return table;
    }
    
    private void populateTable(PdfPTable table, TableData tableData) {
        Font headerFont = FontFactory.getFont(
            FontFactory.HELVETICA_BOLD,
            config.getTable().getHeaderFontSize(),
            config.getTable().getHeaderBackground()
        );
        
        Font cellFont = FontFactory.getFont(
            FontFactory.HELVETICA,
            config.getTable().getCellFontSize(),
            Color.BLACK
        );
        
        for (int i = 0; i < tableData.getRows(); i++) {
            for (int j = 0; j < tableData.getCols(); j++) {
                String cellText = findCellText(tableData, i, j);
                Font font = i == 0 ? headerFont : cellFont;
                
                PdfPCell cell = createCell(cellText, font, i == 0);
                table.addCell(cell);
            }
        }
    }
    
    private PdfPCell createCell(String text, Font font, boolean isHeader) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        
        cell.setPadding(config.getTable().getCellPadding());
        cell.setHorizontalAlignment(Element.ALIGN_CENTER);
        cell.setVerticalAlignment(Element.ALIGN_MIDDLE);
        
        if (isHeader) {
            cell.setBackgroundColor(config.getTable().getHeaderBackground());
        }
        
        return cell;
    }
    
    private String findCellText(TableData tableData, int row, int col) {
        return tableData.getCells().stream()
            .filter(cell -> cell.getRow() == row && cell.getCol() == col)
            .map(CellData::getText)
            .findFirst()
            .orElse("");
    }
    
    private byte[] decodeBase64Image(String base64Data) {
        String imageData = base64Data.contains(",") 
            ? base64Data.split(",")[1] 
            : base64Data;
        return Base64.getDecoder().decode(imageData);
    }
}


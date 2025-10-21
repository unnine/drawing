package com.canvas.service;

import com.canvas.model.CellData;
import com.canvas.model.TableData;
import com.itextpdf.text.*;
import com.itextpdf.text.pdf.BaseFont;
import com.itextpdf.text.pdf.PdfPCell;
import com.itextpdf.text.pdf.PdfPTable;
import com.itextpdf.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Base64;

@Service
public class PdfService {

    public byte[] generatePdf(TableData tableData) throws DocumentException, IOException {
        Document document = new Document(PageSize.A4);
        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();

        try {
            PdfWriter.getInstance(document, outputStream);
            document.open();

            // 제목 추가
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, BaseColor.BLACK);
            Paragraph title = new Paragraph("Canvas Table Export", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            title.setSpacingAfter(20f);
            document.add(title);

            // Canvas 이미지가 있는 경우 추가
            if (tableData.getImageData() != null && !tableData.getImageData().isEmpty()) {
                try {
                    // base64 이미지 데이터 처리
                    String base64Image = tableData.getImageData();
                    if (base64Image.contains(",")) {
                        base64Image = base64Image.split(",")[1];
                    }
                    byte[] imageBytes = Base64.getDecoder().decode(base64Image);
                    Image image = Image.getInstance(imageBytes);
                    
                    // 이미지 크기 조정
                    float maxWidth = document.getPageSize().getWidth() - 100;
                    float maxHeight = document.getPageSize().getHeight() - 200;
                    image.scaleToFit(maxWidth, maxHeight);
                    image.setAlignment(Element.ALIGN_CENTER);
                    
                    document.add(image);
                    document.add(new Paragraph("\n"));
                } catch (Exception e) {
                    System.err.println("이미지 처리 오류: " + e.getMessage());
                }
            }

            // 표 생성
            if (tableData.getRows() > 0 && tableData.getCols() > 0) {
                PdfPTable table = new PdfPTable(tableData.getCols());
                table.setWidthPercentage(100);
                table.setSpacingBefore(10f);
                table.setSpacingAfter(10f);

                // 표 데이터 채우기
                Font cellFont = FontFactory.getFont(FontFactory.HELVETICA, 10, BaseColor.BLACK);
                Font headerFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, BaseColor.BLACK);

                for (int i = 0; i < tableData.getRows(); i++) {
                    for (int j = 0; j < tableData.getCols(); j++) {
                        String cellText = findCellText(tableData, i, j);
                        PdfPCell cell = new PdfPCell(new Phrase(cellText, i == 0 ? headerFont : cellFont));
                        
                        cell.setPadding(8);
                        cell.setHorizontalAlignment(Element.ALIGN_CENTER);
                        cell.setVerticalAlignment(Element.ALIGN_MIDDLE);
                        
                        if (i == 0) {
                            cell.setBackgroundColor(BaseColor.LIGHT_GRAY);
                        }
                        
                        table.addCell(cell);
                    }
                }
                
                document.add(table);
            }

        } finally {
            document.close();
        }

        return outputStream.toByteArray();
    }

    private String findCellText(TableData tableData, int row, int col) {
        return tableData.getCells().stream()
                .filter(cell -> cell.getRow() == row && cell.getCol() == col)
                .map(CellData::getText)
                .findFirst()
                .orElse("");
    }
}


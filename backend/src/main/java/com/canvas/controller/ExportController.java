package com.canvas.controller;

import com.canvas.model.TableData;
import com.canvas.service.ExcelService;
import com.canvas.service.PdfService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/export")
@RequiredArgsConstructor
public class ExportController {

    private static final String EXCEL_FILENAME = "table.xlsx";
    private static final String PDF_FILENAME = "table.pdf";

    private final ExcelService excelService;
    private final PdfService pdfService;


    @PostMapping("/excel")
    public ResponseEntity<byte[]> exportToExcel(@RequestBody TableData tableData) {
        try {
            log.info("excel -> 행: {}, 열: {}", tableData.getRows(), tableData.getCols());
            byte[] excelBytes = excelService.generateExcel(tableData);
            return createFileResponse(excelBytes, EXCEL_FILENAME, MediaType.APPLICATION_OCTET_STREAM);
            
        } catch (Exception e) {
            log.error("excel error -> ", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PostMapping("/pdf")
    public ResponseEntity<byte[]> exportToPdf(@RequestBody TableData tableData) {
        try {
            log.info("pdf -> 행: {}, 열: {}", tableData.getRows(), tableData.getCols());
            byte[] pdfBytes = pdfService.generatePdf(tableData);
            return createFileResponse(pdfBytes, PDF_FILENAME, MediaType.APPLICATION_PDF);
            
        } catch (Exception e) {
            log.error("pdf error -> ", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/ping")
    public ResponseEntity<String> healthCheck() {
        log.debug("health check...");
        return ResponseEntity.ok("pong");
    }

    private ResponseEntity<byte[]> createFileResponse(byte[] content, String filename, MediaType mediaType) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(mediaType);
        headers.setContentDispositionFormData("attachment", filename);
        
        return ResponseEntity
                .ok()
                .headers(headers)
                .body(content);
    }
}

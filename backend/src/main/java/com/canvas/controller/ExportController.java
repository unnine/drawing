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

    private final ExcelService excelService;
    private final PdfService pdfService;

    @PostMapping("/excel")
    public ResponseEntity<byte[]> exportToExcel(@RequestBody TableData tableData) {
        try {
            log.info("Excel 변환 요청 - 행: {}, 열: {}", tableData.getRows(), tableData.getCols());
            
            byte[] excelBytes = excelService.generateExcel(tableData);
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_OCTET_STREAM);
            headers.setContentDispositionFormData("attachment", "table.xlsx");
            
            log.info("Excel 파일 생성 완료");
            return new ResponseEntity<>(excelBytes, headers, HttpStatus.OK);
            
        } catch (Exception e) {
            log.error("Excel 변환 오류", e);
            return new ResponseEntity<>(HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @PostMapping("/pdf")
    public ResponseEntity<byte[]> exportToPdf(@RequestBody TableData tableData) {
        try {
            log.info("PDF 변환 요청 - 행: {}, 열: {}", tableData.getRows(), tableData.getCols());
            
            byte[] pdfBytes = pdfService.generatePdf(tableData);
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_PDF);
            headers.setContentDispositionFormData("attachment", "table.pdf");
            
            log.info("PDF 파일 생성 완료");
            return new ResponseEntity<>(pdfBytes, headers, HttpStatus.OK);
            
        } catch (Exception e) {
            log.error("PDF 변환 오류", e);
            return new ResponseEntity<>(HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @GetMapping("/health")
    public ResponseEntity<String> healthCheck() {
        return ResponseEntity.ok("서버가 정상 작동 중입니다.");
    }
}


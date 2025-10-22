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

/**
 * 표 내보내기 컨트롤러
 * Canvas에서 생성된 표를 Excel 및 PDF 형식으로 변환하여 제공
 */
@Slf4j
@RestController
@RequestMapping("/api/export")
@RequiredArgsConstructor
public class ExportController {

    private static final String EXCEL_FILENAME = "table.xlsx";
    private static final String PDF_FILENAME = "table.pdf";

    private final ExcelService excelService;
    private final PdfService pdfService;

    /**
     * Excel 형식으로 내보내기
     */
    @PostMapping("/excel")
    public ResponseEntity<byte[]> exportToExcel(@RequestBody TableData tableData) {
        try {
            log.info("Excel 변환 요청 - 행: {}, 열: {}", tableData.getRows(), tableData.getCols());
            
            byte[] excelBytes = excelService.generateExcel(tableData);
            
            log.info("Excel 파일 생성 완료 (크기: {} bytes)", excelBytes.length);
            return createFileResponse(excelBytes, EXCEL_FILENAME, MediaType.APPLICATION_OCTET_STREAM);
            
        } catch (Exception e) {
            log.error("Excel 변환 오류 - 행: {}, 열: {}", tableData.getRows(), tableData.getCols(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    /**
     * PDF 형식으로 내보내기
     */
    @PostMapping("/pdf")
    public ResponseEntity<byte[]> exportToPdf(@RequestBody TableData tableData) {
        try {
            log.info("PDF 변환 요청 - 행: {}, 열: {}", tableData.getRows(), tableData.getCols());
            
            byte[] pdfBytes = pdfService.generatePdf(tableData);
            
            log.info("PDF 파일 생성 완료 (크기: {} bytes)", pdfBytes.length);
            return createFileResponse(pdfBytes, PDF_FILENAME, MediaType.APPLICATION_PDF);
            
        } catch (Exception e) {
            log.error("PDF 변환 오류 - 행: {}, 열: {}", tableData.getRows(), tableData.getCols(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    /**
     * 서버 상태 확인
     */
    @GetMapping("/health")
    public ResponseEntity<String> healthCheck() {
        log.debug("Health check 요청");
        return ResponseEntity.ok("서버가 정상 작동 중입니다.");
    }

    /**
     * 파일 다운로드용 ResponseEntity 생성
     */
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

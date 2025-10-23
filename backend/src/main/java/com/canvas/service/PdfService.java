package com.canvas.service;

import com.canvas.domain.export.PdfExporter;
import com.canvas.model.TableData;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class PdfService {
    
    private final PdfExporter pdfExporter;


    public byte[] generatePdf(TableData tableData) throws Exception {
        log.debug("PDF 생성 -> {} x {}", tableData.getRows(), tableData.getCols());
        return pdfExporter.export(tableData);
    }
}

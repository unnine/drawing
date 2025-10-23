package com.canvas.service;

import com.canvas.domain.export.ExcelExporter;
import com.canvas.model.TableData;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class ExcelService {
    
    private final ExcelExporter excelExporter;


    public byte[] generateExcel(TableData tableData) throws Exception {
        log.debug("Excel 생성 -> {} x {}", tableData.getRows(), tableData.getCols());
        return excelExporter.export(tableData);
    }
}

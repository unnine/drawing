package com.canvas.domain.export;

import com.canvas.config.ExcelConfig;
import com.canvas.domain.builder.ExcelBuilder;
import com.canvas.model.TableData;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;

@Slf4j
@Component
@RequiredArgsConstructor
public class ExcelExporter implements DocumentExporter {
    
    private final ExcelConfig excelConfig;


    @Override
    public byte[] export(TableData tableData) throws Exception {
        try (Workbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
        ) {
            new ExcelBuilder(workbook, excelConfig)
                .createSheet()
                .populateTable(tableData)
                .adjustColumnWidths(tableData.getCols())
                .build();
            
            workbook.write(outputStream);
            return outputStream.toByteArray();
        }
    }
    
}


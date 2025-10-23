package com.canvas.domain.export;

import com.canvas.config.PdfConfig;
import com.canvas.domain.builder.PdfBuilder;
import com.canvas.model.TableData;
import com.lowagie.text.Document;
import com.lowagie.text.PageSize;
import com.lowagie.text.pdf.PdfWriter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;

@Slf4j
@Component
@RequiredArgsConstructor
public class PdfExporter implements DocumentExporter {
    
    private final PdfConfig pdfConfig;


    @Override
    public byte[] export(TableData tableData) throws Exception {
        try (Document document = new Document(PageSize.A4);
             ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
        ) {
            PdfWriter.getInstance(document, outputStream);
            document.open();

            new PdfBuilder(document, pdfConfig)
                .addTitle()
                .addCanvasImage(tableData.getImageData())
                .addTable(tableData)
                .build();

            return outputStream.toByteArray();
            
        }
    }
    
}


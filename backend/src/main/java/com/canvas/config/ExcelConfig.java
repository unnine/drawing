package com.canvas.config;

import lombok.Getter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Getter
@Configuration
@ConfigurationProperties(prefix = "excel")
public class ExcelConfig {
    
    private final SheetSettings sheet = new SheetSettings();
    private final StyleSettings style = new StyleSettings();
    private final ColumnSettings column = new ColumnSettings();


    @Getter
    public static class SheetSettings {
        private String name = "Table";
        
        public void setName(String name) { this.name = name; }
    }
    
    @Getter
    public static class StyleSettings {
        private short headerFontSize = 12;
        private short dataFontSize = 11;
        private boolean boldHeader = true;
        
        public void setHeaderFontSize(short headerFontSize) { this.headerFontSize = headerFontSize; }
        public void setDataFontSize(short dataFontSize) { this.dataFontSize = dataFontSize; }
        public void setBoldHeader(boolean boldHeader) { this.boldHeader = boldHeader; }
    }
    
    @Getter
    public static class ColumnSettings {
        private int minWidth = 3000;
        
        public void setMinWidth(int minWidth) { this.minWidth = minWidth; }
    }
}


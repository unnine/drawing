package com.canvas.config;

import lombok.Getter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import java.awt.*;

@Getter
@Configuration
@ConfigurationProperties(prefix = "pdf")
public class PdfConfig {
    
    private final TitleSettings title = new TitleSettings();
    private final TableSettings table = new TableSettings();
    private final PageSettings page = new PageSettings();
    private final ImageSettings image = new ImageSettings();


    @Getter
    public static class TitleSettings {
        private String text = "Canvas Table Export";
        private int fontSize = 18;
        private float spacingAfter = 20f;
        private Color color = Color.BLACK;
        
        public void setText(String text) { this.text = text; }
        public void setFontSize(int fontSize) { this.fontSize = fontSize; }
        public void setSpacingAfter(float spacingAfter) { this.spacingAfter = spacingAfter; }
    }
    
    @Getter
    public static class TableSettings {
        private int headerFontSize = 11;
        private int cellFontSize = 10;
        private float cellPadding = 8f;
        private float widthPercentage = 100f;
        private float spacingBefore = 10f;
        private float spacingAfter = 10f;
        private Color headerBackground = Color.LIGHT_GRAY;
        
        public void setHeaderFontSize(int headerFontSize) { this.headerFontSize = headerFontSize; }
        public void setCellFontSize(int cellFontSize) { this.cellFontSize = cellFontSize; }
        public void setCellPadding(float cellPadding) { this.cellPadding = cellPadding; }
        public void setWidthPercentage(float widthPercentage) { this.widthPercentage = widthPercentage; }
        public void setSpacingBefore(float spacingBefore) { this.spacingBefore = spacingBefore; }
        public void setSpacingAfter(float spacingAfter) { this.spacingAfter = spacingAfter; }
    }
    
    @Getter
    public static class PageSettings {
        private float margin = 100f;
        
        public void setMargin(float margin) { this.margin = margin; }
    }
    
    @Getter
    public static class ImageSettings {
        private float maxHeightOffset = 200f;
        
        public void setMaxHeightOffset(float maxHeightOffset) { this.maxHeightOffset = maxHeightOffset; }
    }
}


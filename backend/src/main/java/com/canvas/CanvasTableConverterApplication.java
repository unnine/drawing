package com.canvas;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;

/**
 * Canvas Table Converter 애플리케이션
 * Canvas에서 생성된 표를 Excel 및 PDF로 변환하는 Spring Boot 애플리케이션
 */
@Slf4j
@SpringBootApplication
public class CanvasTableConverterApplication {

    public static void main(String[] args) {
        ConfigurableApplicationContext context = SpringApplication.run(CanvasTableConverterApplication.class, args);
        
        String port = context.getEnvironment().getProperty("server.port", "8080");
        log.info("========================================");
        log.info("Canvas Table Converter 서버 시작됨");
        log.info("포트: {}", port);
        log.info("API Base URL: http://localhost:{}/api", port);
        log.info("========================================");
    }
}

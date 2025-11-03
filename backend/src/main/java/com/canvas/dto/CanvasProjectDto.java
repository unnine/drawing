package com.canvas.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CanvasProjectDto {

    private Long id;
    private String name;
    private String description;

    @JsonProperty("canvasData")
    private Object canvasData;  // JavaScript에서 JSON 객체로 받음

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

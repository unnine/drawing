package com.canvas.service;

import com.canvas.dto.CanvasProjectDto;
import com.canvas.entity.CanvasProject;
import com.canvas.repository.CanvasProjectRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class CanvasProjectService {

    private final CanvasProjectRepository repository;
    private final ObjectMapper objectMapper;

    /**
     * 캔버스 프로젝트 저장
     */
    @Transactional
    public CanvasProjectDto save(CanvasProjectDto dto) {
        try {
            // DTO의 canvasData를 JSON 문자열로 변환
            String jsonData = objectMapper.writeValueAsString(dto.getCanvasData());

            CanvasProject entity = CanvasProject.builder()
                    .name(dto.getName())
                    .description(dto.getDescription())
                    .canvasData(jsonData)
                    .build();

            CanvasProject saved = repository.save(entity);
            log.info("Canvas project saved: id={}, name={}", saved.getId(), saved.getName());

            return toDto(saved);
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize canvas data", e);
            throw new RuntimeException("Failed to save canvas project", e);
        }
    }

    /**
     * 캔버스 프로젝트 업데이트
     */
    @Transactional
    public CanvasProjectDto update(Long id, CanvasProjectDto dto) {
        CanvasProject entity = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Canvas project not found: " + id));

        try {
            String jsonData = objectMapper.writeValueAsString(dto.getCanvasData());

            entity.setName(dto.getName());
            entity.setDescription(dto.getDescription());
            entity.setCanvasData(jsonData);

            CanvasProject updated = repository.save(entity);
            log.info("Canvas project updated: id={}, name={}", updated.getId(), updated.getName());

            return toDto(updated);
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize canvas data", e);
            throw new RuntimeException("Failed to update canvas project", e);
        }
    }

    /**
     * ID로 캔버스 프로젝트 조회
     */
    @Transactional(readOnly = true)
    public CanvasProjectDto findById(Long id) {
        CanvasProject entity = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Canvas project not found: " + id));

        return toDto(entity);
    }

    /**
     * 모든 캔버스 프로젝트 조회 (최근 수정 순)
     */
    @Transactional(readOnly = true)
    public List<CanvasProjectDto> findAll() {
        return repository.findAllByOrderByUpdatedAtDesc().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * 캔버스 프로젝트 삭제
     */
    @Transactional
    public void delete(Long id) {
        repository.deleteById(id);
        log.info("Canvas project deleted: id={}", id);
    }

    /**
     * Entity를 DTO로 변환
     */
    private CanvasProjectDto toDto(CanvasProject entity) {
        try {
            Object canvasData = objectMapper.readValue(entity.getCanvasData(), Object.class);

            return CanvasProjectDto.builder()
                    .id(entity.getId())
                    .name(entity.getName())
                    .description(entity.getDescription())
                    .canvasData(canvasData)
                    .createdAt(entity.getCreatedAt())
                    .updatedAt(entity.getUpdatedAt())
                    .build();
        } catch (JsonProcessingException e) {
            log.error("Failed to deserialize canvas data", e);
            throw new RuntimeException("Failed to load canvas project", e);
        }
    }
}

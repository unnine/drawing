package com.canvas.controller;

import com.canvas.dto.CanvasProjectDto;
import com.canvas.service.CanvasProjectService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/canvas")
@RequiredArgsConstructor
public class CanvasProjectController {

    private final CanvasProjectService service;

    /**
     * 캔버스 프로젝트 저장
     */
    @PostMapping("/save")
    public ResponseEntity<CanvasProjectDto> save(@RequestBody CanvasProjectDto dto) {
        log.info("Saving canvas project: name={}", dto.getName());
        CanvasProjectDto saved = service.save(dto);
        return ResponseEntity.ok(saved);
    }

    /**
     * 캔버스 프로젝트 업데이트
     */
    @PutMapping("/{id}")
    public ResponseEntity<CanvasProjectDto> update(
            @PathVariable Long id,
            @RequestBody CanvasProjectDto dto) {
        log.info("Updating canvas project: id={}", id);
        CanvasProjectDto updated = service.update(id, dto);
        return ResponseEntity.ok(updated);
    }

    /**
     * 캔버스 프로젝트 조회
     */
    @GetMapping("/{id}")
    public ResponseEntity<CanvasProjectDto> findById(@PathVariable Long id) {
        log.info("Finding canvas project: id={}", id);
        CanvasProjectDto project = service.findById(id);
        return ResponseEntity.ok(project);
    }

    /**
     * 모든 캔버스 프로젝트 목록 조회
     */
    @GetMapping("/list")
    public ResponseEntity<List<CanvasProjectDto>> findAll() {
        log.info("Finding all canvas projects");
        List<CanvasProjectDto> projects = service.findAll();
        return ResponseEntity.ok(projects);
    }

    /**
     * 캔버스 프로젝트 삭제
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        log.info("Deleting canvas project: id={}", id);
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}

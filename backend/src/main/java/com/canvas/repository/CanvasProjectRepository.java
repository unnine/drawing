package com.canvas.repository;

import com.canvas.entity.CanvasProject;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CanvasProjectRepository extends JpaRepository<CanvasProject, Long> {

    // 이름으로 검색
    List<CanvasProject> findByNameContainingIgnoreCase(String name);

    // 최근 수정된 순서로 조회
    List<CanvasProject> findAllByOrderByUpdatedAtDesc();
}

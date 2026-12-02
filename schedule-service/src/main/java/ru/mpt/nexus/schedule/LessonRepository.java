package ru.mpt.nexus.schedule;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface LessonRepository extends JpaRepository<Lesson, Long> {
    List<Lesson> findByGroupNameIgnoreCase(String groupName);
}

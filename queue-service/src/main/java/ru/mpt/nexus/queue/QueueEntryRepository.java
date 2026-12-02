package ru.mpt.nexus.queue;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface QueueEntryRepository extends JpaRepository<QueueEntry, Long> {
    List<QueueEntry> findByQueueIdOrderByPositionAsc(Long queueId);
}

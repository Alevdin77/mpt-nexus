package ru.mpt.nexus.queue;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "queue_entries")
public class QueueEntry {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(nullable = false)
    public Long queueId;
    @Column(nullable = false)
    public Long studentId;
    @Column(nullable = false)
    public Integer position;
    @Column(nullable = false)
    public Instant joinedAt = Instant.now();
    @Column(nullable = false)
    public String status = "WAITING";
    protected QueueEntry() {}
    public QueueEntry(Long queueId, Long studentId, Integer position) {
        this.queueId = queueId; this.studentId = studentId; this.position = position;
    }
}

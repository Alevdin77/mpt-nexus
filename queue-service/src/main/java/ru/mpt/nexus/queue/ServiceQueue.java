package ru.mpt.nexus.queue;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "service_queues")
public class ServiceQueue {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(nullable = false)
    public String subject;
    @Column(nullable = false)
    public Long teacherId;
    @Column(nullable = false)
    public String room;
    @Column(nullable = false)
    public String status = "OPEN";
    @Column(nullable = false)
    public Instant createdAt = Instant.now();
    protected ServiceQueue() {}
    public ServiceQueue(String subject, Long teacherId, String room) {
        this.subject = subject; this.teacherId = teacherId; this.room = room;
    }
}

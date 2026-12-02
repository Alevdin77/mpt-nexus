package ru.mpt.nexus.schedule;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalTime;

@Entity
public class Lesson {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(nullable = false)
    public String subject;
    @Column(nullable = false)
    public String teacher;
    @Column(nullable = false)
    public String groupName;
    @Column(nullable = false)
    public String room;
    @Column(nullable = false)
    public LocalDate date;
    @Column(nullable = false)
    public LocalTime startTime;
    @Column(nullable = false)
    public LocalTime endTime;

    protected Lesson() {}
    public Lesson(String subject, String teacher, String groupName, String room, LocalDate date, LocalTime startTime, LocalTime endTime) {
        this.subject = subject; this.teacher = teacher; this.groupName = groupName;
        this.room = room; this.date = date; this.startTime = startTime; this.endTime = endTime;
    }
}

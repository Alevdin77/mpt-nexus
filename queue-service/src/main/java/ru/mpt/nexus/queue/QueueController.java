package ru.mpt.nexus.queue;

import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;

@RestController
@RequestMapping("/api/queue")
public class QueueController {
    private static final Logger log = LoggerFactory.getLogger(QueueController.class);
    private final QueueRepository queues;
    private final QueueEntryRepository entries;
    private final RestClient users;
    private final QueueAnalyticsService analytics;

    public QueueController(QueueRepository queues, QueueEntryRepository entries,
                           @LoadBalanced RestClient.Builder builder, QueueAnalyticsService analytics) {
        this.queues = queues; this.entries = entries; this.users = builder.build(); this.analytics = analytics;
    }

    @GetMapping
    public List<QueueView> findAll() {
        return queues.findAll().stream().sorted(Comparator.comparing(queue -> queue.createdAt))
                .map(this::view).toList();
    }

    @GetMapping("/{id}")
    public QueueView findById(@PathVariable long id) { return view(requireQueue(id)); }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@PathVariable long id) {
        ServiceQueue queue = requireQueue(id);
        entries.deleteAll(entries.findByQueueIdOrderByPositionAsc(id));
        queues.delete(queue);
        log.info("Удалена очередь id={}", id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public QueueView create(@Valid @RequestBody CreateQueue input) {
        ServiceQueue queue = queues.save(new ServiceQueue(input.subject(), input.teacherId(), input.room()));
        log.info("Создана очередь id={}, subject={}", queue.id, queue.subject);
        return view(queue);
    }

    @PostMapping("/{id}/join")
    @Transactional
    public synchronized QueueView join(@PathVariable long id, @RequestParam long studentId) {
        ServiceQueue queue = requireQueue(id);
        if (!"OPEN".equals(queue.status)) throw new ResponseStatusException(HttpStatus.CONFLICT, "Очередь закрыта");
        validateStudent(studentId);
        List<QueueEntry> current = entries.findByQueueIdOrderByPositionAsc(id);
        if (current.stream().anyMatch(entry -> entry.studentId == studentId && (entry.status.equals("WAITING") || entry.status.equals("CALLED"))))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Студент уже находится в очереди");
        int position = current.stream().mapToInt(entry -> entry.position).max().orElse(0) + 1;
        entries.save(new QueueEntry(id, studentId, position));
        log.info("Студент {} встал в очередь {} на позицию {}", studentId, id, position);
        return view(queue);
    }

    @DeleteMapping("/{id}/leave")
    @Transactional
    public QueueView leave(@PathVariable long id, @RequestParam long studentId) {
        ServiceQueue queue = requireQueue(id);
        QueueEntry entry = entries.findByQueueIdOrderByPositionAsc(id).stream()
                .filter(item -> item.studentId == studentId && item.status.equals("WAITING")).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ожидающий студент не найден"));
        entry.status = "LEFT"; entries.save(entry);
        log.info("Студент {} покинул очередь {}", studentId, id);
        return view(queue);
    }

    @PostMapping("/{id}/next")
    @Transactional
    public synchronized QueueView next(@PathVariable long id) {
        ServiceQueue queue = requireQueue(id);
        List<QueueEntry> current = entries.findByQueueIdOrderByPositionAsc(id);
        if (current.stream().anyMatch(entry -> entry.status.equals("CALLED")))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Сначала завершите вызванного студента");
        QueueEntry next = current.stream().filter(entry -> entry.status.equals("WAITING")).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ожидающих студентов нет"));
        next.status = "CALLED"; entries.save(next);
        log.info("В очереди {} вызван студент {}", id, next.studentId);
        return view(queue);
    }

    @PostMapping("/{id}/complete")
    @Transactional
    public QueueView complete(@PathVariable long id) {
        ServiceQueue queue = requireQueue(id);
        QueueEntry called = entries.findByQueueIdOrderByPositionAsc(id).stream().filter(entry -> entry.status.equals("CALLED"))
                .findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Вызванного студента нет"));
        called.status = "DONE"; entries.save(called);
        return view(queue);
    }

    @GetMapping("/{id}/estimate")
    public Object estimate(@PathVariable long id) { requireQueue(id); return analytics.estimate(id); }

    private void validateStudent(long studentId) {
        try {
            users.get().uri("http://USER-SERVICE/api/users/{id}", studentId).retrieve().toBodilessEntity();
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Не удалось подтвердить studentId в User Service", exception);
        }
    }

    private ServiceQueue requireQueue(long id) {
        return queues.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Очередь не найдена"));
    }
    private QueueView view(ServiceQueue queue) {
        return new QueueView(queue.id, queue.subject, queue.teacherId, queue.room, queue.status, queue.createdAt,
                entries.findByQueueIdOrderByPositionAsc(queue.id).stream().map(EntryView::from).toList());
    }

    public record CreateQueue(@NotBlank String subject, @NotNull Long teacherId, @NotBlank String room) {}
    public record QueueView(Long id, String subject, Long teacherId, String room, String status,
                            Instant createdAt, List<EntryView> entries) {}
    public record EntryView(Long id, Long studentId, Integer position, Instant joinedAt, String status) {
        static EntryView from(QueueEntry entry) { return new EntryView(entry.id, entry.studentId, entry.position, entry.joinedAt, entry.status); }
    }

    @Bean
    CommandLineRunner seedQueues(QueueRepository queueRepository, QueueEntryRepository entryRepository) {
        return args -> {
            if (queueRepository.count() == 0) {
                ServiceQueue queue = queueRepository.save(new ServiceQueue("Консультация по проекту", 3L, "А-312"));
                entryRepository.save(new QueueEntry(queue.id, 1L, 1));
                entryRepository.save(new QueueEntry(queue.id, 2L, 2));
            }
        };
    }
}

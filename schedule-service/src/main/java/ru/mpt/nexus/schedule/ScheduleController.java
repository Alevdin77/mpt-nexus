package ru.mpt.nexus.schedule;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.TemporalAdjusters;
import java.time.DayOfWeek;
import java.util.Comparator;
import java.util.List;

@RestController
@RequestMapping({"/api/schedule", "/api/schedules"})
public class ScheduleController {
    private static final Logger log = LoggerFactory.getLogger(ScheduleController.class);
    private final LessonRepository repository;

    public ScheduleController(LessonRepository repository) { this.repository = repository; }

    @GetMapping
    public List<LessonView> findAll(@RequestParam(required = false) String group) {
        List<Lesson> source = group == null || group.isBlank() ? repository.findAll() : repository.findByGroupNameIgnoreCase(group);
        return source.stream().sorted(Comparator.comparing((Lesson lesson) -> lesson.date).thenComparing(lesson -> lesson.startTime))
                .map(LessonView::from).toList();
    }

    @GetMapping("/group/{group}")
    public List<LessonView> byGroup(@PathVariable String group) { return findAll(group); }

    @GetMapping("/today")
    public List<LessonView> today() {
        return repository.findAll().stream().filter(lesson -> lesson.date.equals(LocalDate.now()))
                .sorted(Comparator.comparing(lesson -> lesson.startTime)).map(LessonView::from).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LessonView create(@Valid @RequestBody LessonInput input) {
        validateTimes(input);
        Lesson saved = repository.save(input.toLesson());
        log.info("Добавлено занятие id={}, group={}", saved.id, saved.groupName);
        return LessonView.from(saved);
    }

    @PutMapping("/{id}")
    public LessonView update(@PathVariable long id, @Valid @RequestBody LessonInput input) {
        validateTimes(input);
        Lesson lesson = requireLesson(id);
        lesson.subject = input.subject(); lesson.teacher = input.teacher(); lesson.groupName = input.groupName();
        lesson.room = input.room(); lesson.date = input.date(); lesson.startTime = input.startTime(); lesson.endTime = input.endTime();
        return LessonView.from(repository.save(lesson));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) { repository.delete(requireLesson(id)); }

    private Lesson requireLesson(long id) {
        return repository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Занятие не найдено"));
    }

    private void validateTimes(LessonInput input) {
        if (input.startTime() != null && input.endTime() != null && !input.startTime().isBefore(input.endTime()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Начало занятия должно быть раньше окончания");
    }

    public record LessonInput(@NotBlank String subject, @NotBlank String teacher, @NotBlank String groupName,
                              @NotBlank String room, @NotNull LocalDate date, @NotNull LocalTime startTime,
                              @NotNull LocalTime endTime) {
        Lesson toLesson() { return new Lesson(subject, teacher, groupName, room, date, startTime, endTime); }
    }
    public record LessonView(Long id, String subject, String teacher, String groupName, String room,
                             LocalDate date, LocalTime startTime, LocalTime endTime, DayOfWeek day, String time) {
        static LessonView from(Lesson lesson) {
            return new LessonView(lesson.id, lesson.subject, lesson.teacher, lesson.groupName, lesson.room,
                    lesson.date, lesson.startTime, lesson.endTime, lesson.date.getDayOfWeek(), lesson.startTime.toString());
        }
    }

    @Bean
    CommandLineRunner seedLessons(LessonRepository lessons) {
        return args -> {
            String[] groups = {"П", "Т", "ВД", "ИС", "СА"};
            String[] subjects = {"МДК. Системное программирование", "Разработка мобильных приложений", "ТРЗБД", "Численные методы"};
            String[] oldSubjects = {"Spring Framework", "Базы данных", "Микросервисная архитектура", "Тестирование ПО", "Проектный практикум"};
            LocalDate monday = LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.MONDAY));
            List<Lesson> existing = lessons.findAll();
            boolean migrateDemo = existing.isEmpty() || existing.stream().anyMatch(lesson -> "ИСП-42".equals(lesson.groupName));
            for (int i = 0; i < oldSubjects.length; i++) {
                final String oldSubject = oldSubjects[i];
                Lesson oldSeed = existing.stream().filter(lesson -> oldSubject.equals(lesson.subject) && "ИСП-42".equals(lesson.groupName))
                        .findFirst().orElse(null);
                if (oldSeed != null) {
                    oldSeed.subject = subjects[0]; oldSeed.groupName = groups[i]; oldSeed.date = monday;
                    oldSeed.startTime = LocalTime.of(9 + i, 0); oldSeed.endTime = oldSeed.startTime.plusMinutes(90);
                    lessons.save(oldSeed);
                }
            }
            if (migrateDemo) {
                for (int groupIndex = 0; groupIndex < groups.length; groupIndex++) {
                    for (int subjectIndex = 0; subjectIndex < subjects.length; subjectIndex++) {
                        String group = groups[groupIndex]; String subject = subjects[subjectIndex];
                        boolean present = lessons.findAll().stream().anyMatch(lesson -> group.equals(lesson.groupName) && subject.equals(lesson.subject));
                        if (!present) {
                            LocalTime start = LocalTime.of(9 + groupIndex, 0);
                            lessons.save(new Lesson(subject, "Елена Викторовна", group, "А-" + (310 + groupIndex),
                                    monday.plusDays(subjectIndex), start, start.plusMinutes(90)));
                        }
                    }
                }
            }
        };
    }
}

package ru.mpt.nexus.users;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private static final Logger log = LoggerFactory.getLogger(UserController.class);
    private final UserRepository repository;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public UserController(UserRepository repository) { this.repository = repository; }

    @GetMapping
    public List<UserView> findAll() { return repository.findAll().stream().map(UserView::from).toList(); }

    @GetMapping("/{id}")
    public UserView findById(@PathVariable long id) { return UserView.from(requireUser(id)); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserView create(@Valid @RequestBody CreateUser request) {
        if (repository.existsByEmailIgnoreCase(request.email())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email уже используется");
        }
        User user = repository.save(new User(request.name(), request.email(), encoder.encode(request.password()), request.role(), request.groupName()));
        log.info("Создан пользователь id={}, role={}", user.id, user.role);
        return UserView.from(user);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        repository.delete(requireUser(id));
        log.info("Удалён пользователь id={}", id);
    }

    private User requireUser(long id) {
        return repository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Пользователь не найден"));
    }

    public record UserView(Long id, String name, String email, String role, String groupName) {
        static UserView from(User user) { return new UserView(user.id, user.name, user.email, user.role, user.groupName); }
    }
    public record CreateUser(@NotBlank String name, @Email @NotBlank String email,
                             @NotBlank String password, @NotBlank String role, @NotBlank String groupName) {}

    @Bean
    CommandLineRunner seedUsers(UserRepository users) {
        return args -> {
            if (users.count() == 0) {
                users.save(new User("Алексей Морозов", "alexey@mpt.ru", encoder.encode("demo1234"), "Студент", "ИС"));
                users.save(new User("Мария Орлова", "maria@mpt.ru", encoder.encode("demo1234"), "Староста", "СА"));
                users.save(new User("Елена Викторовна", "elena@mpt.ru", encoder.encode("demo1234"), "Преподаватель", "П"));
            }
            users.findAll().forEach(user -> {
                String group = switch (user.email) {
                    case "alexey@mpt.ru" -> "ИСП-42".equals(user.groupName) ? "ИС" : null;
                    case "maria@mpt.ru" -> "ИСП-41".equals(user.groupName) ? "СА" : null;
                    case "elena@mpt.ru" -> "Кафедра ИТ".equals(user.groupName) ? "П" : null;
                    default -> null;
                };
                if (group != null) { user.groupName = group; users.save(user); }
            });
            if (users.existsByEmailIgnoreCase("alexey@mpt.ru")) {
                seedStudent(users, "Даниил Петров", "daniil@mpt.ru", "ВД");
                seedStudent(users, "Анна Белова", "anna@mpt.ru", "Т");
                seedStudent(users, "Илья Соколов", "ilya@mpt.ru", "П");
            }
        };
    }

    private void seedStudent(UserRepository users, String name, String email, String group) {
        if (!users.existsByEmailIgnoreCase(email))
            users.save(new User(name, email, encoder.encode("demo1234"), "Студент", group));
    }
}

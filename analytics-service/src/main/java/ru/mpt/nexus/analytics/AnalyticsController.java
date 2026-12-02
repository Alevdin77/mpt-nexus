package ru.mpt.nexus.analytics;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;

import java.time.Instant;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.List;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {
    private static final Logger log = LoggerFactory.getLogger(AnalyticsController.class);
    private final RestClient restClient;

    public AnalyticsController(@LoadBalanced RestClient.Builder builder) {
        this.restClient = builder.build();
    }

    @GetMapping("/summary")
    public Map<String, Object> summary() {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("users", count("http://USER-SERVICE/api/users"));
        result.put("lessons", count("http://SCHEDULE-SERVICE/api/schedules"));
        result.put("tickets", count("http://QUEUE-SERVICE/api/queue"));
        result.put("generatedAt", Instant.now());
        return result;
    }

    @GetMapping("/queue/{id}")
    public Map<String, Object> queueEstimate(@PathVariable long id) {
        Map<?, ?> queue = restClient.get().uri("http://QUEUE-SERVICE/api/queue/{id}", id)
                .retrieve().body(Map.class);
        if (queue == null) throw new IllegalStateException("Queue Service вернул пустой ответ");
        Object value = queue.get("entries");
        List<?> entries = value instanceof List<?> list ? list : List.of();
        long peopleBefore = entries.stream().filter(item -> item instanceof Map<?, ?> entry && "WAITING".equals(entry.get("status"))).count();
        int averageTime = 7;
        return Map.of("queueId", id, "peopleBefore", peopleBefore, "averageTime", averageTime,
                "estimatedTime", peopleBefore * averageTime, "unit", "minutes", "fallback", false);
    }

    private int count(String url) {
        try {
            Object response = restClient.get().uri(url).retrieve().body(Object.class);
            return response instanceof Collection<?> collection ? collection.size() : 0;
        } catch (Exception exception) {
            log.warn("Источник аналитики недоступен: {}", url);
            return 0;
        }
    }
}

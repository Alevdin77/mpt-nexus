package ru.mpt.nexus.queue;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.client.circuitbreaker.CircuitBreakerFactory;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class QueueAnalyticsService {
    private static final Logger log = LoggerFactory.getLogger(QueueAnalyticsService.class);
    private final RestClient restClient;
    private final CircuitBreakerFactory<?, ?> breakers;

    public QueueAnalyticsService(@LoadBalanced RestClient.Builder builder, CircuitBreakerFactory<?, ?> breakers) {
        this.restClient = builder.build(); this.breakers = breakers;
    }

    public Object estimate(long queueId) {
        return breakers.create("analyticsService").run(() -> restClient.get()
                        .uri("http://ANALYTICS-SERVICE/api/analytics/queue/{id}", queueId)
                        .retrieve().body(Object.class),
                error -> {
                    log.warn("Analytics недоступен для очереди {}: {}", queueId, error.getMessage());
                    Map<String, Object> fallback = new LinkedHashMap<>();
                    fallback.put("queueId", queueId); fallback.put("estimatedTime", null);
                    fallback.put("message", "Аналитика временно недоступна"); fallback.put("fallback", true);
                    return fallback;
                });
    }
}

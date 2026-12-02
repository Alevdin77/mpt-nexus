package ru.mpt.nexus.gateway;

import org.springframework.cloud.client.discovery.DiscoveryClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/system")
public class SystemStatusController {
    private static final List<String> EXPECTED = List.of(
            "USER-SERVICE", "SCHEDULE-SERVICE", "QUEUE-SERVICE", "ANALYTICS-SERVICE"
    );
    private final DiscoveryClient discoveryClient;

    public SystemStatusController(DiscoveryClient discoveryClient) {
        this.discoveryClient = discoveryClient;
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        List<String> registered = discoveryClient.getServices().stream().map(String::toUpperCase).toList();
        List<Map<String, Object>> services = EXPECTED.stream().map(name -> Map.<String, Object>of(
                "name", name,
                "online", registered.contains(name),
                "instances", discoveryClient.getInstances(name).size()
        )).toList();
        return Map.of("gateway", "online", "checkedAt", Instant.now(), "services", services);
    }
}


package ru.mpt.nexus.queue;

import org.springframework.data.jpa.repository.JpaRepository;

public interface QueueRepository extends JpaRepository<ServiceQueue, Long> {}

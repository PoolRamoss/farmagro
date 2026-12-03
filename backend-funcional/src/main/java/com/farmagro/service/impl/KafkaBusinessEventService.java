package com.farmagro.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.producer.Producer;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.apache.kafka.common.KafkaException;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.stereotype.Service;
import com.farmagro.config.BusinessEventConfig;
import com.farmagro.dto.BusinessEventDTO;
import com.farmagro.service.BusinessEventService;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadFactory;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;

@Slf4j
@Service
@ConditionalOnExpression(BusinessEventConfig.EVENTS_ENABLED)
public class KafkaBusinessEventService implements BusinessEventService, DisposableBean {

    static final int QUEUE_CAPACITY = 500;
    private static final int SINGLE_THREAD = 1;
    private static final long NO_KEEP_ALIVE = 0L;
    private static final String THREAD_NAME = "business-events";
    private static final Duration CLOSE_TIMEOUT = Duration.ofSeconds(2);

    private final Supplier<Producer<String, String>> producerFactory;
    private final ObjectMapper objectMapper;
    private final String topic;
    // Producer.send blocks while it waits for metadata, so it must not run on an event loop thread.
    private final ExecutorService executor = new ThreadPoolExecutor(SINGLE_THREAD, SINGLE_THREAD,
            NO_KEEP_ALIVE, TimeUnit.MILLISECONDS, new ArrayBlockingQueue<>(QUEUE_CAPACITY), daemonThreads());
    private volatile Producer<String, String> producer;

    public KafkaBusinessEventService(Supplier<Producer<String, String>> producerFactory,
                                     ObjectMapper objectMapper,
                                     @Value("${farmagro.events.topic}") String topic) {
        this.producerFactory = producerFactory;
        this.objectMapper = objectMapper;
        this.topic = topic;
    }

    @Override
    public Mono<Void> publish(BusinessEventDTO event) {
        return Mono.fromRunnable(() -> enqueue(event));
    }

    private void enqueue(BusinessEventDTO event) {
        try {
            executor.execute(() -> send(event));
        } catch (RejectedExecutionException exception) {
            log.warn("Business event {} dropped: the queue is full or closed", event.getEventType());
        }
    }

    private void send(BusinessEventDTO event) {
        try {
            String payload = objectMapper.writeValueAsString(event);
            currentProducer().send(new ProducerRecord<>(topic, event.getEntity(), payload),
                    (metadata, exception) -> logFailure(event, exception));
        } catch (JsonProcessingException | KafkaException exception) {
            logFailure(event, exception);
        }
    }

    // Created on first use: the backend starts before Kafka, and the client fails while its host does not resolve.
    private Producer<String, String> currentProducer() {
        if (producer == null) {
            producer = producerFactory.get();
        }
        return producer;
    }

    private void logFailure(BusinessEventDTO event, Exception exception) {
        if (exception != null) {
            log.warn("Business event {} not published: {}", event.getEventType(),
                    NestedExceptionUtils.getMostSpecificCause(exception).getMessage());
        }
    }

    private static ThreadFactory daemonThreads() {
        return task -> {
            Thread thread = new Thread(task, THREAD_NAME);
            thread.setDaemon(true);
            return thread;
        };
    }

    @Override
    public void destroy() {
        executor.shutdownNow();
        if (producer != null) {
            producer.close(CLOSE_TIMEOUT);
        }
    }
}

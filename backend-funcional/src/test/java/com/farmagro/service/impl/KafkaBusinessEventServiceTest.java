package com.farmagro.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.kafka.clients.producer.Callback;
import org.apache.kafka.clients.producer.MockProducer;
import org.apache.kafka.clients.producer.Producer;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.apache.kafka.common.KafkaException;
import org.apache.kafka.common.errors.TimeoutException;
import org.apache.kafka.common.serialization.StringSerializer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.converter.json.Jackson2ObjectMapperBuilder;
import com.farmagro.dto.BusinessEventDTO;
import com.farmagro.util.BusinessEvents;
import reactor.test.StepVerifier;

import java.time.Duration;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Supplier;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTimeoutPreemptively;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class KafkaBusinessEventServiceTest {

    private static final String TOPIC = "eventos-negocio";
    private static final String USER_ID = "PER024";
    private static final int CREATED = 201;
    private static final int FIRST_RECORD = 0;
    private static final int ONE_RECORD = 1;
    private static final int TWO_ATTEMPTS = 2;
    private static final int THREE_SENDS = 3;
    private static final int CALLBACK_POSITION = 1;
    // The single publisher thread holds one event while the queue fills, so capacity + 1 fit.
    private static final int ACCEPTED_EVENTS = KafkaBusinessEventService.QUEUE_CAPACITY + 1;
    private static final int EVENTS_OVER_CAPACITY = KafkaBusinessEventService.QUEUE_CAPACITY * 2;
    private static final long WAIT_MS = 3_000;
    private static final long POLL_MS = 20;
    private static final Duration QUICK = Duration.ofSeconds(2);

    private final ObjectMapper objectMapper = Jackson2ObjectMapperBuilder.json().build();
    private final MockProducer<String, String> broker =
            new MockProducer<>(true, null, new StringSerializer(), new StringSerializer());
    private KafkaBusinessEventService service;

    @AfterEach
    void closeService() {
        service.destroy();
    }

    @Test
    @DisplayName("The event is sent to the topic as JSON, keyed by its entity")
    void eventShouldBeSentAsJsonKeyedByEntity() throws Exception {
        service = serviceWith(() -> broker);

        publish(BusinessEvents.fromRequest(HttpMethod.POST, "/api/v1/sales", CREATED).orElseThrow());

        ProducerRecord<String, String> sent = awaitRecord();
        assertEquals(TOPIC, sent.topic());
        assertEquals("sales", sent.key());
        JsonNode json = objectMapper.readTree(sent.value());
        assertEquals("sales.create", json.get("event_type").asText());
        assertEquals("POST", json.get("method").asText());
        assertEquals("/api/v1/sales", json.get("path").asText());
        assertEquals(CREATED, json.get("status").asInt());
        assertTrue(json.get("user").isNull());
        assertTrue(json.get("event_id").isTextual());
        assertTrue(json.get("timestamp").asText().endsWith("Z"));
    }

    @Test
    @DisplayName("A producer that cannot be created is retried with the next event")
    void failedProducerCreationShouldBeRetried() throws Exception {
        AtomicInteger attempts = new AtomicInteger();
        service = serviceWith(() -> {
            if (attempts.incrementAndGet() == ONE_RECORD) {
                throw new KafkaException("No resolvable bootstrap urls");
            }
            return broker;
        });

        publish(login());
        publish(login());

        awaitRecord();
        assertEquals(TWO_ATTEMPTS, attempts.get());
        assertEquals(ONE_RECORD, broker.history().size());
    }

    @Test
    @DisplayName("A send that throws or is rejected by the broker does not stop the following events")
    void failedSendsShouldNotStopTheFollowingEvents() {
        Producer<String, String> producer = mockProducer();
        when(producer.send(any(), any()))
                .thenThrow(new TimeoutException("Topic not present in metadata"))
                .thenAnswer(invocation -> {
                    Callback callback = invocation.getArgument(CALLBACK_POSITION);
                    callback.onCompletion(null, new TimeoutException("Delivery expired"));
                    return null;
                })
                .thenReturn(null);
        service = serviceWith(() -> producer);

        publish(login());
        publish(login());
        publish(login());

        verify(producer, timeout(WAIT_MS).times(THREE_SENDS)).send(any(), any());
    }

    @Test
    @DisplayName("With a blocked broker publishing stays immediate and the surplus events are dropped")
    void blockedBrokerShouldNeverBlockTheCaller() {
        CountDownLatch release = new CountDownLatch(ONE_RECORD);
        Producer<String, String> blocked = mockProducer();
        when(blocked.send(any(), any())).thenAnswer(invocation -> {
            release.await();
            return null;
        });
        service = serviceWith(() -> blocked);

        assertTimeoutPreemptively(QUICK, () -> {
            for (int sent = 0; sent < EVENTS_OVER_CAPACITY; sent++) {
                publish(login());
            }
        });
        release.countDown();

        verify(blocked, timeout(WAIT_MS).times(ACCEPTED_EVENTS)).send(any(), any());
    }

    @Test
    @DisplayName("Closing the service closes the producer and later events are ignored without an error")
    void closedServiceShouldIgnoreEvents() {
        Producer<String, String> producer = mockProducer();
        service = serviceWith(() -> producer);
        publish(login());
        verify(producer, timeout(WAIT_MS)).send(any(), any());

        service.destroy();
        publish(login());

        verify(producer).close(any(Duration.class));
    }

    @SuppressWarnings("unchecked")
    private Producer<String, String> mockProducer() {
        return mock(Producer.class);
    }

    private KafkaBusinessEventService serviceWith(Supplier<Producer<String, String>> producerFactory) {
        return new KafkaBusinessEventService(producerFactory, objectMapper, TOPIC);
    }

    private BusinessEventDTO login() {
        return BusinessEvents.login(USER_ID);
    }

    private void publish(BusinessEventDTO event) {
        StepVerifier.create(service.publish(event)).verifyComplete();
    }

    private ProducerRecord<String, String> awaitRecord() throws InterruptedException {
        long deadline = System.currentTimeMillis() + WAIT_MS;
        while (broker.history().isEmpty() && System.currentTimeMillis() < deadline) {
            Thread.sleep(POLL_MS);
        }
        return broker.history().get(FIRST_RECORD);
    }
}

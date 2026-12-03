package com.farmagro.config;

import org.apache.kafka.clients.producer.KafkaProducer;
import org.apache.kafka.clients.producer.Producer;
import org.apache.kafka.clients.producer.ProducerConfig;
import org.apache.kafka.common.serialization.StringSerializer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Map;
import java.util.function.Supplier;

@Configuration
public class BusinessEventConfig {

    // An empty KAFKA_BOOTSTRAP_SERVERS counts as not defined.
    private static final String NO_BOOTSTRAP_SERVERS = "'${farmagro.events.bootstrap-servers:}'.isBlank()";
    public static final String EVENTS_DISABLED = NO_BOOTSTRAP_SERVERS;
    public static final String EVENTS_ENABLED = "!" + NO_BOOTSTRAP_SERVERS;

    private static final String CLIENT_ID = "farmagro-backend";
    // Short limits: an event is worth little once it is late, and the publisher uses a single thread.
    private static final int MAX_BLOCK_MS = 2_000;
    private static final int REQUEST_TIMEOUT_MS = 3_000;
    private static final int DELIVERY_TIMEOUT_MS = 5_000;
    private static final int RECONNECT_BACKOFF_MAX_MS = 10_000;
    private static final long BUFFER_MEMORY_BYTES = 4L * 1024 * 1024;

    @Bean
    @ConditionalOnExpression(EVENTS_ENABLED)
    public Supplier<Producer<String, String>> businessEventProducerFactory(
            @Value("${farmagro.events.bootstrap-servers}") String bootstrapServers) {
        return () -> new KafkaProducer<>(producerSettings(bootstrapServers));
    }

    private Map<String, Object> producerSettings(String bootstrapServers) {
        return Map.of(
                ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, bootstrapServers,
                ProducerConfig.CLIENT_ID_CONFIG, CLIENT_ID,
                ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG, StringSerializer.class,
                ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, StringSerializer.class,
                ProducerConfig.MAX_BLOCK_MS_CONFIG, MAX_BLOCK_MS,
                ProducerConfig.REQUEST_TIMEOUT_MS_CONFIG, REQUEST_TIMEOUT_MS,
                ProducerConfig.DELIVERY_TIMEOUT_MS_CONFIG, DELIVERY_TIMEOUT_MS,
                ProducerConfig.RECONNECT_BACKOFF_MAX_MS_CONFIG, RECONNECT_BACKOFF_MAX_MS,
                ProducerConfig.BUFFER_MEMORY_CONFIG, BUFFER_MEMORY_BYTES);
    }
}

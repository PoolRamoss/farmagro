package com.farmagro.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import com.farmagro.dto.BusinessEventDTO;
import com.farmagro.service.BusinessEventService;
import com.farmagro.service.impl.DisabledBusinessEventService;
import com.farmagro.service.impl.KafkaBusinessEventService;
import com.farmagro.util.BusinessEvents;
import reactor.test.StepVerifier;

import static org.assertj.core.api.Assertions.assertThat;

class BusinessEventConfigTest {

    private static final String BOOTSTRAP_PROPERTY = "farmagro.events.bootstrap-servers=";
    private static final String TOPIC_PROPERTY = "farmagro.events.topic=eventos-negocio";
    private static final String UNRESOLVABLE_BROKER = "kafka-0.kafka.farmagro.invalid:9092";

    private final ApplicationContextRunner contextRunner = new ApplicationContextRunner()
            .withBean(ObjectMapper.class)
            .withUserConfiguration(BusinessEventConfig.class, BusinessEventWebFilter.class,
                    KafkaBusinessEventService.class, DisabledBusinessEventService.class)
            .withPropertyValues(TOPIC_PROPERTY);

    @Test
    @DisplayName("Without the property the feature is off and events are ignored")
    void undefinedBootstrapServersShouldDisableTheFeature() {
        contextRunner.run(context -> {
            assertThat(context).hasSingleBean(DisabledBusinessEventService.class)
                    .doesNotHaveBean(KafkaBusinessEventService.class)
                    .doesNotHaveBean(BusinessEventWebFilter.class);
            StepVerifier.create(context.getBean(BusinessEventService.class).publish(event())).verifyComplete();
        });
    }

    @ParameterizedTest
    @DisplayName("A blank value counts as not defined")
    @ValueSource(strings = {"", "  "})
    void blankBootstrapServersShouldDisableTheFeature(String value) {
        contextRunner.withPropertyValues(BOOTSTRAP_PROPERTY + value).run(context ->
                assertThat(context).hasSingleBean(DisabledBusinessEventService.class)
                        .doesNotHaveBean(BusinessEventWebFilter.class));
    }

    @Test
    @DisplayName("With a broker that does not resolve yet the application starts and accepts events")
    void unresolvableBrokerShouldNotPreventTheStart() {
        contextRunner.withPropertyValues(BOOTSTRAP_PROPERTY + UNRESOLVABLE_BROKER).run(context -> {
            assertThat(context).hasNotFailed()
                    .hasSingleBean(KafkaBusinessEventService.class)
                    .hasSingleBean(BusinessEventWebFilter.class)
                    .doesNotHaveBean(DisabledBusinessEventService.class);
            StepVerifier.create(context.getBean(BusinessEventService.class).publish(event())).verifyComplete();
        });
    }

    private BusinessEventDTO event() {
        return BusinessEvents.login("PER024");
    }
}

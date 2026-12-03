package com.farmagro.service.impl;

import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.stereotype.Service;
import com.farmagro.config.BusinessEventConfig;
import com.farmagro.dto.BusinessEventDTO;
import com.farmagro.service.BusinessEventService;
import reactor.core.publisher.Mono;

@Service
@ConditionalOnExpression(BusinessEventConfig.EVENTS_DISABLED)
public class DisabledBusinessEventService implements BusinessEventService {

    @Override
    public Mono<Void> publish(BusinessEventDTO event) {
        return Mono.empty();
    }
}

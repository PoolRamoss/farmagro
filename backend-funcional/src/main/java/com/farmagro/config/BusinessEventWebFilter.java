package com.farmagro.config;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import com.farmagro.service.BusinessEventService;
import com.farmagro.util.BusinessEvents;
import reactor.core.publisher.Mono;

import java.util.Objects;

@Component
@ConditionalOnExpression(BusinessEventConfig.EVENTS_ENABLED)
@RequiredArgsConstructor
public class BusinessEventWebFilter implements WebFilter {

    private final BusinessEventService businessEventService;

    // A failed request ends the chain with an error, so it never reaches the publication.
    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        return chain.filter(exchange).then(Mono.defer(() -> publish(exchange)));
    }

    private Mono<Void> publish(ServerWebExchange exchange) {
        ServerHttpRequest request = exchange.getRequest();
        HttpStatusCode status = Objects.requireNonNullElse(exchange.getResponse().getStatusCode(), HttpStatus.OK);
        if (!status.is2xxSuccessful()) {
            return Mono.empty();
        }
        return Mono.justOrEmpty(BusinessEvents.fromRequest(request.getMethod(),
                        request.getPath().pathWithinApplication().value(), status.value()))
                .flatMap(businessEventService::publish);
    }
}

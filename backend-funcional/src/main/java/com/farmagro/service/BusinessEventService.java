package com.farmagro.service;

import com.farmagro.dto.BusinessEventDTO;
import reactor.core.publisher.Mono;


public interface BusinessEventService {


    // Best effort: completes without waiting for the broker and never fails the request that produced the event.
    Mono<Void> publish(BusinessEventDTO event);
}

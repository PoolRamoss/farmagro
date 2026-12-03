package com.farmagro.service.impl;

import com.farmagro.util.RecordStatusFilter;
import reactor.core.publisher.Flux;

import java.util.function.Function;
import java.util.function.Supplier;

final class RecordStatusSourceSupport {

    private RecordStatusSourceSupport() {
        throw new UnsupportedOperationException("Utility class cannot be instantiated");
    }

    static <T> Flux<T> select(RecordStatusFilter filter, Supplier<Flux<T>> findAll,
                              Function<Boolean, Flux<T>> findByStatus) {
        return switch (filter) {
            case ACTIVE -> findByStatus.apply(Boolean.TRUE);
            case INACTIVE -> findByStatus.apply(Boolean.FALSE);
            case ALL -> findAll.get();
        };
    }
}

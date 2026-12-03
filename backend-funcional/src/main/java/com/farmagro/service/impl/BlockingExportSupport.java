package com.farmagro.service.impl;

import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.util.List;
import java.util.concurrent.Callable;

final class BlockingExportSupport {

    @FunctionalInterface
    interface ListTask<T, R> {
        R apply(List<T> items) throws Exception;
    }

    private BlockingExportSupport() {
    }

    static <R> Mono<R> onBoundedElastic(Callable<R> task) {
        return Mono.fromCallable(task).subscribeOn(Schedulers.boundedElastic());
    }

    // The scheduler covers the whole chain, so the source is also subscribed on boundedElastic.
    static <T, R> Mono<R> onBoundedElastic(Flux<T> source, ListTask<T, R> task) {
        return source.collectList()
                .flatMap(items -> Mono.fromCallable(() -> task.apply(items)))
                .subscribeOn(Schedulers.boundedElastic());
    }
}

package com.farmagro.service.impl;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Slf4j
final class ExportFailureSupport {

    private ExportFailureSupport() {
    }

    // The client gets a stable message; the cause stays in the exception chain and the log.
    static ResponseStatusException exportFailure(String message, Throwable cause) {
        log.error(message, cause);
        return new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, message, cause);
    }
}

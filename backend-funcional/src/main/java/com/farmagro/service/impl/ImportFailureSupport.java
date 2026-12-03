package com.farmagro.service.impl;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Slf4j
final class ImportFailureSupport {

    private ImportFailureSupport() {
    }

    // A status chosen while reading the file already explains itself; any other failure gets a stable message.
    static ResponseStatusException importFailure(String message, Throwable cause) {
        if (cause instanceof ResponseStatusException statusException) {
            return statusException;
        }
        log.warn(message, cause);
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message, cause);
    }
}

package com.farmagro.rest;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonPropertyOrder;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.ObjectWriter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.web.reactive.error.ErrorWebExceptionHandler;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.support.WebExchangeBindException;
import org.springframework.web.server.ServerWebInputException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Component
@Order(GlobalExceptionHandlerRest.HANDLER_ORDER)
public class GlobalExceptionHandlerRest implements ErrorWebExceptionHandler {

    // Order -2 runs before Spring Boot's default handler (-1), so clients get these Spanish messages.
    static final int HANDLER_ORDER = -2;
    private static final String INTERNAL_ERROR_MESSAGE = "Error interno del servidor";
    private static final String DUPLICATE_VALUE_MESSAGE =
            "Ya existe un registro con ese valor único (por ejemplo, número de comprobante, registro sanitario o código de barras)";
    private static final String BUSY_MESSAGE =
            "Otra operación está usando los mismos datos en este momento; vuelva a intentarlo";
    private static final String INVALID_INPUT_MESSAGE =
            "La solicitud tiene datos con formato o tipo incorrecto, o le falta un parámetro obligatorio";
    private static final String INVALID_FIELD_VALUE_MESSAGE = "Valor no válido para el campo ";
    private static final String VALIDATION_ERROR_SEPARATOR = "; ";
    private static final ObjectWriter ERROR_BODY_WRITER = new ObjectMapper().writerFor(ErrorBody.class);

    // JSON error body read by the web and mobile clients; errorId only appears on unhandled errors.
    @JsonPropertyOrder({"timestamp", "status", "error", "message", "errorId", "path"})
    record ErrorBody(String timestamp, int status, String error, String message,
                     @JsonInclude(JsonInclude.Include.NON_NULL) String errorId, String path) {
    }

    @Override
    public Mono<Void> handle(ServerWebExchange serverWebExchange, Throwable exception) {
        if (serverWebExchange.getResponse().isCommitted()) {
            log.warn("Response already committed, skipping error handling for {}",
                    serverWebExchange.getRequest().getPath());
            return Mono.error(exception);
        }
        HttpStatus status = determineHttpStatus(exception);
        String message = Objects.requireNonNullElse(
                extractErrorMessage(exception, serverWebExchange, status), INTERNAL_ERROR_MESSAGE);
        String errorId = isUnhandled(status, exception) ? logUnhandledError(serverWebExchange, exception) : null;
        return writeErrorResponse(serverWebExchange, status,
                buildErrorBody(serverWebExchange, status, message, errorId));
    }

    private boolean isUnhandled(HttpStatus status, Throwable exception) {
        return status == HttpStatus.INTERNAL_SERVER_ERROR && !(exception instanceof ResponseStatusException);
    }

    // The client only gets this id; the log line with the same id keeps the real cause.
    private String logUnhandledError(ServerWebExchange serverWebExchange, Throwable exception) {
        String errorId = UUID.randomUUID().toString();
        log.error("Unhandled error {} at {}: ", errorId, serverWebExchange.getRequest().getPath(), exception);
        return errorId;
    }

    private HttpStatus determineHttpStatus(Throwable exception) {
        if (exception instanceof WebExchangeBindException || exception instanceof ServerWebInputException) {
            return HttpStatus.BAD_REQUEST;
        } else if (exception instanceof DataIntegrityViolationException
                || exception instanceof PessimisticLockingFailureException
                || exception instanceof OptimisticLockingFailureException) {
            return HttpStatus.CONFLICT;
        } else if (exception instanceof ResponseStatusException statusException) {
            return HttpStatus.valueOf(statusException.getStatusCode().value());
        } else {
            return HttpStatus.INTERNAL_SERVER_ERROR;
        }
    }

    private String extractErrorMessage(Throwable exception, ServerWebExchange serverWebExchange, HttpStatus status) {
        if (exception instanceof WebExchangeBindException bindingException) {
            return buildValidationErrorMessage(bindingException);
        } else if (exception instanceof ServerWebInputException inputException) {
            // Spring's reason is technical English ("Type mismatch"...): log it only.
            log.warn("Invalid input at {}: {}", serverWebExchange.getRequest().getPath(), inputException.getMessage());
            return INVALID_INPUT_MESSAGE;
        } else if (exception instanceof ResponseStatusException statusException) {
            String message = statusException.getReason() != null ? statusException.getReason() : statusException.getMessage();
            log.warn("HTTP status exception {} at {}: {}", status, serverWebExchange.getRequest().getPath(), message);
            return message;
        } else if (exception instanceof PessimisticLockingFailureException
                || exception instanceof OptimisticLockingFailureException) {
            log.warn("Lock conflict at {}: {}", serverWebExchange.getRequest().getPath(), exception.getMessage());
            return BUSY_MESSAGE;
        } else if (exception instanceof DataIntegrityViolationException) {
            log.warn("Data integrity conflict at {}: {}", serverWebExchange.getRequest().getPath(), exception.getMessage());
            return DUPLICATE_VALUE_MESSAGE;
        } else {
            return INTERNAL_ERROR_MESSAGE;
        }
    }

    private String buildValidationErrorMessage(WebExchangeBindException bindingException) {
        return bindingException.getBindingResult()
                .getAllErrors()
                .stream()
                // Conversion failures have no Spanish message: name the field instead.
                .map(error -> error instanceof FieldError fieldError && fieldError.isBindingFailure()
                        ? INVALID_FIELD_VALUE_MESSAGE + fieldError.getField()
                        : error.getDefaultMessage())
                .collect(Collectors.joining(VALIDATION_ERROR_SEPARATOR));
    }

    private ErrorBody buildErrorBody(ServerWebExchange serverWebExchange, HttpStatus status, String message,
                                     String errorId) {
        return new ErrorBody(LocalDateTime.now().toString(), status.value(), status.getReasonPhrase(), message,
                errorId, serverWebExchange.getRequest().getPath().value());
    }

    private Mono<Void> writeErrorResponse(ServerWebExchange serverWebExchange, HttpStatus status, ErrorBody body) {
        ServerHttpResponse response = serverWebExchange.getResponse();
        response.setStatusCode(status);
        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);
        return response.writeWith(Mono.fromCallable(() -> response.bufferFactory().wrap(toJson(body))));
    }

    private byte[] toJson(ErrorBody body) throws JsonProcessingException {
        return ERROR_BODY_WRITER.writeValueAsBytes(body);
    }
}

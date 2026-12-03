package com.farmagro.rest;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@ExtendWith(OutputCaptureExtension.class)
class GlobalExceptionHandlerErrorIdTest {

    private static final Duration TIMEOUT = Duration.ofSeconds(5);
    private static final String PATH = "/api/v1/items/500";
    private static final String UUID_PATTERN = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
    private static final List<String> ORIGINAL_FIELDS = List.of("timestamp", "status", "error", "message", "path");

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    @DisplayName("An unhandled error keeps the generic message and adds an id that is also logged")
    void unhandledErrorShouldCarryATraceableId(CapturedOutput output) throws Exception {
        JsonNode body = handle(new IllegalStateException("internal detail"));

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR.value(), body.get("status").asInt());
        assertEquals("Error interno del servidor", body.get("message").asText());
        ORIGINAL_FIELDS.forEach(field -> assertTrue(body.has(field), field));
        String errorId = body.get("errorId").asText();
        assertTrue(errorId.matches(UUID_PATTERN), errorId);
        assertTrue(output.getOut().contains(errorId), "the log line does not carry the error id");
        assertFalse(body.toString().contains("internal detail"), "the response exposes the internal cause");
    }

    @Test
    @DisplayName("Business errors keep their original body, without an error id")
    void businessErrorShouldKeepItsBody() throws Exception {
        JsonNode body = handle(new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dato no válido"));

        assertEquals(HttpStatus.BAD_REQUEST.value(), body.get("status").asInt());
        assertEquals("Dato no válido", body.get("message").asText());
        assertEquals(ORIGINAL_FIELDS.size(), body.size());
        assertFalse(body.has("errorId"));
    }

    private JsonNode handle(Throwable exception) throws Exception {
        MockServerWebExchange exchange = MockServerWebExchange.from(MockServerHttpRequest.patch(PATH));
        new GlobalExceptionHandlerRest().handle(exchange, exception).block(TIMEOUT);
        return objectMapper.readTree(exchange.getResponse().getBodyAsString().block(TIMEOUT));
    }
}

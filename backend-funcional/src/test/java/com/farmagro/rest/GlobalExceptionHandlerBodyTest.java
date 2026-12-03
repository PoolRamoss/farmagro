package com.farmagro.rest;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

// Pins the JSON error body that the web and mobile clients read: field names, order, values and escaping.
class GlobalExceptionHandlerBodyTest {

    private static final Duration TIMEOUT = Duration.ofSeconds(5);
    private static final String PATH = "/api/v1/items/7";
    private static final List<String> BUSINESS_ERROR_FIELDS =
            List.of("timestamp", "status", "error", "message", "path");
    private static final List<String> UNHANDLED_ERROR_FIELDS =
            List.of("timestamp", "status", "error", "message", "errorId", "path");
    private static final String MESSAGE_WITH_SPECIAL_CHARACTERS =
            "Código \"F001\" inválido\\revise:\n\tlínea 2\r\fsección\b ñandú";

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    @DisplayName("A business error answers JSON with its status, reason, message and path in a fixed order")
    void businessErrorBodyShouldKeepItsFieldsAndOrder() throws Exception {
        MockServerWebExchange exchange = handle(new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe"));
        JsonNode body = readBody(exchange);

        assertEquals(HttpStatus.NOT_FOUND, exchange.getResponse().getStatusCode());
        assertEquals(MediaType.APPLICATION_JSON, exchange.getResponse().getHeaders().getContentType());
        assertEquals(BUSINESS_ERROR_FIELDS, fieldNames(body));
        assertEquals(HttpStatus.NOT_FOUND.value(), body.get("status").asInt());
        assertEquals(HttpStatus.NOT_FOUND.getReasonPhrase(), body.get("error").asText());
        assertEquals("No existe", body.get("message").asText());
        assertEquals(PATH, body.get("path").asText());
        assertTrue(LocalDateTime.parse(body.get("timestamp").asText()).isBefore(LocalDateTime.now().plusSeconds(1)));
    }

    @Test
    @DisplayName("An unhandled error places the error id between the message and the path")
    void unhandledErrorBodyShouldPlaceTheErrorIdBeforeThePath() throws Exception {
        JsonNode body = readBody(handle(new IllegalStateException("detail")));

        assertEquals(UNHANDLED_ERROR_FIELDS, fieldNames(body));
    }

    @Test
    @DisplayName("Quotes, backslashes, control characters and accents in the message reach the client unchanged")
    void messageWithSpecialCharactersShouldStayValidJson() throws Exception {
        JsonNode body = readBody(handle(new ResponseStatusException(HttpStatus.BAD_REQUEST,
                MESSAGE_WITH_SPECIAL_CHARACTERS)));

        assertEquals(MESSAGE_WITH_SPECIAL_CHARACTERS, body.get("message").asText());
    }

    private MockServerWebExchange handle(Throwable exception) {
        MockServerWebExchange exchange = MockServerWebExchange.from(MockServerHttpRequest.get(PATH));
        new GlobalExceptionHandlerRest().handle(exchange, exception).block(TIMEOUT);
        return exchange;
    }

    private JsonNode readBody(MockServerWebExchange exchange) throws Exception {
        return objectMapper.readTree(exchange.getResponse().getBodyAsString().block(TIMEOUT));
    }

    private static List<String> fieldNames(JsonNode body) {
        List<String> names = new ArrayList<>();
        body.fieldNames().forEachRemaining(names::add);
        return names;
    }
}

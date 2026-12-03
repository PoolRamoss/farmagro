package com.farmagro.util;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.http.HttpMethod;
import com.farmagro.dto.BusinessEventDTO;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class BusinessEventsTest {

    private static final int STATUS_OK = 200;
    private static final int STATUS_CREATED = 201;
    private static final String USER_ID = "PER024";

    @ParameterizedTest
    @DisplayName("Every write route maps to its entity and action")
    @CsvSource({
            "POST,/api/v1/persons,persons,create",
            "PUT,/api/v1/products/PRD001,products,update",
            "PATCH,/api/v1/suppliers/SUP001/delete,suppliers,delete",
            "PATCH,/api/v1/purchases/1/restore,purchases,restore",
            "PATCH,/api/v1/deliveries/1/cancel,deliveries,cancel",
            "PATCH,/api/v1/sales/1/pay,sales,pay",
            "POST,/api/v1/products/import,products,import",
            "DELETE,/api/v1/products/PRD001,products,delete"
    })
    void writeRoutesShouldMapToTheirEntityAndAction(String method, String path, String entity, String action) {
        BusinessEventDTO event = BusinessEvents.fromRequest(HttpMethod.valueOf(method), path, STATUS_OK).orElseThrow();

        assertEquals(entity, event.getEntity());
        assertEquals(action, event.getAction());
        assertEquals(entity + "." + action, event.getEventType());
        assertEquals(method, event.getMethod());
        assertEquals(path, event.getPath());
        assertEquals(STATUS_OK, event.getStatus());
        assertNull(event.getUser());
        assertNotNull(event.getTimestamp());
    }

    @ParameterizedTest
    @DisplayName("Reads, auth routes, other paths and a PATCH without an action produce no event")
    @CsvSource({
            "GET,/api/v1/persons",
            "OPTIONS,/api/v1/persons",
            "POST,/api/v1/auth/login",
            "POST,/actuator/health",
            "PATCH,/api/v1/persons"
    })
    void otherRequestsShouldProduceNoEvent(String method, String path) {
        assertTrue(BusinessEvents.fromRequest(HttpMethod.valueOf(method), path, STATUS_OK).isEmpty());
    }

    @Test
    @DisplayName("Login and register events carry the person id")
    void authEventsShouldCarryThePersonId() {
        BusinessEventDTO login = BusinessEvents.login(USER_ID);
        BusinessEventDTO register = BusinessEvents.register(USER_ID);

        assertEquals("auth.login", login.getEventType());
        assertEquals("/api/v1/auth/login", login.getPath());
        assertEquals(STATUS_OK, login.getStatus());
        assertEquals(USER_ID, login.getUser());
        assertEquals("auth.register", register.getEventType());
        assertEquals("/api/v1/auth/register", register.getPath());
        assertEquals(STATUS_CREATED, register.getStatus());
        assertEquals(USER_ID, register.getUser());
        assertNotEquals(login.getEventId(), register.getEventId());
    }
}

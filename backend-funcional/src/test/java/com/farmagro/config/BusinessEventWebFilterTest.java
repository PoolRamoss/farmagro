package com.farmagro.config;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.web.reactive.server.WebTestClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.dto.BusinessEventDTO;
import com.farmagro.service.BusinessEventService;
import reactor.core.publisher.Mono;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class BusinessEventWebFilterTest {

    private static final String ITEMS_PATH = "/api/v1/items";
    private static final String ITEM_PATH = ITEMS_PATH + "/{id}";
    private static final String DELETE_PATH = ITEM_PATH + "/delete";
    private static final String LOGIN_PATH = "/api/v1/auth/login";
    private static final String BODY = "done";
    private static final int ITEM_ID = 7;
    private static final int MISSING_ID = 404;
    private static final int BROKEN_ID = 500;

    private final BusinessEventService businessEventService = mock(BusinessEventService.class);
    private final WebTestClient client = WebTestClient.bindToController(new ItemRest())
            .webFilter(new BusinessEventWebFilter(businessEventService))
            .build();

    @RestController
    @RequestMapping("/api/v1")
    static class ItemRest {

        @GetMapping("/items")
        Mono<String> read() {
            return Mono.just(BODY);
        }

        @PostMapping("/items")
        @ResponseStatus(HttpStatus.CREATED)
        Mono<String> create() {
            return Mono.just(BODY);
        }

        @PutMapping("/items/{id}")
        Mono<ResponseEntity<String>> update(@PathVariable int id) {
            return Mono.just(ResponseEntity.status(id == ITEM_ID ? HttpStatus.OK : HttpStatus.BAD_REQUEST).body(BODY));
        }

        @PatchMapping("/items/{id}/delete")
        Mono<String> delete(@PathVariable int id) {
            return switch (id) {
                case MISSING_ID -> Mono.error(new ResponseStatusException(HttpStatus.NOT_FOUND));
                case BROKEN_ID -> Mono.error(new IllegalStateException());
                default -> Mono.just(BODY);
            };
        }

        @PostMapping("/auth/login")
        Mono<String> login() {
            return Mono.just(BODY);
        }
    }

    @BeforeEach
    void acceptEvents() {
        when(businessEventService.publish(any())).thenReturn(Mono.empty());
    }

    @Test
    @DisplayName("A successful creation is published with the status that the client received")
    void successfulCreationShouldBePublished() {
        client.post().uri(ITEMS_PATH).exchange().expectStatus().isCreated().expectBody(String.class).isEqualTo(BODY);

        BusinessEventDTO event = publishedEvent();
        assertEquals("items.create", event.getEventType());
        assertEquals(HttpStatus.CREATED.value(), event.getStatus());
    }

    @Test
    @DisplayName("A successful update or logical delete is published with its path")
    void successfulActionsShouldBePublished() {
        client.patch().uri(DELETE_PATH, ITEM_ID).exchange().expectStatus().isOk();

        BusinessEventDTO event = publishedEvent();
        assertEquals("items.delete", event.getEventType());
        assertEquals("/api/v1/items/7/delete", event.getPath());
    }

    @Test
    @DisplayName("Reads and the auth routes are left to other components")
    void readsAndAuthRoutesShouldNotBePublished() {
        client.get().uri(ITEMS_PATH).exchange().expectStatus().isOk();
        client.post().uri(LOGIN_PATH).exchange().expectStatus().isOk();

        verifyNoInteractions(businessEventService);
    }

    @Test
    @DisplayName("Client and server errors are not published")
    void failedRequestsShouldNotBePublished() {
        client.put().uri(ITEM_PATH, MISSING_ID).exchange().expectStatus().isBadRequest();
        client.patch().uri(DELETE_PATH, MISSING_ID).exchange().expectStatus().isNotFound();
        client.patch().uri(DELETE_PATH, BROKEN_ID).exchange().expectStatus().is5xxServerError();

        verifyNoInteractions(businessEventService);
    }

    private BusinessEventDTO publishedEvent() {
        ArgumentCaptor<BusinessEventDTO> captor = ArgumentCaptor.forClass(BusinessEventDTO.class);
        verify(businessEventService).publish(captor.capture());
        return captor.getValue();
    }
}

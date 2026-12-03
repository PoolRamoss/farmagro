package com.farmagro.util;

import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import com.farmagro.dto.BusinessEventDTO;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public final class BusinessEvents {

    private static final String API_PREFIX = "/api/v1/";
    private static final String PATH_SEPARATOR = "/";
    private static final String EVENT_TYPE_SEPARATOR = ".";
    private static final String AUTH_ENTITY = "auth";
    private static final String LOGIN_ACTION = "login";
    private static final String REGISTER_ACTION = "register";
    private static final String IMPORT_SEGMENT = "import";
    private static final String CREATE_ACTION = "create";
    private static final String UPDATE_ACTION = "update";
    private static final String DELETE_ACTION = "delete";
    private static final int ENTITY_ONLY = 1;

    private BusinessEvents() {
        throw new UnsupportedOperationException("Utility class cannot be instantiated");
    }

    public static BusinessEventDTO login(String userId) {
        return authEvent(LOGIN_ACTION, userId, HttpStatus.OK);
    }

    public static BusinessEventDTO register(String userId) {
        return authEvent(REGISTER_ACTION, userId, HttpStatus.CREATED);
    }

    // Empty for reads and for the auth routes, which publish their own event with the user id.
    public static Optional<BusinessEventDTO> fromRequest(HttpMethod method, String path, int status) {
        if (!path.startsWith(API_PREFIX)) {
            return Optional.empty();
        }
        List<String> segments = Arrays.asList(path.substring(API_PREFIX.length()).split(PATH_SEPARATOR));
        String entity = segments.getFirst();
        if (AUTH_ENTITY.equals(entity)) {
            return Optional.empty();
        }
        return actionOf(method, segments)
                .map(action -> event(entity, action, method, path, status).build());
    }

    private static Optional<String> actionOf(HttpMethod method, List<String> segments) {
        if (HttpMethod.POST.equals(method)) {
            return Optional.of(IMPORT_SEGMENT.equals(segments.getLast()) ? IMPORT_SEGMENT : CREATE_ACTION);
        }
        if (HttpMethod.PUT.equals(method)) {
            return Optional.of(UPDATE_ACTION);
        }
        if (HttpMethod.DELETE.equals(method)) {
            return Optional.of(DELETE_ACTION);
        }
        // Every PATCH route ends with its action: /{id}/delete, /{id}/restore, /{id}/cancel or /{id}/pay.
        if (HttpMethod.PATCH.equals(method) && segments.size() > ENTITY_ONLY) {
            return Optional.of(segments.getLast());
        }
        return Optional.empty();
    }

    private static BusinessEventDTO authEvent(String action, String userId, HttpStatus status) {
        String path = API_PREFIX + AUTH_ENTITY + PATH_SEPARATOR + action;
        return event(AUTH_ENTITY, action, HttpMethod.POST, path, status.value())
                .user(userId)
                .build();
    }

    private static BusinessEventDTO.BusinessEventDTOBuilder event(
            String entity, String action, HttpMethod method, String path, int status) {
        return BusinessEventDTO.builder()
                .eventId(UUID.randomUUID().toString())
                .eventType(entity + EVENT_TYPE_SEPARATOR + action)
                .entity(entity)
                .action(action)
                .method(method.name())
                .path(path)
                .status(status)
                .timestamp(Instant.now());
    }
}

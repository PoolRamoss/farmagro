package com.farmagro.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import lombok.Builder;
import lombok.Value;

import java.time.Instant;

@Value
@Builder
@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public class BusinessEventDTO {
    String eventId;
    String eventType;
    String entity;
    String action;
    String method;
    String path;
    // Person id; only known for login and register, because the API does not authenticate other requests.
    String user;
    int status;
    @JsonFormat(shape = JsonFormat.Shape.STRING)
    Instant timestamp;
}

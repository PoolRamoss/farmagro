package com.farmagro.model;

import lombok.*;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CustomerEmbedded {

    @Field("address")
    private String address;

    // Only the UBIGEO id is kept: that table lives in SQL Server, so the backend resolves it.
    @Field("ubigeo_id")
    private Integer geographicLocationId;

    @Field("status")
    private Boolean status;

    @Field("created_at")
    private LocalDateTime createdAt;

    @Field("updated_at")
    private LocalDateTime updatedAt;

    @Field("deleted_at")
    private LocalDateTime deletedAt;

    @Field("restored_at")
    private LocalDateTime restoredAt;
}

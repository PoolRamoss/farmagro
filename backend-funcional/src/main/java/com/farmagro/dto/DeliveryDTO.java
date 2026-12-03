package com.farmagro.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.*;
import com.farmagro.util.FieldLengths;
import com.farmagro.util.FieldPatterns;
import lombok.*;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DeliveryDTO {

    private Integer idDelivery;

    @NotBlank(message = "El tipo de entrega es obligatorio")
    @Pattern(regexp = FieldPatterns.DELIVERY_TYPE,
            message = "El tipo de entrega debe ser: Delivery, Pickup o Courier")
    private String deliveryType;

    @NotBlank(message = "La referencia es obligatoria")
    @Size(max = FieldLengths.DELIVERY_REFERENCE,
            message = "La referencia no puede superar los " + FieldLengths.DELIVERY_REFERENCE + " caracteres")
    private String reference;

    @Size(max = FieldLengths.DELIVERY_ADDRESS,
            message = "La dirección no puede superar los " + FieldLengths.DELIVERY_ADDRESS + " caracteres")
    private String deliveryAddress;

    @NotNull(message = "El id de geographicLocation es obligatorio")
    @JsonProperty("ubigeoId")
    @JsonAlias("geographicLocationId")
    private Integer geographicLocationId;

    @NotNull(message = "La fecha programada es obligatoria")
    private LocalDateTime scheduledDate;

    private LocalDateTime actualDate;

    @Pattern(regexp = FieldPatterns.DELIVERY_STATUS,
            message = "El estado debe ser: DELIVERED, PENDING, ON_THE_WAY o CANCELLED")
    private String status;

    @Size(max = FieldLengths.DELIVERY_NOTES,
            message = "Las notas no pueden superar los " + FieldLengths.DELIVERY_NOTES + " caracteres")
    private String notes;

    @NotNull(message = "El id de venta es obligatorio")
    private Integer saleId;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime deletedAt;
    private LocalDateTime restoredAt;
}

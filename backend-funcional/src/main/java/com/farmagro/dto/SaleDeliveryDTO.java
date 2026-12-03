package com.farmagro.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import com.farmagro.util.FieldLengths;
import com.farmagro.util.FieldPatterns;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SaleDeliveryDTO {

    @NotBlank(message = "El tipo de entrega es obligatorio")
    @Pattern(regexp = FieldPatterns.ORDER_DELIVERY_TYPE,
            message = "El tipo de entrega del pedido debe ser Delivery o Pickup")
    private String deliveryType;

    @Size(max = FieldLengths.DELIVERY_ADDRESS,
            message = "La dirección no puede superar los " + FieldLengths.DELIVERY_ADDRESS + " caracteres")
    private String deliveryAddress;

    @Size(max = FieldLengths.DELIVERY_REFERENCE,
            message = "La referencia no puede superar los " + FieldLengths.DELIVERY_REFERENCE + " caracteres")
    private String reference;

    @NotNull(message = "El distrito (ubigeo) de la entrega es obligatorio")
    @JsonProperty("ubigeoId")
    @JsonAlias("geographicLocationId")
    private Integer geographicLocationId;

    private LocalDateTime scheduledDate;
}

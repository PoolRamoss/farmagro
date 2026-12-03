package com.farmagro.dto;

import com.farmagro.util.AppConstants;
import com.farmagro.util.FieldLengths;
import com.farmagro.util.FieldPatterns;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SupplierDTO {

    
    @Pattern(regexp = AppConstants.SUPPLIER_ID_PATTERN,
            message = "El id debe tener el formato SUP seguido de " + AppConstants.MIN_ID_DIGITS + " a "
                    + AppConstants.MAX_ID_DIGITS + " dígitos (ej: SUP001)")
    private String id;

    @NotBlank(message = "El tipo de documento es obligatorio")
    @Pattern(regexp = FieldPatterns.SUPPLIER_DOCUMENT_TYPE, message = "El tipo de documento debe ser RUC, DNI o CE")
    private String documentType;

    @NotBlank(message = "El número de documento es obligatorio")
    @Size(max = FieldLengths.SUPPLIER_DOCUMENT_NUMBER,
            message = "El número de documento no puede superar los " + FieldLengths.SUPPLIER_DOCUMENT_NUMBER
                    + " caracteres")
    private String documentNumber;

    @NotBlank(message = "La razón social es obligatoria")
    @Size(max = FieldLengths.SUPPLIER_BUSINESS_NAME,
            message = "La razón social no puede superar los " + FieldLengths.SUPPLIER_BUSINESS_NAME + " caracteres")
    private String businessName;

    @Size(max = FieldLengths.SUPPLIER_CONTACT_NAME,
            message = "El nombre de contacto no puede superar los " + FieldLengths.SUPPLIER_CONTACT_NAME
                    + " caracteres")
    private String contactName;

    @NotBlank(message = "El teléfono es obligatorio")
    @Pattern(regexp = FieldPatterns.PHONE,
            message = "El teléfono debe tener exactamente " + FieldPatterns.PHONE_DIGITS + " dígitos")
    private String phone;

    @NotBlank(message = "El correo electrónico es obligatorio")
    @Email(message = "El formato del correo electrónico no es válido")
    @Size(max = FieldLengths.SUPPLIER_EMAIL)
    private String email;

    @NotBlank(message = "La dirección es obligatoria")
    @Size(max = FieldLengths.SUPPLIER_ADDRESS)
    private String address;

    
    @NotNull(message = "El ubigeo es obligatorio")
    @JsonProperty("ubigeoId")
    @JsonAlias("geographicLocationId")
    private Integer geographicLocationId;

    
    private List<String> productCategories;

    
    private Map<String, Object> certifications;

    
    private Boolean status;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime deletedAt;
    private LocalDateTime restoredAt;
}

package com.farmagro.dto;

import com.farmagro.util.AppConstants;
import com.farmagro.util.FieldLengths;
import com.farmagro.util.FieldPatterns;

import jakarta.validation.Valid;
import com.farmagro.model.PersonRole;
import jakarta.validation.constraints.*;
import lombok.*;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PersonDTO {

    @Pattern(regexp = AppConstants.PERSON_ID_PATTERN,
            message = "El id debe tener el formato PER seguido de al menos " + AppConstants.MIN_ID_DIGITS
                    + " dígitos (ej: PER001)")
    private String id;

    @NotBlank(message = "El tipo de documento es obligatorio")
    @Pattern(regexp = FieldPatterns.PERSON_DOCUMENT_TYPE,
            message = "El tipo de documento debe ser DNI, CE, RUC o PAS")
    private String documentType;

    @NotBlank(message = "El número de documento es obligatorio")
    @Size(max = FieldLengths.PERSON_DOCUMENT_NUMBER,
            message = "El número de documento no puede superar los " + FieldLengths.PERSON_DOCUMENT_NUMBER
                    + " caracteres")
    private String documentNumber;

    @NotBlank(message = "Los nombres son obligatorios")
    @Size(max = FieldLengths.PERSON_NAMES,
            message = "Los nombres no pueden superar los " + FieldLengths.PERSON_NAMES + " caracteres")
    private String firstNames;

    @Size(max = FieldLengths.PERSON_NAMES,
            message = "Los apellidos no pueden superar los " + FieldLengths.PERSON_NAMES + " caracteres")
    private String lastNames;

    @Pattern(regexp = FieldPatterns.PHONE,
            message = "El teléfono debe tener " + FieldPatterns.PHONE_DIGITS + " dígitos numéricos")
    private String phone;

    @NotBlank(message = "El correo electrónico es obligatorio")
    @Email(message = "El formato del correo electrónico no es válido")
    @Size(max = FieldLengths.PERSON_EMAIL)
    private String email;

    @Size(max = FieldLengths.PERSON_PASSWORD_HASH)
    private String passwordHash;

    // Legacy role codes are still accepted so older clients and stored data keep working.
    @NotNull(message = "El rol es obligatorio")
    private PersonRole role;

    private String avatarUrl;

    private Boolean status;

    private LocalDateTime lastLogin;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime deletedAt;
    private LocalDateTime restoredAt;

    @Valid
    private CustomerDTO customer;
}

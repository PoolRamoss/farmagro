package com.farmagro.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import com.farmagro.util.FieldLengths;
import com.farmagro.util.FieldPatterns;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RegisterRequestDTO {

    @NotBlank(message = "El tipo de documento es obligatorio")
    @Pattern(regexp = FieldPatterns.PERSON_DOCUMENT_TYPE, message = "El tipo de documento debe ser DNI, CE, RUC o PAS")
    private String documentType;

    @NotBlank(message = "El número de documento es obligatorio")
    @Size(min = FieldLengths.REGISTER_MINIMUM_DOCUMENT_NUMBER, max = FieldLengths.PERSON_DOCUMENT_NUMBER,
            message = "El número de documento debe tener entre " + FieldLengths.REGISTER_MINIMUM_DOCUMENT_NUMBER
                    + " y " + FieldLengths.PERSON_DOCUMENT_NUMBER + " caracteres")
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

    @NotBlank(message = "La contraseña es obligatoria")
    @Size(min = FieldLengths.REGISTER_MINIMUM_PASSWORD, max = FieldLengths.REGISTER_PASSWORD,
            message = "La contraseña debe tener entre " + FieldLengths.REGISTER_MINIMUM_PASSWORD + " y "
                    + FieldLengths.REGISTER_PASSWORD + " caracteres")
    private String password;

    @Size(max = FieldLengths.CUSTOMER_ADDRESS,
            message = "La dirección no puede superar los " + FieldLengths.CUSTOMER_ADDRESS + " caracteres")
    private String address;

    @JsonProperty("ubigeoId")
    @JsonAlias("geographicLocationId")
    private Integer geographicLocationId;
}

package com.farmagro.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import com.farmagro.util.FieldLengths;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NewBatchDTO {

    @NotBlank(message = "El número del lote nuevo es obligatorio")
    @Size(max = FieldLengths.BATCH_NUMBER,
            message = "El número del lote no puede superar los " + FieldLengths.BATCH_NUMBER + " caracteres")
    private String batchNumber;

    private LocalDate manufactureDate;

    @NotNull(message = "La fecha de vencimiento del lote nuevo es obligatoria")
    private LocalDate expirationDate;
}

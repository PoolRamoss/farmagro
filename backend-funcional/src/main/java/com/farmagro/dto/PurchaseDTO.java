package com.farmagro.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import com.farmagro.util.AppConstants;
import com.farmagro.util.FieldLengths;
import com.farmagro.util.FieldPatterns;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseDTO {

    private Integer idPurchase;

    private LocalDateTime purchaseDate;

    @NotBlank(message = "El número de factura es obligatorio")
    @Size(max = FieldLengths.PURCHASE_INVOICE_NUMBER,
            message = "El número de factura no puede superar los " + FieldLengths.PURCHASE_INVOICE_NUMBER
                    + " caracteres")
    private String invoiceNumber;

    private LocalDateTime expectedDeliveryDate;

    @NotNull(message = "El subtotal es obligatorio")
    @DecimalMin(value = AppConstants.MINIMUM_POSITIVE_AMOUNT, message = "El subtotal debe ser mayor a 0")
    private BigDecimal subtotal;

    @NotNull(message = "El IGV es obligatorio")
    @DecimalMin(value = AppConstants.MINIMUM_NON_NEGATIVE_AMOUNT, message = "El IGV no puede ser negativo")
    private BigDecimal igv;

    @NotNull(message = "El total es obligatorio")
    @DecimalMin(value = AppConstants.MINIMUM_POSITIVE_AMOUNT, message = "El total debe ser mayor a 0")
    private BigDecimal total;

    @Pattern(regexp = FieldPatterns.TRANSACTION_STATUS,
            message = "El estado debe ser: PAID, PENDING o CANCELLED")
    private String status;

    @Size(max = FieldLengths.PURCHASE_NOTES,
            message = "Las notas no pueden superar los " + FieldLengths.PURCHASE_NOTES + " caracteres")
    private String notes;

    @NotBlank(message = "El id del proveedor es obligatorio")
    @Pattern(regexp = AppConstants.SUPPLIER_ID_PATTERN,
            message = "El id del proveedor debe tener el formato SUP seguido de " + AppConstants.MIN_ID_DIGITS + " a "
                    + AppConstants.MAX_ID_DIGITS + " dígitos")
    private String mongoIdSupplier;

    @NotBlank(message = "El id del usuario es obligatorio")
    @Pattern(regexp = AppConstants.PERSON_ID_PATTERN,
            message = "El id de la persona debe tener el formato PER seguido de " + AppConstants.MIN_ID_DIGITS + " a "
                    + AppConstants.MAX_ID_DIGITS + " dígitos")
    private String mongoIdUser;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime deletedAt;
    private LocalDateTime restoredAt;

    @NotNull(message = "Los detalles de compra son obligatorios")
    @Size(min = AppConstants.MINIMUM_ITEMS, message = "La compra debe tener al menos un detalle")
    @Valid
    private List<PurchaseDetailDTO> details;
}

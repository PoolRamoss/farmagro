package com.farmagro.dto;

import jakarta.validation.constraints.*;
import com.farmagro.util.AppConstants;
import com.farmagro.util.FieldLengths;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductDTO {

    
    @Pattern(regexp = AppConstants.PRODUCT_ID_PATTERN,
            message = "El id debe tener el formato PRD seguido de " + AppConstants.MIN_ID_DIGITS + " a "
                    + AppConstants.MAX_ID_DIGITS + " dígitos (ej: PRD001)")
    private String id;

    @NotBlank(message = "El nombre del producto es obligatorio")
    @Size(max = FieldLengths.PRODUCT_NAME,
            message = "El nombre del producto no puede superar los " + FieldLengths.PRODUCT_NAME + " caracteres")
    private String name;

    @NotBlank(message = "La marca es obligatoria")
    @Size(max = FieldLengths.PRODUCT_BRAND,
            message = "La marca no puede superar los " + FieldLengths.PRODUCT_BRAND + " caracteres")
    private String brand;

    @Size(max = FieldLengths.PRODUCT_SANITARY_REGISTRATION,
            message = "El registro sanitario no puede superar los " + FieldLengths.PRODUCT_SANITARY_REGISTRATION
                    + " caracteres")
    private String sanitaryRegistration;

    @NotBlank(message = "La descripción es obligatoria")
    @Size(min = AppConstants.MINIMUM_DESCRIPTION_LENGTH, max = AppConstants.MAXIMUM_DESCRIPTION_LENGTH,
            message = "La descripción debe tener entre " + AppConstants.MINIMUM_DESCRIPTION_LENGTH + " y "
                    + AppConstants.MAXIMUM_DESCRIPTION_LENGTH + " caracteres")
    private String description;

    @Size(max = FieldLengths.PRODUCT_ACTIVE_INGREDIENT,
            message = "El ingrediente activo no puede superar los " + FieldLengths.PRODUCT_ACTIVE_INGREDIENT
                    + " caracteres")
    private String activeIngredient;

    
    @Pattern(regexp = AppConstants.TOXICITY_LEVEL_PATTERN,
            message = "El nivel de toxicidad debe ser I, II, III o IV")
    private String toxicityLevel;

    private Boolean requiresLicense;

    
    @NotNull(message = "Las categorías son obligatorias")
    @Size(min = AppConstants.MINIMUM_ITEMS, message = "Debe indicar al menos una categoría")
    private List<String> categories;

    @Size(max = FieldLengths.PRODUCT_IMAGE_URL,
            message = "La URL de la imagen no puede superar los " + FieldLengths.PRODUCT_IMAGE_URL + " caracteres")
    private String imageUrl;

    
    private Map<String, Object> technicalSpecifications;

    
    private List<Object> presentations;

    
    private Double price;

    private String skuCode;

    
    private Boolean status;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime deletedAt;
    private LocalDateTime restoredAt;
}

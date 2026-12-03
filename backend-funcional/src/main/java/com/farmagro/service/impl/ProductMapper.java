package com.farmagro.service.impl;

import lombok.extern.slf4j.Slf4j;
import com.farmagro.dto.ProductDTO;
import com.farmagro.model.Product;
import com.farmagro.util.AppConstants;
import org.springframework.stereotype.Component;

import java.util.Map;

@Slf4j
@Component
final class ProductMapper {

    ProductDTO toDTO(Product product) {
        return ProductDTO.builder()
                .id(product.getId())
                .name(product.getName())
                .brand(product.getBrand())
                .sanitaryRegistration(product.getSanitaryRegistration())
                .description(product.getDescription())
                .activeIngredient(product.getActiveIngredient())
                .toxicityLevel(product.getToxicityLevel())
                .requiresLicense(product.getRequiresLicense())
                .categories(product.getCategories())
                .imageUrl(product.getImageUrl())
                .technicalSpecifications(product.getTechnicalSpecifications())
                .presentations(product.getPresentations())
                .price(extractPresentationPrice(product))
                .status(product.getStatus())
                .createdAt(product.getCreatedAt())
                .updatedAt(product.getUpdatedAt())
                .deletedAt(product.getDeletedAt())
                .restoredAt(product.getRestoredAt())
                .build();
    }

    private Double extractPresentationPrice(Product product) {
        if (product.getPresentations() == null || product.getPresentations().isEmpty()) {
            return null;
        }
        Object first = product.getPresentations().get(AppConstants.FIRST_ELEMENT_INDEX);
        if (!(first instanceof Map<?, ?> presentationMap)) {
            return null;
        }
        return toPrice(presentationMap.get(CatalogFields.SALE_PRICE));
    }

    private Double toPrice(Object salePrice) {
        if (salePrice instanceof Number numericPrice) {
            return numericPrice.doubleValue();
        }
        if (salePrice instanceof String priceText) {
            return parsePrice(priceText);
        }
        return null;
    }

    private Double parsePrice(String priceText) {
        try {
            return Double.parseDouble(priceText);
        } catch (NumberFormatException exception) {
            log.warn("Error parsing presentation price: {}", priceText);
            return null;
        }
    }
}

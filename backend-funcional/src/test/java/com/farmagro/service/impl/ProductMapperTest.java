package com.farmagro.service.impl;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import com.farmagro.model.Product;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class ProductMapperTest {

    private final ProductMapper mapper = new ProductMapper();

    @Test
    @DisplayName("Integer sale price is converted to a double")
    void integerSalePriceShouldBeConvertedToDouble() {
        Product product = Product.builder()
                .presentations(List.of(Map.of(CatalogFields.SALE_PRICE, 12)))
                .build();

        assertEquals(Double.valueOf(12.0), mapper.toDTO(product).getPrice());
    }

    @Test
    @DisplayName("Double sale price is kept as is")
    void doubleSalePriceShouldBeKept() {
        Product product = Product.builder()
                .presentations(List.of(Map.of(CatalogFields.SALE_PRICE, 12.5)))
                .build();

        assertEquals(Double.valueOf(12.5), mapper.toDTO(product).getPrice());
    }

    @Test
    @DisplayName("Text sale price is parsed")
    void textSalePriceShouldBeParsed() {
        Product product = Product.builder()
                .presentations(List.of(Map.of(CatalogFields.SALE_PRICE, "12.5")))
                .build();

        assertEquals(Double.valueOf(12.5), mapper.toDTO(product).getPrice());
    }

    @Test
    @DisplayName("Text sale price with surrounding spaces is parsed")
    void textSalePriceWithSpacesShouldBeParsed() {
        Product product = Product.builder()
                .presentations(List.of(Map.of(CatalogFields.SALE_PRICE, " 7.5 ")))
                .build();

        assertEquals(Double.valueOf(7.5), mapper.toDTO(product).getPrice());
    }

    @Test
    @DisplayName("Unparsable text sale price gives a null price without failing")
    void unparsableTextSalePriceShouldGiveNullPrice() {
        Product product = Product.builder()
                .presentations(List.of(Map.of(CatalogFields.SALE_PRICE, "abc")))
                .build();

        assertNull(mapper.toDTO(product).getPrice());
    }

    @Test
    @DisplayName("Missing presentations give a null price")
    void nullPresentationsShouldGiveNullPrice() {
        Product product = Product.builder().presentations(null).build();

        assertNull(mapper.toDTO(product).getPrice());
    }

    @Test
    @DisplayName("Empty presentations give a null price")
    void emptyPresentationsShouldGiveNullPrice() {
        Product product = Product.builder().presentations(List.of()).build();

        assertNull(mapper.toDTO(product).getPrice());
    }

    @Test
    @DisplayName("First presentation that is not a map gives a null price")
    void nonMapPresentationShouldGiveNullPrice() {
        Product product = Product.builder()
                .presentations(List.of("not a map"))
                .build();

        assertNull(mapper.toDTO(product).getPrice());
    }

    @Test
    @DisplayName("Presentation without sale price gives a null price")
    void missingSalePriceShouldGiveNullPrice() {
        Product product = Product.builder()
                .presentations(List.of(Map.of("other", 1)))
                .build();

        assertNull(mapper.toDTO(product).getPrice());
    }

    @Test
    @DisplayName("Sale price of an unexpected type gives a null price")
    void unexpectedSalePriceTypeShouldGiveNullPrice() {
        Product product = Product.builder()
                .presentations(List.of(Map.of(CatalogFields.SALE_PRICE, true)))
                .build();

        assertNull(mapper.toDTO(product).getPrice());
    }

    @Test
    @DisplayName("Only the first presentation sets the price")
    void onlyFirstPresentationShouldSetPrice() {
        Product product = Product.builder()
                .presentations(List.of(
                        Map.of(CatalogFields.SALE_PRICE, 5),
                        Map.of(CatalogFields.SALE_PRICE, 9)))
                .build();

        assertEquals(Double.valueOf(5.0), mapper.toDTO(product).getPrice());
    }
}

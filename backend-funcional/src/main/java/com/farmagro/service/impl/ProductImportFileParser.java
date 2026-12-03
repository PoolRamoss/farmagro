package com.farmagro.service.impl;

import lombok.extern.slf4j.Slf4j;
import org.apache.poi.ss.usermodel.Row;
import org.springframework.stereotype.Component;
import com.farmagro.dto.ProductDTO;
import com.farmagro.util.AppConstants;
import reactor.core.publisher.Flux;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Slf4j
@Component
final class ProductImportFileParser {

    private static final String DEFAULT_TOXICITY_LEVEL = AppConstants.DEFAULT_TOXICITY_LEVEL;
    private static final double DEFAULT_PRICE = 0.0;
    private static final String DEFAULT_BRAND = "Sin marca";
    private static final String DEFAULT_CATEGORY = "General";
    private static final String EXCEL_IMPORT_DESCRIPTION = "Producto importado desde Excel";
    private static final String CSV_IMPORT_DESCRIPTION = "Producto importado desde CSV";
    private static final String CATEGORY_DELIMITER_PATTERN = "\\|";
    private static final String DECIMAL_COMMA = ",";
    private static final String DECIMAL_POINT = ".";
    private static final int FIRST_WORKSHEET_INDEX = 0;
    private static final int FIRST_DATA_ROW_INDEX = 1;
    private static final int MINIMUM_CSV_FIELDS = 2;

    Flux<ProductDTO> parseExcel(InputStream input) {
        return ImportFileSupport.parseExcel(input, FIRST_WORKSHEET_INDEX, FIRST_DATA_ROW_INDEX,
                row -> toProduct(readExcelCells(row), EXCEL_IMPORT_DESCRIPTION));
    }

    Flux<ProductDTO> parseCsv(InputStream input) {
        return ImportFileSupport.parseCsv(input, FIRST_DATA_ROW_INDEX, MINIMUM_CSV_FIELDS, this::parseCsvRecord);
    }

    private String[] readExcelCells(Row row) {
        String[] productCells = new String[ProductColumns.COUNT];
        for (int columnIndex = 0; columnIndex < productCells.length; columnIndex++) {
            productCells[columnIndex] = ImportFileSupport.getCellValue(row.getCell(columnIndex));
        }
        return productCells;
    }

    private ProductDTO parseCsvRecord(String[] csvFields) {
        String[] productCells = new String[ProductColumns.COUNT];
        for (int columnIndex = 0; columnIndex < productCells.length; columnIndex++) {
            productCells[columnIndex] = columnIndex < csvFields.length ? trimOrNull(csvFields[columnIndex]) : null;
        }
        return toProduct(productCells, CSV_IMPORT_DESCRIPTION);
    }

    private ProductDTO toProduct(String[] productCells, String defaultDescription) {
        String productName = blankToNull(productCells[ProductColumns.NAME]);
        return productName == null ? null : ProductDTO.builder()
                .id(blankToNull(productCells[ProductColumns.ID]))
                .name(productName)
                .brand(textOrDefault(blankToNull(productCells[ProductColumns.BRAND]), DEFAULT_BRAND))
                .description(textOrDefault(blankToNull(productCells[ProductColumns.DESCRIPTION]), defaultDescription))
                .imageUrl(blankToNull(productCells[ProductColumns.IMAGE_URL]))
                .sanitaryRegistration(blankToNull(productCells[ProductColumns.HEALTH_REGISTRATION]))
                .activeIngredient(blankToNull(productCells[ProductColumns.ACTIVE_INGREDIENT]))
                .toxicityLevel(normalizeToxicity(productCells[ProductColumns.TOXICITY_LEVEL]))
                .requiresLicense(Boolean.parseBoolean(trimOrNull(productCells[ProductColumns.LICENSE_REQUIRED])))
                .categories(parseCategories(productCells[ProductColumns.CATEGORIES]))
                .price(parsePrice(productCells[ProductColumns.SALE_PRICE]))
                .build();
    }

    private String textOrDefault(String text, String defaultText) {
        return text == null ? defaultText : text;
    }

    private String blankToNull(String text) {
        return text == null || text.isBlank() ? null : text.trim();
    }

    private String trimOrNull(String text) {
        return text == null ? null : text.trim();
    }

    // Blank uses the web form default; unknown values reach DTO validation instead of becoming class IV.
    private String normalizeToxicity(String toxicity) {
        String normalizedToxicity = blankToNull(toxicity);
        if (normalizedToxicity == null) return DEFAULT_TOXICITY_LEVEL;
        return normalizedToxicity.toUpperCase(Locale.ROOT);
    }

    private List<String> parseCategories(String categoriesText) {
        List<String> categories = new ArrayList<>();
        if (categoriesText != null && !categoriesText.isBlank()) {
            for (String rawCategory : categoriesText.split(CATEGORY_DELIMITER_PATTERN)) {
                String categoryName = rawCategory.trim();
                if (!categoryName.isEmpty()) categories.add(categoryName);
            }
        }
        if (categories.isEmpty()) categories.add(DEFAULT_CATEGORY);
        return categories;
    }

    private Double parsePrice(String priceText) {
        String normalizedPrice = blankToNull(priceText);
        if (normalizedPrice == null) {
            return DEFAULT_PRICE;
        }
        try {
            return Double.parseDouble(normalizedPrice.replace(DECIMAL_COMMA, DECIMAL_POINT));
        } catch (NumberFormatException numberFormatException) {
            log.warn("Invalid product price format: {}", priceText);
            return DEFAULT_PRICE;
        }
    }
}

package com.farmagro.service.impl;

import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Row;
import com.farmagro.dto.ProductDTO;
import com.farmagro.util.AppConstants;

import java.util.List;

// Title, headers and data cells of the product sheet, shared by the Excel export and the import template.
final class ProductExcelSheet {

    static final String TITLE = "Products FarmaGro";

    private static final String DEFAULT_TOXICITY_LEVEL = AppConstants.DEFAULT_TOXICITY_LEVEL;
    private static final String DEFAULT_LICENSE_REQUIRED = "false";
    private static final String DEFAULT_PRICE_TEXT = "0.00";
    private static final String EMPTY_TEXT = AppConstants.EMPTY_TEXT;
    private static final String CATEGORY_DELIMITER = "|";
    private static final String[] HEADERS = {
            "ID (Optional)",
            "Name",
            "Brand",
            "Health Registration",
            "Description",
            "Active Ingredient",
            "Toxicity Level (I/II/III/IV)",
            "Requires License (true/false)",
            "Categories (separated by |)",
            "Sale Price",
            "Image URL (Optional)"
    };

    private ProductExcelSheet() {
    }

    static String[] headers() {
        return HEADERS.clone();
    }

    static void writeRow(Row row, ProductDTO product, CellStyle style) {
        createCell(row, ProductColumns.ID, textOrDefault(product.getId(), EMPTY_TEXT), style);
        createCell(row, ProductColumns.NAME, textOrDefault(product.getName(), EMPTY_TEXT), style);
        createCell(row, ProductColumns.BRAND, textOrDefault(product.getBrand(), EMPTY_TEXT), style);
        createCell(row, ProductColumns.HEALTH_REGISTRATION,
                textOrDefault(product.getSanitaryRegistration(), EMPTY_TEXT), style);
        createCell(row, ProductColumns.DESCRIPTION, textOrDefault(product.getDescription(), EMPTY_TEXT), style);
        createCell(row, ProductColumns.ACTIVE_INGREDIENT,
                textOrDefault(product.getActiveIngredient(), EMPTY_TEXT), style);
        createCell(row, ProductColumns.TOXICITY_LEVEL,
                textOrDefault(product.getToxicityLevel(), DEFAULT_TOXICITY_LEVEL), style);
        createCell(row, ProductColumns.LICENSE_REQUIRED, licenseText(product.getRequiresLicense()), style);
        createCell(row, ProductColumns.CATEGORIES, joinCategories(product.getCategories()), style);
        createCell(row, ProductColumns.SALE_PRICE, priceText(product.getPrice()), style);
        createCell(row, ProductColumns.IMAGE_URL, textOrDefault(product.getImageUrl(), EMPTY_TEXT), style);
    }

    private static String licenseText(Boolean requiresLicense) {
        return requiresLicense == null ? DEFAULT_LICENSE_REQUIRED : String.valueOf(requiresLicense);
    }

    private static String joinCategories(List<String> categories) {
        return categories == null ? EMPTY_TEXT : String.join(CATEGORY_DELIMITER, categories);
    }

    private static String priceText(Double price) {
        return price == null ? DEFAULT_PRICE_TEXT : String.valueOf(price);
    }

    private static String textOrDefault(String text, String defaultText) {
        return text == null ? defaultText : text;
    }

    private static void createCell(Row row, int column, String cellText, CellStyle style) {
        ExcelExportSupport.createCell(row, column, cellText, style);
    }
}

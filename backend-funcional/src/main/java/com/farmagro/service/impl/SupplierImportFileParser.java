package com.farmagro.service.impl;

import lombok.extern.slf4j.Slf4j;
import org.apache.poi.ss.usermodel.Row;
import org.springframework.stereotype.Component;
import com.farmagro.dto.SupplierDTO;
import com.farmagro.util.AppConstants;
import com.farmagro.util.TextNormalizer;
import reactor.core.publisher.Flux;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Slf4j
@Component
final class SupplierImportFileParser {

    private static final String DEFAULT_DOCUMENT_TYPE = AppConstants.DOCUMENT_TYPE_RUC;
    // UBIGEO ids are positive, so 0 never matches a row and the import reports that row as invalid.
    private static final int INVALID_GEOGRAPHIC_LOCATION_ID = 0;
    private static final String DEFAULT_ISO_CERTIFICATION = "false";
    private static final String EMPTY_TEXT = AppConstants.EMPTY_TEXT;
    private static final String MISSING_VALUE_PLACEHOLDER = AppConstants.MISSING_VALUE_PLACEHOLDER;
    private static final String EXCEL_CATEGORY_DELIMITER_PATTERN = ",";
    private static final String CSV_CATEGORY_DELIMITER_PATTERN = "[|,]";
    private static final int FIRST_WORKSHEET_INDEX = 0;
    private static final int FIRST_DATA_ROW_INDEX = 1;
    private static final int MINIMUM_CSV_FIELDS = 4;

    Flux<SupplierDTO> parseExcel(InputStream input) {
        return ImportFileSupport.parseExcel(input, FIRST_WORKSHEET_INDEX, FIRST_DATA_ROW_INDEX,
                row -> parseSupplierRow(readExcelCells(row), EXCEL_CATEGORY_DELIMITER_PATTERN, ImportFileFormat.EXCEL));
    }

    Flux<SupplierDTO> parseCsv(InputStream input) {
        return ImportFileSupport.parseCsv(input, FIRST_DATA_ROW_INDEX, MINIMUM_CSV_FIELDS, this::parseCsvRow);
    }

    private String[] readExcelCells(Row row) {
        String[] supplierCells = new String[SupplierColumns.COUNT];
        for (int columnIndex = 0; columnIndex < supplierCells.length; columnIndex++) {
            supplierCells[columnIndex] = ImportFileSupport.getIntegerCellValue(row.getCell(columnIndex));
        }
        return supplierCells;
    }

    private SupplierDTO parseCsvRow(String[] csvFields) {
        return parseSupplierRow(trimFields(csvFields), CSV_CATEGORY_DELIMITER_PATTERN, ImportFileFormat.CSV);
    }

    private String[] trimFields(String[] csvFields) {
        String[] trimmedFields = new String[csvFields.length];
        for (int columnIndex = 0; columnIndex < csvFields.length; columnIndex++) {
            trimmedFields[columnIndex] = trimOrEmpty(csvFields[columnIndex]);
        }
        return trimmedFields;
    }

    private SupplierDTO parseSupplierRow(String[] supplierCells, String categoryPattern, ImportFileFormat fileFormat) {
        String documentType = cellAt(supplierCells, SupplierColumns.DOCUMENT_TYPE, DEFAULT_DOCUMENT_TYPE);
        String documentNumber = cellAt(supplierCells, SupplierColumns.DOCUMENT_NUMBER, EMPTY_TEXT);
        if (documentType.isBlank() && documentNumber.isBlank()) {
            return null;
        }
        return buildSupplierDto(supplierCells, categoryPattern, fileFormat);
    }

    private SupplierDTO buildSupplierDto(String[] supplierCells, String categoryPattern, ImportFileFormat fileFormat) {
        SupplierDTO supplier = SupplierDTO.builder().status(true).build();
        applyIdentity(supplier, supplierCells);
        applyContact(supplier, supplierCells, fileFormat);
        applyClassification(supplier, supplierCells, categoryPattern);
        return supplier;
    }

    private void applyIdentity(SupplierDTO supplier, String[] supplierCells) {
        supplier.setId(blankToNull(cellAt(supplierCells, SupplierColumns.ID, EMPTY_TEXT)));
        supplier.setDocumentType(TextNormalizer.code(
                cellAt(supplierCells, SupplierColumns.DOCUMENT_TYPE, DEFAULT_DOCUMENT_TYPE)));
        supplier.setDocumentNumber(
                stripExcelDecimal(cellAt(supplierCells, SupplierColumns.DOCUMENT_NUMBER, EMPTY_TEXT)));
        supplier.setBusinessName(TextNormalizer.trim(cellAt(supplierCells, SupplierColumns.BUSINESS_NAME, EMPTY_TEXT)));
    }

    private void applyContact(SupplierDTO supplier, String[] supplierCells, ImportFileFormat fileFormat) {
        supplier.setContactName(TextNormalizer.trim(cellAt(supplierCells, SupplierColumns.CONTACT_NAME, EMPTY_TEXT)));
        supplier.setPhone(phoneNumber(supplierCells, fileFormat));
        supplier.setEmail(TextNormalizer.email(cellAt(supplierCells, SupplierColumns.EMAIL, EMPTY_TEXT)));
        supplier.setAddress(TextNormalizer.trim(cellAt(supplierCells, SupplierColumns.ADDRESS, EMPTY_TEXT)));
        supplier.setGeographicLocationId(
                parseGeographicLocation(cellAt(supplierCells, SupplierColumns.GEOGRAPHIC_LOCATION, null)));
    }

    private void applyClassification(SupplierDTO supplier, String[] supplierCells, String categoryPattern) {
        String categoriesText = cellAt(supplierCells, SupplierColumns.PRODUCT_CATEGORIES, EMPTY_TEXT);
        supplier.setProductCategories(parseCategories(categoriesText, categoryPattern));
        supplier.setCertifications(parseCertifications(supplierCells));
    }

    // A missing phone or UBIGEO stays empty so the row is reported, not filled with guesses.
    private String phoneNumber(String[] supplierCells, ImportFileFormat fileFormat) {
        String phone = cellAt(supplierCells, SupplierColumns.PHONE, null);
        if (phone == null) {
            return EMPTY_TEXT;
        }
        return fileFormat.isExcel() ? stripExcelDecimal(phone) : phone;
    }

    private String cellAt(String[] supplierCells, int columnIndex, String defaultText) {
        return columnIndex < supplierCells.length && supplierCells[columnIndex] != null
                ? supplierCells[columnIndex] : defaultText;
    }

    private String blankToNull(String text) {
        return text.isBlank() ? null : text.trim();
    }

    private String stripExcelDecimal(String numericText) {
        return TextNormalizer.stripExcelDecimal(numericText);
    }

    private boolean isMissing(String text) {
        return text == null || text.isBlank() || MISSING_VALUE_PLACEHOLDER.equals(text.trim());
    }

    private Integer parseGeographicLocation(String locationIdText) {
        if (isMissing(locationIdText)) {
            return null;
        }
        try {
            return Integer.parseInt(stripExcelDecimal(locationIdText));
        } catch (NumberFormatException numberFormatException) {
            log.warn("Invalid geographicLocation value in supplier import: {}", locationIdText);
            return INVALID_GEOGRAPHIC_LOCATION_ID;
        }
    }

    private Map<String, Object> parseCertifications(String[] supplierCells) {
        String isoCertified = cellAt(supplierCells, SupplierColumns.ISO_CERTIFICATION, DEFAULT_ISO_CERTIFICATION);
        String registration = cellAt(supplierCells, SupplierColumns.SENASA_REGISTRATION, EMPTY_TEXT);
        return Map.of(SupplierColumns.ISO_CERTIFICATION_KEY, Boolean.parseBoolean(isoCertified),
                SupplierColumns.SENASA_REGISTRATION_KEY, isMissing(registration) ? EMPTY_TEXT : registration);
    }

    private String trimOrEmpty(String text) {
        return text == null ? EMPTY_TEXT : text.trim();
    }

    private List<String> parseCategories(String categoriesText, String categoryPattern) {
        List<String> categories = new ArrayList<>();
        if (isMissing(categoriesText)) {
            return categories;
        }
        for (String category : categoriesText.split(categoryPattern)) {
            String normalizedCategory = category.trim();
            if (!normalizedCategory.isEmpty()) {
                categories.add(normalizedCategory);
            }
        }
        return categories;
    }
}

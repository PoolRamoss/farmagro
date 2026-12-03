package com.farmagro.service.impl;

import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Row;
import com.farmagro.dto.SupplierDTO;
import com.farmagro.util.AppConstants;

import java.util.List;
import java.util.Map;

// Title, headers and data cells of the supplier sheet, shared by the Excel export and the import template.
final class SupplierExcelSheet {

    static final String TITLE = "Proveedores FarmaGro";

    private static final String EMPTY_TEXT = AppConstants.EMPTY_TEXT;
    private static final String MISSING_VALUE_PLACEHOLDER = AppConstants.MISSING_VALUE_PLACEHOLDER;
    private static final String EXPORT_CATEGORY_DELIMITER = ", ";
    private static final String[] HEADERS = {
            "ID (Opcional)",
            "Tipo Documento",
            "Número Documento",
            "Razón Social",
            "Contacto",
            "Teléfono",
            "Email",
            "Dirección",
            "Ubigeo ID",
            "Product Categories",
            "ISO9001 (true/false)",
            "SENASA Reg"
    };

    private SupplierExcelSheet() {
    }

    static String[] headers() {
        return HEADERS.clone();
    }

    static void writeRow(Row row, SupplierDTO supplier, CellStyle style) {
        createCell(row, SupplierColumns.ID, supplier.getId(), style);
        createCell(row, SupplierColumns.DOCUMENT_TYPE, supplier.getDocumentType(), style);
        createCell(row, SupplierColumns.DOCUMENT_NUMBER, supplier.getDocumentNumber(), style);
        createCell(row, SupplierColumns.BUSINESS_NAME, supplier.getBusinessName(), style);
        createCell(row, SupplierColumns.CONTACT_NAME, supplier.getContactName(), style);
        createCell(row, SupplierColumns.PHONE, supplier.getPhone(), style);
        createCell(row, SupplierColumns.EMAIL, supplier.getEmail(), style);
        createCell(row, SupplierColumns.ADDRESS, supplier.getAddress(), style);
        createCell(row, SupplierColumns.GEOGRAPHIC_LOCATION, locationIdText(supplier.getGeographicLocationId()), style);
        createCell(row, SupplierColumns.PRODUCT_CATEGORIES, joinCategories(supplier.getProductCategories()), style);
        writeCertificationCells(row, supplier.getCertifications(), style);
    }

    private static void writeCertificationCells(Row row, Map<String, Object> certifications, CellStyle style) {
        createCell(row, SupplierColumns.ISO_CERTIFICATION,
                certificationText(certifications, SupplierColumns.ISO_CERTIFICATION_KEY), style);
        createCell(row, SupplierColumns.SENASA_REGISTRATION,
                certificationText(certifications, SupplierColumns.SENASA_REGISTRATION_KEY), style);
    }

    private static String certificationText(Map<String, Object> certifications, String certificationKey) {
        if (certifications == null || certifications.get(certificationKey) == null) {
            return MISSING_VALUE_PLACEHOLDER;
        }
        return String.valueOf(certifications.get(certificationKey));
    }

    private static String locationIdText(Integer geographicLocationId) {
        return geographicLocationId == null ? MISSING_VALUE_PLACEHOLDER : String.valueOf(geographicLocationId);
    }

    private static String joinCategories(List<String> categories) {
        return categories == null ? EMPTY_TEXT : String.join(EXPORT_CATEGORY_DELIMITER, categories);
    }

    private static void createCell(Row row, int column, String cellText, CellStyle style) {
        ExcelExportSupport.createCell(row, column, cellText, style);
    }
}

package com.farmagro.service.impl;

import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Row;
import com.farmagro.dto.PersonDTO;
import com.farmagro.util.AppConstants;

// Title, headers and data cells of the person sheet, shared by the Excel export and the import template.
final class PersonExcelSheet {

    static final String TITLE = "Persons FarmaGro";

    private static final String MISSING_VALUE_PLACEHOLDER = AppConstants.MISSING_VALUE_PLACEHOLDER;
    private static final String EMPTY_TEXT = AppConstants.EMPTY_TEXT;
    private static final String[] HEADERS = {
            "ID (Opcional)",
            "Tipo Documento",
            "Número Documento",
            "Nombres / Razón Social",
            "Apellidos",
            "Teléfono",
            "Email",
            "Rol",
            "Dirección (Clientes)",
            "Ubigeo ID (Clientes)",
            "Contraseña Inicial"
    };

    private PersonExcelSheet() {
    }

    static String[] headers() {
        return HEADERS.clone();
    }

    static void writeRow(Row row, PersonDTO person, CellStyle style) {
        createCell(row, PersonColumns.ID, person.getId(), style);
        createCell(row, PersonColumns.DOCUMENT_TYPE, person.getDocumentType(), style);
        createCell(row, PersonColumns.DOCUMENT_NUMBER, person.getDocumentNumber(), style);
        createCell(row, PersonColumns.FIRST_NAMES, person.getFirstNames(), style);
        createCell(row, PersonColumns.LAST_NAMES, person.getLastNames(), style);
        createCell(row, PersonColumns.PHONE, person.getPhone(), style);
        createCell(row, PersonColumns.EMAIL, person.getEmail(), style);
        createCell(row, PersonColumns.ROLE, roleText(person), style);
        createCell(row, PersonColumns.ADDRESS, customerAddress(person), style);
        createCell(row, PersonColumns.GEOGRAPHIC_LOCATION, customerGeographicLocation(person), style);
        createCell(row, PersonColumns.INITIAL_PASSWORD, PersonColumns.MASKED_PASSWORD, style);
    }

    private static String roleText(PersonDTO person) {
        return person.getRole() != null ? person.getRole().toStorageValue() : EMPTY_TEXT;
    }

    private static String customerAddress(PersonDTO person) {
        return person.getCustomer() != null ? person.getCustomer().getAddress() : MISSING_VALUE_PLACEHOLDER;
    }

    private static String customerGeographicLocation(PersonDTO person) {
        return person.getCustomer() != null && person.getCustomer().getGeographicLocationId() != null
                ? String.valueOf(person.getCustomer().getGeographicLocationId())
                : MISSING_VALUE_PLACEHOLDER;
    }

    private static void createCell(Row row, int column, String cellText, CellStyle style) {
        ExcelExportSupport.createCell(row, column, cellText, style);
    }
}

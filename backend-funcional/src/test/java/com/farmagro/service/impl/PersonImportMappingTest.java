package com.farmagro.service.impl;

import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import com.farmagro.dto.CustomerDTO;
import com.farmagro.dto.PersonDTO;
import com.farmagro.model.PersonRole;
import reactor.test.StepVerifier;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;

class PersonImportMappingTest {

    private static final String CSV_HEADER = "id;documentType;documentNumber;firstNames;lastNames;phone;email;role;"
            + "address;geographicLocationId;initialPassword\n";
    private static final String MASKED_PASSWORD = "******";
    private static final String[] FULL_ROW = {"PER010", " dni ", "72345678", " Juan Carlos ", " Pérez Gómez ",
            "987654321", " Juan.Perez@Ejemplo.COM ", "CUSTOMER", " Av. Uno 123 ", "1", MASKED_PASSWORD};
    // Without phone and password columns, each format fills those gaps with its own defaults.
    private static final String[] SHORT_ROW = {"", "DNI", "44556677", "Rosa", "Díaz"};
    // Excel keeps the document number, phone and UBIGEO of the full row as numeric cells, as a spreadsheet would.
    private static final Set<Integer> NUMERIC_COLUMNS = Set.of(2, 5, 9);
    private static final String EXCEL_DEFAULT_PHONE = "900000000";
    private static final String DEFAULT_CUSTOMER_ADDRESS = "Dirección central";

    private final PersonImportFileParserImpl parser = new PersonImportFileParserImpl();

    @Test
    @DisplayName("A CSV import keeps the phone and the password as typed")
    void csvImportShouldKeepFieldsAsTyped() {
        String csv = CSV_HEADER + String.join(";", FULL_ROW) + "\n" + String.join(";", SHORT_ROW) + "\n";

        StepVerifier.create(parser.parseCsv(stream(csv.getBytes(StandardCharsets.UTF_8))).collectList())
                .assertNext(persons -> {
                    String defaultPassword = persons.get(1).getPasswordHash();
                    assertFalse(defaultPassword.isBlank());
                    assertEquals(fullPerson(MASKED_PASSWORD), persons.get(0));
                    assertEquals(shortPerson("", defaultPassword), persons.get(1));
                })
                .verifyComplete();
    }

    @Test
    @DisplayName("An Excel import drops spreadsheet decimals and fills the missing phone and the masked password")
    void excelImportShouldCleanSpreadsheetCells() throws IOException {
        StepVerifier.create(parser.parseExcel(stream(workbook())).collectList())
                .assertNext(persons -> {
                    String defaultPassword = persons.get(1).getPasswordHash();
                    assertFalse(defaultPassword.isBlank());
                    assertNotEquals(MASKED_PASSWORD, defaultPassword);
                    assertEquals(fullPerson(defaultPassword), persons.get(0));
                    assertEquals(shortPerson(EXCEL_DEFAULT_PHONE, defaultPassword), persons.get(1));
                })
                .verifyComplete();
    }

    private PersonDTO fullPerson(String password) {
        return PersonDTO.builder().id("PER010").documentType("DNI").documentNumber("72345678")
                .firstNames("Juan Carlos").lastNames("Pérez Gómez").phone("987654321")
                .email("juan.perez@ejemplo.com").role(PersonRole.CUSTOMER).passwordHash(password)
                .customer(CustomerDTO.builder().address("Av. Uno 123").geographicLocationId(1).build())
                .status(true).build();
    }

    private PersonDTO shortPerson(String phone, String password) {
        return PersonDTO.builder().documentType("DNI").documentNumber("44556677").firstNames("Rosa")
                .lastNames("Díaz").phone(phone).email("").role(PersonRole.CUSTOMER).passwordHash(password)
                .customer(CustomerDTO.builder().address(DEFAULT_CUSTOMER_ADDRESS).build())
                .status(true).build();
    }

    private byte[] workbook() throws IOException {
        try (XSSFWorkbook workbook = new XSSFWorkbook(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet();
            writeRow(sheet.createRow(0), CSV_HEADER.strip().split(";"), Set.of());
            writeRow(sheet.createRow(1), FULL_ROW, NUMERIC_COLUMNS);
            writeRow(sheet.createRow(2), SHORT_ROW, Set.of());
            workbook.write(output);
            return output.toByteArray();
        }
    }

    private void writeRow(Row row, String[] cells, Set<Integer> numericColumns) {
        for (int column = 0; column < cells.length; column++) {
            if (numericColumns.contains(column)) {
                row.createCell(column).setCellValue(Double.parseDouble(cells[column]));
            } else {
                row.createCell(column).setCellValue(cells[column]);
            }
        }
    }

    private InputStream stream(byte[] content) {
        return new ByteArrayInputStream(content);
    }
}

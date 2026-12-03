package com.farmagro.service.impl;

import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import com.farmagro.dto.SupplierDTO;
import reactor.test.StepVerifier;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;

class SupplierImportMappingTest {

    private static final String CSV_HEADER = "id;documentType;documentNumber;businessName;contactName;phone;email;"
            + "address;geographicLocationId;productCategories;iso9001;senasaReg\n";
    private static final String[] FULL_ROW = {"SUP010", " ruc ", "20501234567", " Agro Norte S.A.C. ",
            " Pedro Ramírez ", "987654321", " Ventas@AgroNorte.PE ", " Av. Industrial 234 ", "1",
            "Herbicidas, Insecticidas ,", "TRUE", "RS-001"};
    private static final String[] SPARSE_ROW = {"", "", "10203040", "Abonos SAC", "", "", "", "", "abc",
            "Fungicidas|Abonos", "", "-"};
    private static final String[] SHORT_ROW = {"", "DNI", "44556677", "Juan Pérez"};
    private static final String[] UNDOCUMENTED_ROW = {"SUP011", "", "", "Sin documento", "Ana", "912345678", "",
            "", "2", "", "false", ""};
    // Excel keeps the document number, phone and UBIGEO of the full row as numeric cells, as a spreadsheet would.
    private static final Set<Integer> NUMERIC_COLUMNS = Set.of(2, 5, 8);
    private static final int INVALID_LOCATION_ID = 0;

    private final SupplierImportFileParser service = new SupplierImportFileParser();

    @Test
    @DisplayName("A CSV import maps every column, applies the defaults and skips rows without a document")
    void csvImportShouldMapEveryColumn() {
        String csv = CSV_HEADER + String.join("\n", String.join(";", FULL_ROW), String.join(";", SPARSE_ROW),
                String.join(";", SHORT_ROW), String.join(";", UNDOCUMENTED_ROW)) + "\n";

        StepVerifier.create(service.parseCsv(stream(csv.getBytes(StandardCharsets.UTF_8))).collectList())
                .assertNext(suppliers -> assertEquals(List.of(fullSupplier(),
                        sparseSupplier(List.of("Fungicidas", "Abonos")), shortSupplier()), suppliers))
                .verifyComplete();
    }

    @Test
    @DisplayName("An Excel import maps every column, applies the defaults and skips rows without a document")
    void excelImportShouldMapEveryColumn() throws IOException {
        StepVerifier.create(service.parseExcel(stream(workbook())).collectList())
                .assertNext(suppliers -> assertEquals(List.of(fullSupplier(),
                        sparseSupplier(List.of("Fungicidas|Abonos")), shortSupplier()), suppliers))
                .verifyComplete();
    }

    private SupplierDTO fullSupplier() {
        return SupplierDTO.builder().id("SUP010").documentType("RUC").documentNumber("20501234567")
                .businessName("Agro Norte S.A.C.").contactName("Pedro Ramírez").phone("987654321")
                .email("ventas@agronorte.pe").address("Av. Industrial 234").geographicLocationId(1)
                .productCategories(List.of("Herbicidas", "Insecticidas"))
                .certifications(Map.of("iso9001", true, "senasa_reg", "RS-001")).status(true).build();
    }

    private SupplierDTO sparseSupplier(List<String> categories) {
        return SupplierDTO.builder().documentType("").documentNumber("10203040").businessName("Abonos SAC")
                .contactName("").phone("").email("").address("").geographicLocationId(INVALID_LOCATION_ID)
                .productCategories(categories).certifications(Map.of("iso9001", false, "senasa_reg", ""))
                .status(true).build();
    }

    private SupplierDTO shortSupplier() {
        return SupplierDTO.builder().documentType("DNI").documentNumber("44556677").businessName("Juan Pérez")
                .contactName("").phone("").email("").address("").productCategories(List.of())
                .certifications(Map.of("iso9001", false, "senasa_reg", "")).status(true).build();
    }

    private byte[] workbook() throws IOException {
        try (XSSFWorkbook workbook = new XSSFWorkbook(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet();
            writeRow(sheet.createRow(0), CSV_HEADER.strip().split(";"), Set.of());
            writeRow(sheet.createRow(1), FULL_ROW, NUMERIC_COLUMNS);
            writeRow(sheet.createRow(2), SPARSE_ROW, Set.of());
            writeRow(sheet.createRow(3), SHORT_ROW, Set.of());
            writeRow(sheet.createRow(4), UNDOCUMENTED_ROW, Set.of());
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

package com.farmagro.service.impl;

import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import com.farmagro.dto.ProductDTO;
import reactor.test.StepVerifier;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ProductImportMappingTest {

    private static final String CSV_HEADER = "id;name;brand;sanitaryRegistration;description;activeIngredient;"
            + "toxicityLevel;requiresLicense;categories;price;imageUrl\n";
    private static final String[] FULL_ROW = {"PRD010", "Fungicida Sol", "AgroPeru", "RS-77",
            "Fungicida de amplio espectro", "Mancozeb", "ii", " TRUE ", "Fungicidas| Campo |", "45,90",
            "http://img.example/fungicida.png"};
    private static final String[] SPARSE_ROW = {"", "Abono Base", "", "", "", "", "", "", "", "abc", ""};
    private static final String[] NAMELESS_ROW = {"PRD011", " ", "Marca", "", "", "", "", "", "", "", ""};

    private final ProductImportFileParser service = new ProductImportFileParser();

    @Test
    @DisplayName("A CSV import maps every column, applies the defaults and skips rows without a name")
    void csvImportShouldMapEveryColumn() {
        String csv = CSV_HEADER + String.join(";", FULL_ROW) + "\n" + String.join(";", SPARSE_ROW) + "\n"
                + String.join(";", NAMELESS_ROW) + "\n";

        StepVerifier.create(service.parseCsv(stream(csv.getBytes(StandardCharsets.UTF_8))).collectList())
                .assertNext(products -> assertEquals(
                        List.of(fullProduct(), sparseProduct("Producto importado desde CSV")), products))
                .verifyComplete();
    }

    @Test
    @DisplayName("An Excel import maps every column, applies the defaults and skips rows without a name")
    void excelImportShouldMapEveryColumn() throws IOException {
        StepVerifier.create(service.parseExcel(stream(workbook())).collectList())
                .assertNext(products -> assertEquals(
                        List.of(fullProduct(), sparseProduct("Producto importado desde Excel")), products))
                .verifyComplete();
    }

    private ProductDTO fullProduct() {
        return ProductDTO.builder().id("PRD010").name("Fungicida Sol").brand("AgroPeru")
                .description("Fungicida de amplio espectro").imageUrl("http://img.example/fungicida.png")
                .sanitaryRegistration("RS-77").activeIngredient("Mancozeb").toxicityLevel("II")
                .requiresLicense(true).categories(List.of("Fungicidas", "Campo")).price(45.9).build();
    }

    private ProductDTO sparseProduct(String defaultDescription) {
        return ProductDTO.builder().name("Abono Base").brand("Sin marca").description(defaultDescription)
                .toxicityLevel("IV").requiresLicense(false).categories(List.of("General")).price(0.0).build();
    }

    private byte[] workbook() throws IOException {
        try (XSSFWorkbook workbook = new XSSFWorkbook(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet();
            writeRow(sheet.createRow(0), CSV_HEADER.strip().split(";"));
            writeRow(sheet.createRow(1), FULL_ROW);
            writeRow(sheet.createRow(2), SPARSE_ROW);
            writeRow(sheet.createRow(3), NAMELESS_ROW);
            workbook.write(output);
            return output.toByteArray();
        }
    }

    private void writeRow(Row row, String[] cells) {
        for (int column = 0; column < cells.length; column++) {
            row.createCell(column).setCellValue(cells[column]);
        }
    }

    private InputStream stream(byte[] content) {
        return new ByteArrayInputStream(content);
    }
}

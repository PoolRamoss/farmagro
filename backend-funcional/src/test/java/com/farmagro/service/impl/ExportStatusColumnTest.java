package com.farmagro.service.impl;

import com.lowagie.text.pdf.PdfReader;
import com.lowagie.text.pdf.parser.PdfTextExtractor;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import com.farmagro.dto.CustomerDTO;
import com.farmagro.dto.PersonDTO;
import com.farmagro.dto.ProductDTO;
import com.farmagro.dto.SupplierDTO;
import com.farmagro.model.PersonRole;
import com.farmagro.service.PersonImportFileParser;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ExportStatusColumnTest {

    private static final Duration TIMEOUT = Duration.ofSeconds(30);
    private static final int FIRST_PAGE = 1;
    private static final int HEADER_ROW_INDEX = 0;
    private static final int FIRST_DATA_ROW_INDEX = 1;
    // Each report holds one record, so it has exactly one status cell.
    private static final int ONE_STATUS_CELL = 1;

    @Test
    @DisplayName("PDF exports show the status header and the status of every record")
    void pdfExportsShouldIncludeTheStatusColumn() {
        assertPdfStatus(status -> new PersonPdfServiceImpl().exportToPdf(Flux.just(person(status))));
        assertPdfStatus(status -> new ProductPdfServiceImpl().exportToPdf(List.of(product(status))));
        assertPdfStatus(status -> new SupplierPdfServiceImpl().exportToPdf(List.of(supplier(status))));
    }

    @Test
    @DisplayName("Excel exports place the status in the last column with the PDF wording")
    void excelExportsShouldIncludeTheStatusAsTheLastColumn() {
        PersonExcelServiceImpl personExcel = new PersonExcelServiceImpl();

        byte[] personBytes = personExcel.exportToExcel(Flux.just(person(Boolean.FALSE))).block(TIMEOUT);
        byte[] productBytes = new ProductExcelServiceImpl().exportToExcel(List.of(product(Boolean.TRUE)))
                .block(TIMEOUT);
        byte[] supplierBytes = new SupplierExcelServiceImpl().exportToExcel(List.of(supplier(Boolean.TRUE)))
                .block(TIMEOUT);

        assertExcelStatus(personBytes, RecordStatusColumns.label(Boolean.FALSE));
        assertExcelStatus(productBytes, RecordStatusColumns.label(Boolean.TRUE));
        assertExcelStatus(supplierBytes, RecordStatusColumns.label(Boolean.TRUE));
    }

    @Test
    @DisplayName("Import templates keep their original columns without the status")
    void templatesShouldNotIncludeTheStatusColumn() {
        PersonImportFileParser parser = mock(PersonImportFileParser.class);
        when(parser.parseCsv(any())).thenReturn(Flux.just(person(Boolean.TRUE)));

        assertNoStatusColumn(new PersonImportTemplate(parser).generate().block(TIMEOUT));
        assertNoStatusColumn(new ProductImportTemplate(new ProductImportFileParser()).generate().block(TIMEOUT));
        assertNoStatusColumn(new SupplierImportTemplate(new SupplierImportFileParser()).generate().block(TIMEOUT));
    }

    // Each label is counted against the other status's report, so header words cancel out.
    private void assertPdfStatus(Function<Boolean, Mono<byte[]>> report) {
        String activeText = pdfText(report.apply(Boolean.TRUE));
        String inactiveText = pdfText(report.apply(Boolean.FALSE));
        String activeLabel = RecordStatusColumns.label(Boolean.TRUE);
        String inactiveLabel = RecordStatusColumns.label(Boolean.FALSE);

        assertTrue(activeText.contains(RecordStatusColumns.HEADER), "the PDF has no status header");
        assertEquals(occurrences(inactiveText, activeLabel) + ONE_STATUS_CELL, occurrences(activeText, activeLabel));
        assertEquals(occurrences(activeText, inactiveLabel) + ONE_STATUS_CELL,
                occurrences(inactiveText, inactiveLabel));
    }

    private long occurrences(String text, String label) {
        return Pattern.compile(Pattern.quote(label)).matcher(text).results().count();
    }

    private void assertExcelStatus(byte[] bytes, String expectedLabel) {
        try (XSSFWorkbook workbook = new XSSFWorkbook(new ByteArrayInputStream(bytes))) {
            var sheet = workbook.getSheetAt(0);
            var headerRow = sheet.getRow(HEADER_ROW_INDEX);
            int lastColumn = headerRow.getPhysicalNumberOfCells() - 1;
            assertTrue(RecordStatusColumns.HEADER.equals(headerRow.getCell(lastColumn).getStringCellValue()));
            assertTrue(expectedLabel.equals(sheet.getRow(FIRST_DATA_ROW_INDEX).getCell(lastColumn)
                    .getStringCellValue()));
        } catch (IOException exception) {
            throw new UncheckedIOException(exception);
        }
    }

    private void assertNoStatusColumn(byte[] bytes) {
        try (XSSFWorkbook workbook = new XSSFWorkbook(new ByteArrayInputStream(bytes))) {
            var sheet = workbook.getSheetAt(0);
            var headerRow = sheet.getRow(HEADER_ROW_INDEX);
            int lastColumn = headerRow.getPhysicalNumberOfCells() - 1;
            assertNotEquals(RecordStatusColumns.HEADER, headerRow.getCell(lastColumn).getStringCellValue());
            var dataRow = sheet.getRow(FIRST_DATA_ROW_INDEX);
            assertNotNull(dataRow);
            String lastCell = dataRow.getCell(lastColumn).getStringCellValue();
            assertNotEquals(RecordStatusColumns.label(Boolean.TRUE), lastCell);
            assertNotEquals(RecordStatusColumns.label(Boolean.FALSE), lastCell);
        } catch (IOException exception) {
            throw new UncheckedIOException(exception);
        }
    }

    private String pdfText(Mono<byte[]> source) {
        byte[] bytes = source.block(TIMEOUT);
        try (PdfReader reader = new PdfReader(bytes)) {
            return new PdfTextExtractor(reader).getTextFromPage(FIRST_PAGE);
        } catch (IOException exception) {
            throw new UncheckedIOException(exception);
        }
    }

    private PersonDTO person(Boolean status) {
        return PersonDTO.builder().id("PER001").documentType("DNI").documentNumber("12345678")
                .firstNames("Ana").lastNames("Quispe").phone("987654321").email("ana@example.com")
                .role(PersonRole.CUSTOMER).status(status)
                .customer(CustomerDTO.builder().address("Av. Los Olivos 123").geographicLocationId(150101).build())
                .build();
    }

    private ProductDTO product(Boolean status) {
        return ProductDTO.builder().id("PRD001").name("Fertilizer").brand("Brand")
                .description("Test product description").sanitaryRegistration("REG-001")
                .activeIngredient("Ingredient").toxicityLevel("III").requiresLicense(false)
                .categories(List.of("General")).price(12.5).status(status).build();
    }

    private SupplierDTO supplier(Boolean status) {
        return SupplierDTO.builder().id("SUP001").documentType("RUC").documentNumber("20123456789")
                .businessName("Agro One").contactName("Contact").phone("987654321")
                .email("supplier@example.com").address("Calle 1").geographicLocationId(150101)
                .productCategories(List.of("Seeds"))
                .certifications(Map.of("iso9001", true, "senasa_reg", "REG-1"))
                .status(status).build();
    }
}

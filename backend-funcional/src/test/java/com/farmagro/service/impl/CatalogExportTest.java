package com.farmagro.service.impl;

import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import com.farmagro.dto.CustomerDTO;
import com.farmagro.dto.PersonDTO;
import com.farmagro.dto.ProductDTO;
import com.farmagro.dto.SupplierDTO;
import com.farmagro.model.PersonRole;
import reactor.core.publisher.Flux;
import reactor.test.StepVerifier;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNotSame;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CatalogExportTest {

    private static final Duration TIMEOUT = Duration.ofSeconds(30);
    private static final String PDF_SIGNATURE = "%PDF-";
    // ExcelExportSupport writes the header on row 0 and the records from row 1 on.
    private static final int HEADER_ROW_INDEX = 0;
    private static final int FIRST_DATA_ROW_INDEX = 1;

    private static final String[] PERSON_HEADERS = {
            "ID (Opcional)", "Tipo Documento", "Número Documento", "Nombres / Razón Social", "Apellidos",
            "Teléfono", "Email", "Rol", "Dirección (Clientes)", "Ubigeo ID (Clientes)", "Contraseña Inicial",
            RecordStatusColumns.HEADER
    };
    private static final String[] PRODUCT_HEADERS = {
            "ID (Optional)", "Name", "Brand", "Health Registration", "Description", "Active Ingredient",
            "Toxicity Level (I/II/III/IV)", "Requires License (true/false)", "Categories (separated by |)",
            "Sale Price", "Image URL (Optional)", RecordStatusColumns.HEADER
    };
    private static final String[] SUPPLIER_HEADERS = {
            "ID (Opcional)", "Tipo Documento", "Número Documento", "Razón Social", "Contacto", "Teléfono",
            "Email", "Dirección", "Ubigeo ID", "Product Categories", "ISO9001 (true/false)", "SENASA Reg",
            RecordStatusColumns.HEADER
    };

    private final PersonPdfServiceImpl personPdfService = new PersonPdfServiceImpl();
    private final ProductPdfServiceImpl productPdfService = new ProductPdfServiceImpl();
    private final SupplierPdfServiceImpl supplierPdfService = new SupplierPdfServiceImpl();
    private final PersonExcelServiceImpl personExcelService = new PersonExcelServiceImpl();
    private final ProductExcelServiceImpl productExcelService = new ProductExcelServiceImpl();
    private final SupplierExcelServiceImpl supplierExcelService = new SupplierExcelServiceImpl();

    @Test
    @DisplayName("Person PDF export of two records produces a PDF")
    void personPdfShouldProduceAPdf() {
        StepVerifier.create(personPdfService.exportToPdf(Flux.just(person("PER001", "Ana"), person("PER002", "Luis"))))
                .assertNext(this::assertPdf)
                .expectComplete()
                .verify(TIMEOUT);
    }

    @Test
    @DisplayName("Product PDF export of two records produces a PDF")
    void productPdfShouldProduceAPdf() {
        StepVerifier.create(productPdfService.exportToPdf(List.of(product("PRD001", "Fertilizer A"),
                        product("PRD002", "Fertilizer B"))))
                .assertNext(this::assertPdf)
                .expectComplete()
                .verify(TIMEOUT);
    }

    @Test
    @DisplayName("Supplier PDF export of two records produces a PDF")
    void supplierPdfShouldProduceAPdf() {
        StepVerifier.create(supplierPdfService.exportToPdf(List.of(supplier("SUP001", "Agro One"),
                        supplier("SUP002", "Agro Two"))))
                .assertNext(this::assertPdf)
                .expectComplete()
                .verify(TIMEOUT);
    }

    @Test
    @DisplayName("PDF exports of empty lists still produce a valid PDF without error")
    void emptyPdfExportsShouldProduceAPdf() {
        StepVerifier.create(personPdfService.exportToPdf(Flux.empty()))
                .assertNext(this::assertPdf)
                .expectComplete()
                .verify(TIMEOUT);
        StepVerifier.create(productPdfService.exportToPdf(List.of()))
                .assertNext(this::assertPdf)
                .expectComplete()
                .verify(TIMEOUT);
        StepVerifier.create(supplierPdfService.exportToPdf(List.of()))
                .assertNext(this::assertPdf)
                .expectComplete()
                .verify(TIMEOUT);
    }

    @Test
    @DisplayName("Person Excel export has the current header row and one row per record")
    void personExcelShouldHaveHeaderAndOneRowPerRecord() {
        StepVerifier.create(personExcelService.exportToExcel(Flux.just(person("PER001", "Ana"), person("PER002", "Luis"))))
                .assertNext(bytes -> assertWorkbook(bytes, new ExpectedWorkbook("Persons FarmaGro",
                        PERSON_HEADERS, 3, new String[]{"Ana", "Luis"}, "PER001", "PER002")))
                .expectComplete()
                .verify(TIMEOUT);
    }

    @Test
    @DisplayName("Product Excel export has the current header row and one row per record")
    void productExcelShouldHaveHeaderAndOneRowPerRecord() {
        StepVerifier.create(productExcelService.exportToExcel(List.of(product("PRD001", "Fertilizer A"),
                        product("PRD002", "Fertilizer B"))))
                .assertNext(bytes -> assertWorkbook(bytes, new ExpectedWorkbook("Products FarmaGro",
                        PRODUCT_HEADERS, 1, new String[]{"Fertilizer A", "Fertilizer B"}, "PRD001", "PRD002")))
                .expectComplete()
                .verify(TIMEOUT);
    }

    @Test
    @DisplayName("Supplier Excel export has the current header row and one row per record")
    void supplierExcelShouldHaveHeaderAndOneRowPerRecord() {
        StepVerifier.create(supplierExcelService.exportToExcel(List.of(supplier("SUP001", "Agro One"),
                        supplier("SUP002", "Agro Two"))))
                .assertNext(bytes -> assertWorkbook(bytes, new ExpectedWorkbook("Proveedores FarmaGro",
                        SUPPLIER_HEADERS, 3, new String[]{"Agro One", "Agro Two"}, "SUP001", "SUP002")))
                .expectComplete()
                .verify(TIMEOUT);
    }

    @Test
    @DisplayName("An error in the person source reaches the PDF subscriber unchanged")
    void personPdfShouldPropagateSourceError() {
        IllegalStateException failure = new IllegalStateException("source failed");

        StepVerifier.create(personPdfService.exportToPdf(Flux.error(failure)))
                .expectErrorSatisfies(error -> assertSame(failure, error))
                .verify(TIMEOUT);
    }

    @Test
    @DisplayName("An error in the person source reaches the Excel subscriber unchanged")
    void personExcelShouldPropagateSourceError() {
        IllegalStateException failure = new IllegalStateException("source failed");

        StepVerifier.create(personExcelService.exportToExcel(Flux.error(failure)))
                .expectErrorSatisfies(error -> assertSame(failure, error))
                .verify(TIMEOUT);
    }

    @Test
    @DisplayName("Person PDF export subscribes to its source off the calling thread and still delivers the result")
    void personPdfShouldSubscribeOffTheCallingThread() {
        Thread callingThread = Thread.currentThread();
        AtomicReference<Thread> sourceThread = new AtomicReference<>();
        Flux<PersonDTO> source = Flux.defer(() -> {
            sourceThread.set(Thread.currentThread());
            return Flux.just(person("PER001", "Ana"), person("PER002", "Luis"));
        });

        StepVerifier.create(personPdfService.exportToPdf(source))
                .assertNext(this::assertPdf)
                .expectComplete()
                .verify(TIMEOUT);

        assertNotNull(sourceThread.get(), "the source was never subscribed");
        assertNotSame(callingThread, sourceThread.get());
    }

    @Test
    @DisplayName("Person Excel export subscribes to its source off the calling thread and still delivers the result")
    void personExcelShouldSubscribeOffTheCallingThread() {
        Thread callingThread = Thread.currentThread();
        AtomicReference<Thread> sourceThread = new AtomicReference<>();
        Flux<PersonDTO> source = Flux.defer(() -> {
            sourceThread.set(Thread.currentThread());
            return Flux.just(person("PER001", "Ana"), person("PER002", "Luis"));
        });

        StepVerifier.create(personExcelService.exportToExcel(source))
                .assertNext(bytes -> assertWorkbook(bytes, new ExpectedWorkbook("Persons FarmaGro",
                        PERSON_HEADERS, 3, new String[]{"Ana", "Luis"}, "PER001", "PER002")))
                .expectComplete()
                .verify(TIMEOUT);

        assertNotNull(sourceThread.get(), "the source was never subscribed");
        assertNotSame(callingThread, sourceThread.get());
    }

    private void assertPdf(byte[] bytes) {
        assertNotNull(bytes);
        assertTrue(bytes.length > PDF_SIGNATURE.length(), "the PDF is empty");
        assertEquals(PDF_SIGNATURE, new String(bytes, 0, PDF_SIGNATURE.length(), StandardCharsets.US_ASCII));
    }

    // valueColumn holds the text that identifies each record besides its ID, which is always column 0.
    private record ExpectedWorkbook(String sheetName, String[] headers, int valueColumn, String[] values,
                                    String... ids) {
    }

    private void assertWorkbook(byte[] bytes, ExpectedWorkbook expected) {
        try (XSSFWorkbook workbook = new XSSFWorkbook(new ByteArrayInputStream(bytes))) {
            Sheet sheet = workbook.getSheetAt(0);
            assertEquals(expected.sheetName(), sheet.getSheetName());
            Row headerRow = sheet.getRow(HEADER_ROW_INDEX);
            assertNotNull(headerRow);
            assertEquals(expected.headers().length, headerRow.getPhysicalNumberOfCells());
            for (int column = 0; column < expected.headers().length; column++) {
                assertEquals(expected.headers()[column], headerRow.getCell(column).getStringCellValue());
            }
            assertEquals(expected.ids().length + 1, sheet.getPhysicalNumberOfRows());
            assertEquals(HEADER_ROW_INDEX + expected.ids().length, sheet.getLastRowNum());
            int statusColumn = expected.headers().length - 1;
            for (int record = 0; record < expected.ids().length; record++) {
                Row row = sheet.getRow(FIRST_DATA_ROW_INDEX + record);
                assertNotNull(row);
                assertEquals(expected.ids()[record], row.getCell(0).getStringCellValue());
                assertEquals(expected.values()[record], row.getCell(expected.valueColumn()).getStringCellValue());
                assertEquals(RecordStatusColumns.label(Boolean.TRUE), row.getCell(statusColumn).getStringCellValue());
            }
        } catch (IOException exception) {
            throw new UncheckedIOException(exception);
        }
    }

    private PersonDTO person(String id, String firstNames) {
        return PersonDTO.builder().id(id).documentType("DNI").documentNumber("12345678").firstNames(firstNames)
                .lastNames("Quispe").phone("987654321").email(firstNames.toLowerCase() + "@example.com")
                .role(PersonRole.CUSTOMER).status(true)
                .customer(CustomerDTO.builder().address("Av. Los Olivos 123").geographicLocationId(150101).build())
                .build();
    }

    private ProductDTO product(String id, String name) {
        return ProductDTO.builder().id(id).name(name).brand("Brand").description("Test product description")
                .sanitaryRegistration("REG-001").activeIngredient("Ingredient").toxicityLevel("III")
                .requiresLicense(false).categories(List.of("General")).price(12.5).status(true).build();
    }

    private SupplierDTO supplier(String id, String businessName) {
        return SupplierDTO.builder().id(id).documentType("RUC").documentNumber("20123456789")
                .businessName(businessName).contactName("Contact").phone("987654321")
                .email("supplier@example.com").address("Calle 1").geographicLocationId(150101)
                .productCategories(List.of("Seeds")).certifications(Map.of("iso9001", true, "senasa_reg", "REG-1"))
                .status(true).build();
    }
}

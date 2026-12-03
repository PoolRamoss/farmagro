package com.farmagro.service.impl;

import io.netty.buffer.ByteBuf;
import io.netty.buffer.Unpooled;
import io.netty.buffer.UnpooledByteBufAllocator;
import jakarta.validation.Validator;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DefaultDataBufferFactory;
import org.springframework.core.io.buffer.NettyDataBufferFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.dto.ImportResultDTO;
import com.farmagro.dto.PersonDTO;
import com.farmagro.dto.ProductDTO;
import com.farmagro.dto.SupplierDTO;
import com.farmagro.service.PersonService;
import com.farmagro.service.ProductService;
import com.farmagro.service.SupplierService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.List;
import java.util.function.Function;
import java.util.function.IntConsumer;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ImportFileReadingTest {

    private static final int TEMPLATE_ROWS = 10;
    private static final String UNSUPPORTED_FORMAT = "Formato no compatible; use un archivo .xlsx o .csv";
    private static final String EMPTY_FILE = "El archivo está vacío";
    private static final String NO_FILE = "Debe seleccionar un archivo para importar";
    private static final String NO_RECORDS = "El archivo no contiene registros válidos para importar";
    private static final String PERSON_NO_RECORDS =
            "El archivo subido no contiene registros válidos para importar";
    private static final String PRODUCT_PROCESSING_ERROR =
            "Error al procesar el archivo de productos: no se pudo leer su contenido";
    private static final String SUPPLIER_PROCESSING_ERROR =
            "Error al procesar el archivo de proveedores: no se pudo leer su contenido";
    private static final String PERSON_PROCESSING_ERROR =
            "Error al procesar el archivo de personas: no se pudo leer su contenido";

    @Test
    @DisplayName("Valid CSV template imports every row")
    void shouldImportAllRowsFromCsv() {
        for (Importer importer : importers()) {
            StepVerifier.create(importer.action.apply(csvPart(importer, "data.csv")))
                    .assertNext(result -> assertFullImport(importer, result, TEMPLATE_ROWS))
                    .verifyComplete();
            importer.createCalls.accept(TEMPLATE_ROWS);
        }
    }

    @Test
    @DisplayName("Upper-case CSV extension is detected like the lower-case one")
    void shouldImportCsvWithUpperCaseExtension() {
        for (Importer importer : importers()) {
            StepVerifier.create(importer.action.apply(csvPart(importer, "DATA.CSV")))
                    .assertNext(result -> assertFullImport(importer, result, TEMPLATE_ROWS))
                    .verifyComplete();
            importer.createCalls.accept(TEMPLATE_ROWS);
        }
    }

    @Test
    @DisplayName("Generated xlsx template imports every row")
    void shouldImportAllRowsFromExcel() {
        for (Importer importer : importers()) {
            FilePart part = filePart("data.xlsx", Flux.just(wrap(importer.excelTemplate)));

            StepVerifier.create(importer.action.apply(part))
                    .assertNext(result -> assertFullImport(importer, result, TEMPLATE_ROWS))
                    .verifyComplete();
            importer.createCalls.accept(TEMPLATE_ROWS);
        }
    }

    @Test
    @DisplayName("Unreadable xlsx content is reported as a bad request with a fixed message and the cause")
    void shouldRejectUnreadableExcel() {
        byte[] garbage = "this is not a workbook".getBytes(StandardCharsets.UTF_8);
        for (Importer importer : importers()) {
            FilePart part = filePart("data.xlsx", Flux.just(wrap(garbage)));

            StepVerifier.create(importer.action.apply(part))
                    .expectErrorSatisfies(error -> {
                        ResponseStatusException status = assertInstanceOf(ResponseStatusException.class, error);
                        assertEquals(HttpStatus.BAD_REQUEST, status.getStatusCode(), importer.name);
                        assertEquals(importer.processingError, status.getReason(), importer.name);
                        assertNotNull(status.getCause(), importer.name);
                    })
                    .verify();
            importer.createCalls.accept(0);
        }
    }

    @Test
    @DisplayName("Unsupported extension is rejected without reading the content")
    void shouldRejectUnsupportedExtension() {
        for (Importer importer : importers()) {
            FilePart part = filePart("data.txt", Flux.just(wrap(importer.csv)));

            StepVerifier.create(importer.action.apply(part))
                    .expectErrorSatisfies(error -> assertBadRequest(importer, error, UNSUPPORTED_FORMAT))
                    .verify();
            verify(part, never()).content();
            importer.createCalls.accept(0);
        }
    }

    @Test
    @DisplayName("Empty content is rejected as an empty file")
    void shouldRejectEmptyContent() {
        for (Importer importer : importers()) {
            FilePart part = filePart("data.csv", Flux.empty());

            StepVerifier.create(importer.action.apply(part))
                    .expectErrorSatisfies(error -> assertBadRequest(importer, error, EMPTY_FILE))
                    .verify();
            importer.createCalls.accept(0);
        }
    }

    @Test
    @DisplayName("Missing file is rejected before any reading")
    void shouldRejectMissingFile() {
        for (Importer importer : importers()) {
            StepVerifier.create(importer.action.apply(null))
                    .expectErrorSatisfies(error -> assertBadRequest(importer, error, NO_FILE))
                    .verify();
            importer.createCalls.accept(0);
        }
    }

    @Test
    @DisplayName("CSV with only the header finishes with a no-records message")
    void shouldReportNoRecordsForHeaderOnlyCsv() {
        for (Importer importer : importers()) {
            FilePart part = filePart("data.csv", Flux.just(wrap(headerLine(importer.csv))));

            StepVerifier.create(importer.action.apply(part))
                    .assertNext(result -> {
                        assertEquals(List.of(importer.noRecords), result.getErrors(), importer.name);
                        assertEquals(0, result.getTotalRows(), importer.name);
                        assertEquals(0, result.getImportedCount(), importer.name);
                        assertEquals(0, result.getErrorCount(), importer.name);
                    })
                    .verifyComplete();
            importer.createCalls.accept(0);
        }
    }

    @Test
    @DisplayName("Content buffer is released after a successful import")
    void shouldReleaseBufferAfterImport() {
        NettyDataBufferFactory factory = new NettyDataBufferFactory(UnpooledByteBufAllocator.DEFAULT);
        for (Importer importer : importers()) {
            ByteBuf content = Unpooled.wrappedBuffer(importer.csv);
            DataBuffer buffer = factory.wrap(content);
            FilePart part = filePart("data.csv", Flux.just(buffer));

            StepVerifier.create(importer.action.apply(part))
                    .assertNext(result -> assertEquals(TEMPLATE_ROWS, result.getImportedCount(), importer.name))
                    .verifyComplete();
            assertEquals(0, content.refCnt(), importer.name);
        }
    }

    private static void assertFullImport(Importer importer, ImportResultDTO result, int rows) {
        assertEquals(rows, result.getTotalRows(), importer.name);
        assertEquals(rows, result.getImportedCount(), importer.name);
        assertEquals(0, result.getErrorCount(), importer.name);
        assertTrue(result.getErrors().isEmpty(), importer.name);
    }

    private static void assertBadRequest(Importer importer, Throwable error, String reason) {
        ResponseStatusException status = assertInstanceOf(ResponseStatusException.class, error);
        assertEquals(HttpStatus.BAD_REQUEST, status.getStatusCode(), importer.name);
        assertEquals(reason, status.getReason(), importer.name);
    }

    private static FilePart csvPart(Importer importer, String filename) {
        return filePart(filename, Flux.just(wrap(importer.csv)));
    }

    private static FilePart filePart(String filename, Flux<DataBuffer> content) {
        FilePart part = mock(FilePart.class);
        when(part.filename()).thenReturn(filename);
        when(part.content()).thenReturn(content);
        return part;
    }

    private static DataBuffer wrap(byte[] bytes) {
        return DefaultDataBufferFactory.sharedInstance.wrap(bytes);
    }

    private static byte[] headerLine(byte[] csv) {
        String text = new String(csv, StandardCharsets.UTF_8);
        String header = text.substring(0, text.indexOf('\n')).stripTrailing();
        return (header + "\n").getBytes(StandardCharsets.UTF_8);
    }

    private static byte[] readResource(String path) {
        try (InputStream input = ImportFileReadingTest.class.getClassLoader().getResourceAsStream(path)) {
            assertNotNull(input, path);
            return input.readAllBytes();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static Validator validator() {
        return mock(Validator.class, invocation -> Collections.emptySet());
    }

    private static List<Importer> importers() {
        return List.of(productImporter(), supplierImporter(), personImporter());
    }

    private static Importer productImporter() {
        ProductService service = mock(ProductService.class);
        when(service.create(any(ProductDTO.class))).thenAnswer(call -> Mono.just(call.getArgument(0)));
        ProductImportServiceImpl importer =
                new ProductImportServiceImpl(service, new ProductImportFileParser(), validator());
        return new Importer("product", new ImportTemplates(readResource("templates/product-template.csv"),
                new ProductImportTemplate(new ProductImportFileParser()).generate().block()), importer::importProducts,
                new ImportMessages(PRODUCT_PROCESSING_ERROR, NO_RECORDS),
                expectedCalls -> verify(service, times(expectedCalls)).create(any(ProductDTO.class)));
    }

    private static Importer supplierImporter() {
        SupplierService service = mock(SupplierService.class);
        when(service.create(any(SupplierDTO.class))).thenAnswer(call -> Mono.just(call.getArgument(0)));
        SupplierImportServiceImpl importer =
                new SupplierImportServiceImpl(service, new SupplierImportFileParser(), validator());
        byte[] workbook = new SupplierImportTemplate(new SupplierImportFileParser()).generate().block();
        return new Importer("supplier", new ImportTemplates(readResource("templates/supplier-template.csv"), workbook),
                importer::importSuppliers,
                new ImportMessages(SUPPLIER_PROCESSING_ERROR, NO_RECORDS),
                expectedCalls -> verify(service, times(expectedCalls)).create(any(SupplierDTO.class)));
    }

    private static Importer personImporter() {
        PersonService service = mock(PersonService.class);
        when(service.create(any(PersonDTO.class))).thenAnswer(call -> Mono.just(call.getArgument(0)));
        PersonImportServiceImpl importer =
                new PersonImportServiceImpl(service, new PersonImportFileParserImpl(), validator());
        byte[] workbook =
                new PersonImportTemplate(new PersonImportFileParserImpl()).generate().block();
        return new Importer("person", new ImportTemplates(readResource("templates/person-template.csv"), workbook),
                importer::importPersons, new ImportMessages(PERSON_PROCESSING_ERROR, PERSON_NO_RECORDS),
                expectedCalls -> verify(service, times(expectedCalls)).create(any(PersonDTO.class)));
    }

    private record ImportTemplates(byte[] csv, byte[] excel) {
    }

    private record ImportMessages(String processingError, String noRecords) {
    }

    private static final class Importer {
        private final String name;
        private final byte[] csv;
        private final byte[] excelTemplate;
        private final Function<FilePart, Mono<ImportResultDTO>> action;
        private final String processingError;
        private final String noRecords;
        private final IntConsumer createCalls;

        private Importer(String name, ImportTemplates templates, Function<FilePart, Mono<ImportResultDTO>> action,
                         ImportMessages messages, IntConsumer createCalls) {
            this.name = name;
            this.csv = templates.csv();
            this.excelTemplate = templates.excel();
            this.action = action;
            this.processingError = messages.processingError();
            this.noRecords = messages.noRecords();
            this.createCalls = createCalls;
        }
    }
}

package com.farmagro.service.impl;

import jakarta.validation.Validator;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.buffer.DefaultDataBufferFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.dto.ImportResultDTO;
import com.farmagro.service.PersonImportFileParser;
import com.farmagro.service.PersonService;
import com.farmagro.service.ProductService;
import com.farmagro.service.SupplierService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.function.Function;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ImportFailureMessagesTest {

    private static final String DETAIL = "poi internal detail";
    private static final String WORKBOOK_NAME = "data.xlsx";
    private static final byte[] CONTENT = "not a workbook".getBytes(StandardCharsets.UTF_8);
    private static final String PERSON_MESSAGE =
            "Error al procesar el archivo de personas: no se pudo leer su contenido";
    private static final String PRODUCT_MESSAGE =
            "Error al procesar el archivo de productos: no se pudo leer su contenido";
    private static final String SUPPLIER_MESSAGE =
            "Error al procesar el archivo de proveedores: no se pudo leer su contenido";

    @Test
    @DisplayName("A person file that cannot be read answers 400 with a fixed message and keeps the cause")
    void personFileFailureShouldUseFixedMessage() {
        for (RuntimeException cause : causes()) {
            PersonImportFileParser parser = mock(PersonImportFileParser.class);
            when(parser.parseExcel(any())).thenReturn(Flux.error(cause));
            PersonImportServiceImpl service = new PersonImportServiceImpl(mock(PersonService.class), parser,
                    mock(Validator.class));

            verifyFailure(service::importPersons, PERSON_MESSAGE, cause);
        }
    }

    @Test
    @DisplayName("A product file that cannot be read answers 400 with a fixed message and keeps the cause")
    void productFileFailureShouldUseFixedMessage() {
        for (RuntimeException cause : causes()) {
            ProductImportFileParser parser = mock(ProductImportFileParser.class);
            when(parser.parseExcel(any())).thenReturn(Flux.error(cause));
            ProductImportServiceImpl service = new ProductImportServiceImpl(mock(ProductService.class), parser,
                    mock(Validator.class));

            verifyFailure(service::importProducts, PRODUCT_MESSAGE, cause);
        }
    }

    @Test
    @DisplayName("A supplier file that cannot be read answers 400 with a fixed message and keeps the cause")
    void supplierFileFailureShouldUseFixedMessage() {
        for (RuntimeException cause : causes()) {
            SupplierImportFileParser parser = mock(SupplierImportFileParser.class);
            when(parser.parseExcel(any())).thenReturn(Flux.error(cause));
            SupplierImportServiceImpl service = new SupplierImportServiceImpl(mock(SupplierService.class), parser,
                    mock(Validator.class));

            verifyFailure(service::importSuppliers, SUPPLIER_MESSAGE, cause);
        }
    }

    // One cause carries a technical detail and the other has no message at all.
    private static List<RuntimeException> causes() {
        return List.of(new IllegalStateException(DETAIL), new IllegalStateException());
    }

    private static void verifyFailure(Function<FilePart, Mono<ImportResultDTO>> importer, String message,
                                      Throwable cause) {
        StepVerifier.create(importer.apply(workbookPart()))
                .expectErrorSatisfies(error -> {
                    ResponseStatusException status = assertInstanceOf(ResponseStatusException.class, error);
                    assertEquals(HttpStatus.BAD_REQUEST, status.getStatusCode());
                    assertEquals(message, status.getReason());
                    assertFalse(status.getReason().contains(DETAIL));
                    assertSame(cause, status.getCause());
                })
                .verify();
    }

    private static FilePart workbookPart() {
        FilePart part = mock(FilePart.class);
        when(part.filename()).thenReturn(WORKBOOK_NAME);
        when(part.content()).thenReturn(Flux.just(DefaultDataBufferFactory.sharedInstance.wrap(CONTENT)));
        return part;
    }
}

package com.farmagro.service.impl;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.buffer.DefaultDataBufferFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.dto.ImportResultDTO;
import com.farmagro.dto.PersonDTO;
import com.farmagro.dto.ProductDTO;
import com.farmagro.dto.SupplierDTO;
import com.farmagro.service.PersonImportFileParser;
import com.farmagro.service.PersonService;
import com.farmagro.service.ProductService;
import com.farmagro.service.SupplierService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Set;
import java.util.function.Function;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ImportRowOutcomeTest {

    private static final String CONFLICT_REASON = "Ya existe un registro con ese documento";
    private static final String BROKEN_DETAIL = "Conexión perdida";
    private static final byte[] CONTENT = "rows".getBytes(StandardCharsets.UTF_8);
    private static final int ROW_COUNT = 5;
    private static final int IMPORTED_ROWS = 2;
    private static final int FAILED_ROWS = 3;

    private static ValidatorFactory validatorFactory;
    private static Validator realValidator;

    @BeforeAll
    static void createValidator() {
        validatorFactory = Validation.buildDefaultValidatorFactory();
        realValidator = validatorFactory.getValidator();
    }

    @AfterAll
    static void closeValidator() {
        validatorFactory.close();
    }

    @Test
    @DisplayName("Person rows are imported in order and each failed row is reported with its document and name")
    void personRowsShouldReportEachOutcome() {
        Rows<PersonDTO> rows = new Rows<>(person("111", "Ana"), person("222", "Luis"), person("333", "Rosa"),
                person("444", "Juan"), person("555", "Eva"));
        PersonImportFileParser parser = mock(PersonImportFileParser.class);
        when(parser.parseCsv(any())).thenReturn(Flux.fromIterable(rows.all()));
        PersonService service = mock(PersonService.class);
        when(service.create(any(PersonDTO.class))).thenAnswer(call -> created(call.getArgument(0), rows));
        Validator validator = rejecting(rows.invalid(),
                realValidator.validateValue(PersonDTO.class, "documentNumber", ""));

        verifyOutcome(new PersonImportServiceImpl(service, parser, validator)::importPersons, rows, List.of(
                "Doc 222 (Luis): El número de documento es obligatorio",
                "Doc 333 (Rosa): " + CONFLICT_REASON,
                "Doc 444 (Juan): " + BROKEN_DETAIL));
    }

    @Test
    @DisplayName("Product rows are imported in order and each failed row is reported with its name")
    void productRowsShouldReportEachOutcome() {
        Rows<ProductDTO> rows = new Rows<>(product("Abono A"), product("Abono B"), product("Abono C"),
                product("Abono D"), product("Abono E"));
        ProductImportFileParser parser = mock(ProductImportFileParser.class);
        when(parser.parseCsv(any())).thenReturn(Flux.fromIterable(rows.all()));
        ProductService service = mock(ProductService.class);
        when(service.create(any(ProductDTO.class))).thenAnswer(call -> created(call.getArgument(0), rows));
        Validator validator = rejecting(rows.invalid(), realValidator.validateValue(ProductDTO.class, "name", ""));

        verifyOutcome(new ProductImportServiceImpl(service, parser, validator)::importProducts, rows, List.of(
                "Producto 'Abono B': El nombre del producto es obligatorio",
                "Producto 'Abono C': " + CONFLICT_REASON,
                "Producto 'Abono D': " + BROKEN_DETAIL));
    }

    @Test
    @DisplayName("Supplier rows are imported in order and each failed row is reported with its sheet row number")
    void supplierRowsShouldReportEachOutcome() {
        Rows<SupplierDTO> rows = new Rows<>(supplier("20100000001"), supplier("20100000002"),
                supplier("20100000003"), supplier("20100000004"), supplier("20100000005"));
        SupplierImportFileParser parser = mock(SupplierImportFileParser.class);
        when(parser.parseCsv(any())).thenReturn(Flux.fromIterable(rows.all()));
        SupplierService service = mock(SupplierService.class);
        when(service.create(any(SupplierDTO.class))).thenAnswer(call -> created(call.getArgument(0), rows));
        Validator validator = rejecting(rows.invalid(),
                realValidator.validateValue(SupplierDTO.class, "businessName", ""));

        verifyOutcome(new SupplierImportServiceImpl(service, parser, validator)::importSuppliers, rows, List.of(
                "Fila 3: La razón social es obligatoria",
                "Fila 4: " + CONFLICT_REASON,
                "Fila 5: " + BROKEN_DETAIL));
    }

    private static void verifyOutcome(Function<FilePart, Mono<ImportResultDTO>> importer, Rows<?> rows,
                                      List<String> errors) {
        StepVerifier.create(importer.apply(csvPart()))
                .assertNext(result -> {
                    assertEquals(ROW_COUNT, result.getTotalRows());
                    assertEquals(IMPORTED_ROWS, result.getImportedCount());
                    assertEquals(FAILED_ROWS, result.getErrorCount());
                    assertEquals(errors, result.getErrors());
                    assertEquals(List.of(rows.first(), rows.last()), result.getImported());
                })
                .verifyComplete();
    }

    private static <T> Mono<T> created(T row, Rows<T> rows) {
        if (row == rows.conflict()) {
            return Mono.error(new ResponseStatusException(HttpStatus.CONFLICT, CONFLICT_REASON));
        }
        if (row == rows.broken()) {
            return Mono.error(new IllegalStateException(BROKEN_DETAIL));
        }
        return Mono.just(row);
    }

    // Answers the real violations for the invalid row and none for the others.
    private static Validator rejecting(Object invalidRow, Set<? extends ConstraintViolation<?>> violations) {
        return mock(Validator.class, invocation -> invocation.getArguments().length > 0
                && invocation.getArgument(0) == invalidRow ? violations : Set.of());
    }

    private static FilePart csvPart() {
        FilePart part = mock(FilePart.class);
        when(part.filename()).thenReturn("rows.csv");
        when(part.content()).thenReturn(Flux.just(DefaultDataBufferFactory.sharedInstance.wrap(CONTENT)));
        return part;
    }

    private static PersonDTO person(String documentNumber, String firstNames) {
        return PersonDTO.builder().documentNumber(documentNumber).firstNames(firstNames).build();
    }

    private static ProductDTO product(String name) {
        return ProductDTO.builder().name(name).build();
    }

    private static SupplierDTO supplier(String documentNumber) {
        return SupplierDTO.builder().documentNumber(documentNumber).build();
    }

    private record Rows<T>(T first, T invalid, T conflict, T broken, T last) {

        List<T> all() {
            return List.of(first, invalid, conflict, broken, last);
        }
    }
}

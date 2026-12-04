package com.farmagro.rest;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.reactive.server.MockServerConfigurer;
import org.springframework.test.web.reactive.server.WebTestClient;
import org.springframework.web.server.adapter.WebHttpHandlerBuilder;
import com.farmagro.service.PersonExportService;
import com.farmagro.service.PersonImportService;
import com.farmagro.service.PersonService;
import com.farmagro.service.ProductExportService;
import com.farmagro.service.ProductImageService;
import com.farmagro.service.ProductImportService;
import com.farmagro.service.ProductService;
import com.farmagro.service.SupplierExportService;
import com.farmagro.service.SupplierImportService;
import com.farmagro.service.SupplierService;
import com.farmagro.util.RecordStatusFilter;
import reactor.core.publisher.Mono;

import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class MasterExportHttpTest {

    private static final String PRODUCTS_PATH = "/api/v1/products";
    private static final String SUPPLIERS_PATH = "/api/v1/suppliers";
    private static final String PERSONS_PATH = "/api/v1/persons";
    private static final String EXCEL_PATH = "/export/excel";
    private static final String PDF_PATH = "/export/pdf";
    private static final String STATUS_PARAM = "status";
    private static final String UNKNOWN_STATUS = "DELETED";
    private static final String EMPTY_STATUS = "";
    private static final String INVALID_STATUS_PREFIX = "Estado inválido: '";
    private static final String INVALID_STATUS_SUFFIX = "'. Valores permitidos: ACTIVE, INACTIVE, ALL";
    private static final byte[] EXPORT_BYTES = {1, 2, 3};
    private static final int FIRST_HANDLER_POSITION = 0;
    // The filter ignores letter case, so each value is sent in a different one.
    private static final Map<String, RecordStatusFilter> STATUS_INPUTS = Map.of(
            "ACTIVE", RecordStatusFilter.ACTIVE,
            "inactive", RecordStatusFilter.INACTIVE,
            "All", RecordStatusFilter.ALL);

    private enum Endpoint {
        PRODUCT_EXCEL(PRODUCTS_PATH + EXCEL_PATH),
        PRODUCT_PDF(PRODUCTS_PATH + PDF_PATH),
        SUPPLIER_EXCEL(SUPPLIERS_PATH + EXCEL_PATH),
        SUPPLIER_PDF(SUPPLIERS_PATH + PDF_PATH),
        PERSON_EXCEL(PERSONS_PATH + EXCEL_PATH),
        PERSON_PDF(PERSONS_PATH + PDF_PATH);

        private final String path;

        Endpoint(String path) {
            this.path = path;
        }
    }

    private record Fixture(WebTestClient client, ProductExportService products,
                           SupplierExportService suppliers, PersonExportService persons) {
    }

    // The application registers GlobalExceptionHandlerRest as a WebExceptionHandler, not as a controller advice.
    private static final class ApplicationErrorHandler implements MockServerConfigurer {

        @Override
        public void beforeServerCreated(WebHttpHandlerBuilder builder) {
            builder.exceptionHandlers(handlers ->
                    handlers.add(FIRST_HANDLER_POSITION, new GlobalExceptionHandlerRest()));
        }
    }

    @Test
    @DisplayName("Each export endpoint answers 200 and asks the service for ALL when no status is sent")
    void exportsWithoutStatusShouldUseAll() {
        for (Endpoint endpoint : Endpoint.values()) {
            Fixture fixture = fixture();

            fixture.client().get().uri(endpoint.path)
                    .exchange()
                    .expectStatus().isOk();

            verifyExport(fixture, endpoint, RecordStatusFilter.ALL);
        }
    }

    @Test
    @DisplayName("Each export endpoint forwards ACTIVE, INACTIVE and ALL to the service in any letter case")
    void exportsShouldForwardTheRequestedStatus() {
        for (Endpoint endpoint : Endpoint.values()) {
            STATUS_INPUTS.forEach((input, expected) -> {
                Fixture fixture = fixture();

                request(fixture, endpoint, input).expectStatus().isOk();

                verifyExport(fixture, endpoint, expected);
            });
        }
    }

    @Test
    @DisplayName("An unknown status answers 400 with the application's JSON error body and skips the export")
    void unknownStatusShouldAnswerBadRequest() {
        for (Endpoint endpoint : Endpoint.values()) {
            assertBadRequest(endpoint, UNKNOWN_STATUS);
        }
    }

    @Test
    @DisplayName("An empty status answers 400 instead of falling back to ALL")
    void emptyStatusShouldAnswerBadRequest() {
        for (Endpoint endpoint : Endpoint.values()) {
            assertBadRequest(endpoint, EMPTY_STATUS);
        }
    }

    private void assertBadRequest(Endpoint endpoint, String status) {
        Fixture fixture = fixture();

        request(fixture, endpoint, status)
                .expectStatus().isEqualTo(HttpStatus.BAD_REQUEST)
                .expectHeader().contentType(MediaType.APPLICATION_JSON)
                .expectBody()
                .jsonPath("$.timestamp").exists()
                .jsonPath("$.status").isEqualTo(HttpStatus.BAD_REQUEST.value())
                .jsonPath("$.error").isEqualTo(HttpStatus.BAD_REQUEST.getReasonPhrase())
                .jsonPath("$.message").isEqualTo(INVALID_STATUS_PREFIX + status + INVALID_STATUS_SUFFIX)
                .jsonPath("$.path").isEqualTo(endpoint.path);

        verifyNoInteractions(fixture.products(), fixture.suppliers(), fixture.persons());
    }

    private WebTestClient.ResponseSpec request(Fixture fixture, Endpoint endpoint, String status) {
        return fixture.client().get()
                .uri(uriBuilder -> uriBuilder.path(endpoint.path).queryParam(STATUS_PARAM, status).build())
                .exchange();
    }

    private void verifyExport(Fixture fixture, Endpoint endpoint, RecordStatusFilter expected) {
        switch (endpoint) {
            case PRODUCT_EXCEL -> verify(fixture.products()).exportExcel(expected);
            case PRODUCT_PDF -> verify(fixture.products()).exportPdf(expected);
            case SUPPLIER_EXCEL -> verify(fixture.suppliers()).exportExcel(expected);
            case SUPPLIER_PDF -> verify(fixture.suppliers()).exportPdf(expected);
            case PERSON_EXCEL -> verify(fixture.persons()).exportExcel(expected);
            case PERSON_PDF -> verify(fixture.persons()).exportPdf(expected);
        }
    }

    private Fixture fixture() {
        ProductExportService products = mock(ProductExportService.class);
        when(products.exportExcel(any(RecordStatusFilter.class))).thenReturn(Mono.just(EXPORT_BYTES));
        when(products.exportPdf(any(RecordStatusFilter.class))).thenReturn(Mono.just(EXPORT_BYTES));
        SupplierExportService suppliers = mock(SupplierExportService.class);
        when(suppliers.exportExcel(any(RecordStatusFilter.class))).thenReturn(Mono.just(EXPORT_BYTES));
        when(suppliers.exportPdf(any(RecordStatusFilter.class))).thenReturn(Mono.just(EXPORT_BYTES));
        PersonExportService persons = mock(PersonExportService.class);
        when(persons.exportExcel(any(RecordStatusFilter.class))).thenReturn(Mono.just(EXPORT_BYTES));
        when(persons.exportPdf(any(RecordStatusFilter.class))).thenReturn(Mono.just(EXPORT_BYTES));
        WebTestClient client = WebTestClient
                .bindToController(
                        new ProductRest(mock(ProductService.class), mock(ProductImportService.class), products,
                                mock(ProductImageService.class)),
                        new SupplierRest(mock(SupplierService.class), suppliers, mock(SupplierImportService.class)),
                        new PersonRest(mock(PersonService.class), mock(PersonImportService.class), persons))
                .apply(new ApplicationErrorHandler())
                .build();
        return new Fixture(client, products, suppliers, persons);
    }
}

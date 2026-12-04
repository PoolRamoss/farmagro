package com.farmagro.rest;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.stubbing.Answer;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.service.ProductExportService;
import com.farmagro.service.ProductImageService;
import com.farmagro.service.ProductImportService;
import com.farmagro.service.PersonExportService;
import com.farmagro.service.PersonImportService;
import com.farmagro.service.PersonService;
import com.farmagro.service.ProductService;
import com.farmagro.service.SupplierExportService;
import com.farmagro.service.SupplierImportService;
import com.farmagro.service.SupplierService;
import com.farmagro.util.RecordStatusFilter;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.lang.reflect.Method;
import java.util.Arrays;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

class MasterExportStatusEndpointTest {

    private static final String EXCEL_METHOD = "exportExcel";
    private static final String PDF_METHOD = "exportPdf";
    private static final String ACTIVE_INPUT = " active ";
    private static final String INACTIVE_INPUT = "INACTIVE";
    private static final String INVALID_INPUT = "DELETED";
    private static final byte[] EXPORT_BYTES = {1, 2, 3};

    @Test
    @DisplayName("Product export endpoints forward the status filter and reject invalid values")
    void productExportEndpointsShouldValidateAndForwardStatus() {
        AtomicReference<Object> receivedFilter = new AtomicReference<>();
        ProductExportService exportService = mock(ProductExportService.class, captureFilter(receivedFilter));
        ProductRest controller = new ProductRest(mock(ProductService.class), mock(ProductImportService.class),
                exportService, mock(ProductImageService.class));

        assertFilterIsForwarded(controller, EXCEL_METHOD, ACTIVE_INPUT, RecordStatusFilter.ACTIVE, receivedFilter);
        assertFilterIsForwarded(controller, PDF_METHOD, INACTIVE_INPUT, RecordStatusFilter.INACTIVE, receivedFilter);
        assertInvalidStatusIsRejected(controller, EXCEL_METHOD);
        assertInvalidStatusIsRejected(controller, PDF_METHOD);
    }

    @Test
    @DisplayName("Supplier export endpoints forward the status filter and reject invalid values")
    void supplierExportEndpointsShouldValidateAndForwardStatus() {
        AtomicReference<Object> receivedFilter = new AtomicReference<>();
        SupplierExportService exportService = mock(SupplierExportService.class, captureFilter(receivedFilter));
        SupplierRest controller = new SupplierRest(mock(SupplierService.class), exportService,
                mock(SupplierImportService.class));

        assertFilterIsForwarded(controller, EXCEL_METHOD, ACTIVE_INPUT, RecordStatusFilter.ACTIVE, receivedFilter);
        assertFilterIsForwarded(controller, PDF_METHOD, INACTIVE_INPUT, RecordStatusFilter.INACTIVE, receivedFilter);
        assertInvalidStatusIsRejected(controller, EXCEL_METHOD);
        assertInvalidStatusIsRejected(controller, PDF_METHOD);
    }

    @Test
    @DisplayName("Person export endpoints keep returning all records when no status is sent")
    void personExportEndpointsShouldDefaultToAllRecords() {
        AtomicReference<Object> receivedFilter = new AtomicReference<>();
        PersonExportService exportService = mock(PersonExportService.class, captureFilter(receivedFilter));
        PersonRest controller = new PersonRest(mock(PersonService.class), mock(PersonImportService.class),
                exportService);

        StepVerifier.create(invokeWithoutStatus(controller, EXCEL_METHOD))
                .expectNextCount(1)
                .expectComplete()
                .verify();
        assertEquals(RecordStatusFilter.ALL, receivedFilter.get());

        StepVerifier.create(invokeWithoutStatus(controller, PDF_METHOD))
                .expectNextCount(1)
                .expectComplete()
                .verify();
        assertEquals(RecordStatusFilter.ALL, receivedFilter.get());
    }

    @Test
    @DisplayName("Person export endpoints forward the status filter and reject invalid values")
    void personExportEndpointsShouldValidateAndForwardStatus() {
        AtomicReference<Object> receivedFilter = new AtomicReference<>();
        PersonExportService exportService = mock(PersonExportService.class, captureFilter(receivedFilter));
        PersonRest controller = new PersonRest(mock(PersonService.class), mock(PersonImportService.class),
                exportService);

        assertFilterIsForwarded(controller, EXCEL_METHOD, ACTIVE_INPUT, RecordStatusFilter.ACTIVE, receivedFilter);
        assertFilterIsForwarded(controller, PDF_METHOD, INACTIVE_INPUT, RecordStatusFilter.INACTIVE, receivedFilter);
        assertInvalidStatusIsRejected(controller, EXCEL_METHOD);
        assertInvalidStatusIsRejected(controller, PDF_METHOD);
    }

    private Answer<Object> captureFilter(AtomicReference<Object> receivedFilter) {
        return invocation -> {
            if (invocation.getArguments().length > 0) {
                receivedFilter.set(invocation.getArgument(0));
            }
            return Mono.just(EXPORT_BYTES);
        };
    }

    private void assertFilterIsForwarded(Object controller, String methodName, String input,
                                         RecordStatusFilter expected, AtomicReference<Object> receivedFilter) {
        StepVerifier.create(invoke(controller, methodName, input))
                .expectNextCount(1)
                .expectComplete()
                .verify();
        assertEquals(expected, receivedFilter.get());
    }

    private void assertInvalidStatusIsRejected(Object controller, String methodName) {
        StepVerifier.create(invoke(controller, methodName, INVALID_INPUT))
                .expectErrorSatisfies(error -> {
                    assertTrue(error instanceof ResponseStatusException);
                    ResponseStatusException exception = (ResponseStatusException) error;
                    assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
                })
                .verify();
    }

    @SuppressWarnings("unchecked")
    private Mono<ResponseEntity<byte[]>> invokeWithoutStatus(Object controller, String methodName) {
        try {
            return (Mono<ResponseEntity<byte[]>>) exportMethod(controller, methodName)
                    .invoke(controller, new Object[]{null});
        } catch (ReflectiveOperationException exception) {
            throw new IllegalStateException(exception);
        }
    }

    @SuppressWarnings("unchecked")
    private Mono<ResponseEntity<byte[]>> invoke(Object controller, String methodName, String status) {
        try {
            return (Mono<ResponseEntity<byte[]>>) exportMethod(controller, methodName).invoke(controller, status);
        } catch (ReflectiveOperationException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private Method exportMethod(Object controller, String methodName) {
        return Arrays.stream(controller.getClass().getDeclaredMethods())
                .filter(candidate -> candidate.getName().equals(methodName))
                .findFirst()
                .orElseThrow();
    }
}

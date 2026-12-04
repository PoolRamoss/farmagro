package com.farmagro.rest;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.stubbing.Answer;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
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
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.lang.reflect.Method;
import java.util.Arrays;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

class MasterExportEndpointContractTest {

    private static final String EXCEL_CONTENT_TYPE =
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    private static final String PRODUCTS_PATH = "/api/v1/products";
    private static final String SUPPLIERS_PATH = "/api/v1/suppliers";
    private static final String PERSONS_PATH = "/api/v1/persons";
    private static final String EXCEL_PATH = "/export/excel";
    private static final String PDF_PATH = "/export/pdf";
    private static final String PRODUCTS_EXCEL_FILE = "attachment; filename=\"products_farmagro.xlsx\"";
    private static final String PRODUCTS_PDF_FILE = "attachment; filename=\"products_farmagro.pdf\"";
    private static final String SUPPLIERS_EXCEL_FILE = "attachment; filename=\"suppliers_farmagro.xlsx\"";
    private static final String SUPPLIERS_PDF_FILE = "attachment; filename=\"suppliers_farmagro.pdf\"";
    private static final String PERSONS_EXCEL_FILE = "attachment; filename=\"persons_farmagro.xlsx\"";
    private static final String PERSONS_PDF_FILE = "attachment; filename=\"persons_farmagro.pdf\"";
    private static final byte[] EXPORT_BYTES = {1, 2, 3};
    private static final Object[] NO_ARGUMENTS = new Object[0];
    private static final String EXCEL_METHOD = "exportExcel";
    private static final String PDF_METHOD = "exportPdf";

    @Test
    @DisplayName("Product export endpoints keep their routes, filenames and content types")
    void productExportEndpointsShouldKeepTheirContract() {
        ProductExportService exportService = mock(ProductExportService.class, returnsBytes());
        ProductRest controller = new ProductRest(mock(ProductService.class), mock(ProductImportService.class),
                exportService, mock(ProductImageService.class));

        assertRoutes(controller, PRODUCTS_PATH);
        assertDownload(controller, EXCEL_METHOD, PRODUCTS_EXCEL_FILE, EXCEL_CONTENT_TYPE);
        assertDownload(controller, PDF_METHOD, PRODUCTS_PDF_FILE, MediaType.APPLICATION_PDF_VALUE);
    }

    @Test
    @DisplayName("Supplier export endpoints keep their routes, filenames and content types")
    void supplierExportEndpointsShouldKeepTheirContract() {
        SupplierExportService exportService = mock(SupplierExportService.class, returnsBytes());
        SupplierRest controller = new SupplierRest(mock(SupplierService.class), exportService,
                mock(SupplierImportService.class));

        assertRoutes(controller, SUPPLIERS_PATH);
        assertDownload(controller, EXCEL_METHOD, SUPPLIERS_EXCEL_FILE, EXCEL_CONTENT_TYPE);
        assertDownload(controller, PDF_METHOD, SUPPLIERS_PDF_FILE, MediaType.APPLICATION_PDF_VALUE);
    }

    @Test
    @DisplayName("Person export endpoints keep their routes, filenames and content types")
    void personExportEndpointsShouldKeepTheirContract() {
        PersonExportService exportService = mock(PersonExportService.class, returnsBytes());
        PersonRest controller = new PersonRest(mock(PersonService.class), mock(PersonImportService.class),
                exportService);

        assertRoutes(controller, PERSONS_PATH);
        assertDownload(controller, EXCEL_METHOD, PERSONS_EXCEL_FILE, EXCEL_CONTENT_TYPE);
        assertDownload(controller, PDF_METHOD, PERSONS_PDF_FILE, MediaType.APPLICATION_PDF_VALUE);
    }

    private Answer<Object> returnsBytes() {
        return invocation -> Mono.just(EXPORT_BYTES);
    }

    private void assertRoutes(Object controller, String expectedBasePath) {
        RequestMapping baseMapping = controller.getClass().getAnnotation(RequestMapping.class);
        assertNotNull(baseMapping);
        assertArrayEquals(new String[]{expectedBasePath}, baseMapping.value());
        assertEquals(EXCEL_PATH, exportMethod(controller, EXCEL_METHOD).getAnnotation(GetMapping.class).value()[0]);
        assertEquals(PDF_PATH, exportMethod(controller, PDF_METHOD).getAnnotation(GetMapping.class).value()[0]);
    }

    private void assertDownload(Object controller, String methodName, String expectedFile, String expectedType) {
        StepVerifier.create(invokeExport(controller, methodName))
                .assertNext(response -> assertResponse(response, expectedFile, expectedType))
                .expectComplete()
                .verify();
    }

    private void assertResponse(ResponseEntity<byte[]> response, String expectedFile, String expectedType) {
        assertTrue(response.getStatusCode().is2xxSuccessful());
        assertEquals(expectedFile, response.getHeaders().getFirst(HttpHeaders.CONTENT_DISPOSITION));
        assertEquals(expectedType, response.getHeaders().getContentType().toString());
        assertSame(EXPORT_BYTES, response.getBody());
    }

    private Method exportMethod(Object controller, String methodName) {
        return Arrays.stream(controller.getClass().getDeclaredMethods())
                .filter(candidate -> candidate.getName().equals(methodName))
                .findFirst()
                .orElseThrow();
    }

    @SuppressWarnings("unchecked")
    private Mono<ResponseEntity<byte[]>> invokeExport(Object controller, String methodName) {
        Method method = exportMethod(controller, methodName);
        Object[] arguments = method.getParameterCount() == 0 ? NO_ARGUMENTS : new Object[]{null};
        try {
            return (Mono<ResponseEntity<byte[]>>) method.invoke(controller, arguments);
        } catch (ReflectiveOperationException exception) {
            throw new IllegalStateException(exception);
        }
    }
}

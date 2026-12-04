package com.farmagro.rest;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Answers;
import org.mockito.stubbing.Answer;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.reactive.server.MockServerConfigurer;
import org.springframework.test.web.reactive.server.WebTestClient;
import org.springframework.web.server.adapter.WebHttpHandlerBuilder;
import com.farmagro.config.PageQueryConfig;
import com.farmagro.service.PersonExportService;
import com.farmagro.service.PersonImportService;
import com.farmagro.service.PersonService;
import com.farmagro.service.ProductExportService;
import com.farmagro.service.ProductImageService;
import com.farmagro.service.ProductImportService;
import com.farmagro.service.ProductService;
import com.farmagro.service.PurchaseService;
import com.farmagro.service.SaleService;
import com.farmagro.service.SupplierExportService;
import com.farmagro.service.SupplierImportService;
import com.farmagro.service.SupplierService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.stream.Stream;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

// Pins how every paged list endpoint reads ?page=&size= and which default size it applies.
class PagingParametersTest {

    private static final int FIRST_HANDLER_POSITION = 0;
    private static final int DEFAULT_PAGE = 0;
    private static final int DEFAULT_PAGE_SIZE = 20;
    private static final int DEFAULT_LIST_PAGE_SIZE = 100;
    private static final int REQUESTED_PAGE = 2;
    private static final int REQUESTED_SIZE = 5;
    private static final String ROLE = "CLIENT";
    private static final String CUSTOMER_ID = "PER002";
    private static final String SELLER_ID = "PER001";
    private static final String ORDER_STATUS = "PAID";
    private static final String NOT_A_NUMBER = "abc";
    private static final String DECIMAL_NUMBER = "1.5";
    private static final String INVALID_INPUT_MESSAGE =
            "La solicitud tiene datos con formato o tipo incorrecto, o le falta un parámetro obligatorio";

    private final PersonService personService = mock(PersonService.class, emptyAnswers());
    private final ProductService productService = mock(ProductService.class, emptyAnswers());
    private final SupplierService supplierService = mock(SupplierService.class, emptyAnswers());
    private final SaleService saleService = mock(SaleService.class, emptyAnswers());
    private final PurchaseService purchaseService = mock(PurchaseService.class, emptyAnswers());
    private final WebTestClient client = WebTestClient.bindToController(
                    new PersonRest(personService, mock(PersonImportService.class), mock(PersonExportService.class)),
                    new ProductRest(productService, mock(ProductImportService.class), mock(ProductExportService.class),
                            mock(ProductImageService.class)),
                    new SupplierRest(supplierService, mock(SupplierExportService.class),
                            mock(SupplierImportService.class)),
                    new SaleRest(saleService),
                    new PurchaseRest(purchaseService))
            .argumentResolvers(new PageQueryConfig()::configureArgumentResolvers)
            .apply(new ApplicationErrorHandler())
            .build();

    @FunctionalInterface
    private interface PagedCall {
        void verifyCalledWith(int page, int size);
    }

    private record PagedEndpoint(String path, int defaultSize, PagedCall call) {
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
    @DisplayName("Without paging parameters each list starts at page 0 with its own default size")
    void listsShouldApplyTheirDefaultPaging() {
        for (PagedEndpoint endpoint : endpoints()) {
            client.get().uri(endpoint.path()).exchange().expectStatus().isOk();
            endpoint.call().verifyCalledWith(DEFAULT_PAGE, endpoint.defaultSize());
        }
    }

    @Test
    @DisplayName("The requested page and size reach the service unchanged")
    void requestedPagingShouldReachTheService() {
        for (PagedEndpoint endpoint : endpoints()) {
            client.get().uri(withQuery(endpoint.path(), "page=" + REQUESTED_PAGE + "&size=" + REQUESTED_SIZE))
                    .exchange().expectStatus().isOk();
            endpoint.call().verifyCalledWith(REQUESTED_PAGE, REQUESTED_SIZE);
        }
    }

    @Test
    @DisplayName("Empty paging values fall back to the defaults")
    void emptyPagingValuesShouldUseTheDefaults() {
        for (PagedEndpoint endpoint : endpoints()) {
            client.get().uri(withQuery(endpoint.path(), "page=&size=")).exchange().expectStatus().isOk();
            endpoint.call().verifyCalledWith(DEFAULT_PAGE, endpoint.defaultSize());
        }
    }

    @Test
    @DisplayName("A page or size that is not a whole number answers 400 before reaching the service")
    void nonNumericPagingShouldAnswerBadRequest() {
        for (PagedEndpoint endpoint : endpoints()) {
            expectInvalidInput(withQuery(endpoint.path(), "page=" + NOT_A_NUMBER));
            expectInvalidInput(withQuery(endpoint.path(), "size=" + DECIMAL_NUMBER));
        }
        verifyNoInteractions(personService, productService, supplierService, saleService, purchaseService);
    }

    private List<PagedEndpoint> endpoints() {
        return Stream.of(personEndpoints(), productEndpoints(), supplierEndpoints(), saleEndpoints(),
                        purchaseEndpoints())
                .flatMap(List::stream)
                .toList();
    }

    private List<PagedEndpoint> personEndpoints() {
        return List.of(
                new PagedEndpoint("/api/v1/persons", DEFAULT_PAGE_SIZE,
                        (page, size) -> verify(personService).findAll(page, size)),
                new PagedEndpoint("/api/v1/persons/status?active=true", DEFAULT_PAGE_SIZE,
                        (page, size) -> verify(personService).findByStatus(true, page, size)),
                new PagedEndpoint("/api/v1/persons/role/" + ROLE, DEFAULT_PAGE_SIZE,
                        (page, size) -> verify(personService).findByRole(ROLE, page, size)),
                new PagedEndpoint("/api/v1/persons/role/" + ROLE + "/status?active=true", DEFAULT_PAGE_SIZE,
                        (page, size) -> verify(personService).findByRoleAndStatus(ROLE, true, page, size)));
    }

    private List<PagedEndpoint> productEndpoints() {
        return List.of(
                new PagedEndpoint("/api/v1/products", DEFAULT_LIST_PAGE_SIZE,
                        (page, size) -> verify(productService).findAll(page, size)),
                new PagedEndpoint("/api/v1/products/active", DEFAULT_LIST_PAGE_SIZE,
                        (page, size) -> verify(productService).findAllActive(page, size)),
                new PagedEndpoint("/api/v1/products/deleted", DEFAULT_LIST_PAGE_SIZE,
                        (page, size) -> verify(productService).findAllDeleted(page, size)));
    }

    private List<PagedEndpoint> supplierEndpoints() {
        return List.of(
                new PagedEndpoint("/api/v1/suppliers", DEFAULT_LIST_PAGE_SIZE,
                        (page, size) -> verify(supplierService).findAll(page, size)),
                new PagedEndpoint("/api/v1/suppliers/status?active=true", DEFAULT_LIST_PAGE_SIZE,
                        (page, size) -> verify(supplierService).findByStatus(true, page, size)));
    }

    private List<PagedEndpoint> saleEndpoints() {
        return List.of(
                new PagedEndpoint("/api/v1/sales", DEFAULT_PAGE_SIZE,
                        (page, size) -> verify(saleService).findAll(page, size)),
                new PagedEndpoint("/api/v1/sales/status/" + ORDER_STATUS, DEFAULT_PAGE_SIZE,
                        (page, size) -> verify(saleService).findByStatus(ORDER_STATUS, page, size)),
                new PagedEndpoint("/api/v1/sales/customer/" + CUSTOMER_ID, DEFAULT_PAGE_SIZE,
                        (page, size) -> verify(saleService).findByCustomer(CUSTOMER_ID, page, size)),
                new PagedEndpoint("/api/v1/sales/seller/" + SELLER_ID, DEFAULT_PAGE_SIZE,
                        (page, size) -> verify(saleService).findByUser(SELLER_ID, page, size)));
    }

    private List<PagedEndpoint> purchaseEndpoints() {
        return List.of(
                new PagedEndpoint("/api/v1/purchases", DEFAULT_LIST_PAGE_SIZE,
                        (page, size) -> verify(purchaseService).findAll(page, size)),
                new PagedEndpoint("/api/v1/purchases/status/" + ORDER_STATUS, DEFAULT_LIST_PAGE_SIZE,
                        (page, size) -> verify(purchaseService).findByStatus(ORDER_STATUS, page, size)));
    }

    private void expectInvalidInput(String uri) {
        client.get().uri(uri).exchange()
                .expectStatus().isEqualTo(HttpStatus.BAD_REQUEST)
                .expectBody().jsonPath("$.message").isEqualTo(INVALID_INPUT_MESSAGE);
    }

    private static String withQuery(String path, String query) {
        return path + (path.contains("?") ? "&" : "?") + query;
    }

    // Every service answers an empty list, so the tests only look at the paging that reaches it.
    private static Answer<Object> emptyAnswers() {
        return invocation -> {
            Class<?> returnType = invocation.getMethod().getReturnType();
            if (Flux.class.equals(returnType)) {
                return Flux.empty();
            }
            return Mono.class.equals(returnType) ? Mono.empty() : Answers.RETURNS_DEFAULTS.answer(invocation);
        };
    }
}

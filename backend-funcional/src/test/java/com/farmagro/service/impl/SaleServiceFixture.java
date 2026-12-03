package com.farmagro.service.impl;

import org.springframework.transaction.reactive.TransactionalOperator;
import com.farmagro.repository.PersonRepository;
import com.farmagro.repository.ProductRepository;
import com.farmagro.repository.sql.SaleDetailRepository;
import com.farmagro.repository.sql.SaleRepository;

final class SaleServiceFixture {

    record Repositories(SaleRepository sales, SaleDetailRepository saleDetails, PersonRepository persons,
                        ProductRepository products) {
    }

    private SaleServiceFixture() {
    }

    static SaleServiceImpl create(Repositories repositories, SaleDeliveryCoordinator saleDeliveryCoordinator,
                                  TransactionalOperator transactionalOperator) {
        SaleMapper saleMapper = new SaleMapper();
        InvoiceNumberAssigner invoiceNumberAssigner = new InvoiceNumberAssigner(repositories.sales());
        SalePartyValidator salePartyValidator = new SalePartyValidator(repositories.persons());
        SaleFinancialValidator saleFinancialValidator = new SaleFinancialValidator();
        SaleTransitionService saleTransitionService = new SaleTransitionService(repositories.sales(),
                new SaleInventoryService(repositories.products()));
        SaleRegistration saleRegistration = new SaleRegistration(repositories.sales(), repositories.saleDetails(),
                saleMapper, new SaleDetailValidator(repositories.products(), new SaleBatchSelector()),
                saleFinancialValidator, salePartyValidator, saleDeliveryCoordinator, saleTransitionService,
                invoiceNumberAssigner);
        return new SaleServiceImpl(repositories.sales(), saleMapper,
                new SaleQueryService(repositories.sales(), repositories.saleDetails(), saleMapper),
                new SaleUpdateValidator(repositories.saleDetails(), saleFinancialValidator, salePartyValidator,
                        invoiceNumberAssigner),
                saleRegistration, saleTransitionService, saleDeliveryCoordinator, transactionalOperator);
    }
}

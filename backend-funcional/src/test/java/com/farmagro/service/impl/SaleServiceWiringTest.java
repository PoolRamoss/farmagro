package com.farmagro.service.impl;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.stereotype.Component;
import org.springframework.transaction.reactive.TransactionalOperator;
import com.farmagro.repository.PersonRepository;
import com.farmagro.repository.ProductRepository;
import com.farmagro.repository.sql.DeliveryRepository;
import com.farmagro.repository.sql.SaleDetailRepository;
import com.farmagro.repository.sql.SaleRepository;
import com.farmagro.service.DeliveryService;
import com.farmagro.service.SaleService;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

class SaleServiceWiringTest {

    private static final List<Class<?>> SALE_COLLABORATORS = List.of(SaleMapper.class, SaleQueryService.class,
            SaleUpdateValidator.class, SaleRegistration.class, SaleTransitionService.class, SaleInventoryService.class,
            SaleDetailValidator.class, SaleBatchSelector.class, SalePartyValidator.class, SaleFinancialValidator.class,
            SaleDeliveryCoordinator.class, InvoiceNumberAssigner.class);

    @Test
    @DisplayName("Spring builds the sale service from its collaborators")
    void springShouldWireTheSaleService() {
        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext()) {
            context.registerBean(SaleRepository.class, () -> mock(SaleRepository.class));
            context.registerBean(SaleDetailRepository.class, () -> mock(SaleDetailRepository.class));
            context.registerBean(PersonRepository.class, () -> mock(PersonRepository.class));
            context.registerBean(ProductRepository.class, () -> mock(ProductRepository.class));
            context.registerBean(DeliveryRepository.class, () -> mock(DeliveryRepository.class));
            context.registerBean(DeliveryService.class, () -> mock(DeliveryService.class));
            context.registerBean(TransactionalOperator.class, () -> mock(TransactionalOperator.class));
            SALE_COLLABORATORS.forEach(context::register);
            context.register(SaleServiceImpl.class);
            context.refresh();
            assertInstanceOf(SaleServiceImpl.class, context.getBean(SaleService.class));
        }
    }

    @Test
    @DisplayName("Every sale collaborator is a Spring component, so component scanning finds it")
    void saleCollaboratorsShouldBeComponents() {
        SALE_COLLABORATORS.forEach(type -> assertTrue(
                AnnotatedElementUtils.hasAnnotation(type, Component.class), type.getSimpleName()));
    }
}

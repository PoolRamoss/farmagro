package com.farmagro.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.dto.DeliveryDTO;
import com.farmagro.dto.SaleDeliveryDTO;
import com.farmagro.model.sql.Delivery;
import com.farmagro.model.sql.Sale;
import com.farmagro.repository.sql.DeliveryRepository;
import com.farmagro.service.DeliveryService;
import com.farmagro.util.AppConstants;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Service
@RequiredArgsConstructor
final class SaleDeliveryCoordinator {

    private static final int HOME_DELIVERY_LEAD_DAYS = 2;
    private static final int PICKUP_LEAD_DAYS = 1;
    private static final LocalTime DEFAULT_DELIVERY_TIME = LocalTime.of(9, 0);
    private static final String WEB_ORDER_REFERENCE = "Pedido web";
    private static final String PICKUP_REFERENCE = "Recojo en tienda";

    private final DeliveryRepository deliveryRepository;
    private final DeliveryService deliveryService;

    Mono<Void> createRequested(Sale sale, SaleDeliveryDTO requested) {
        if (requested == null) return Mono.empty();
        boolean homeDelivery = AppConstants.DELIVERY_TYPE_DELIVERY.equals(requested.getDeliveryType());
        if (homeDelivery && (requested.getDeliveryAddress() == null || requested.getDeliveryAddress().isBlank())) {
            return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "La entrega a domicilio requiere la dirección de entrega"));
        }
        return deliveryService.create(buildDelivery(sale, requested, homeDelivery)).then();
    }

    private DeliveryDTO buildDelivery(Sale sale, SaleDeliveryDTO requested, boolean homeDelivery) {
        return DeliveryDTO.builder()
                .deliveryType(requested.getDeliveryType())
                .deliveryAddress(homeDelivery ? requested.getDeliveryAddress().trim() : null)
                .reference(resolveReference(requested, homeDelivery))
                .geographicLocationId(requested.getGeographicLocationId())
                .scheduledDate(resolveScheduledDate(requested, homeDelivery))
                .status(AppConstants.STATUS_PENDING)
                .saleId(sale.getIdSale())
                .build();
    }

    private LocalDateTime resolveScheduledDate(SaleDeliveryDTO requested, boolean homeDelivery) {
        return requested.getScheduledDate() != null ? requested.getScheduledDate()
                : LocalDate.now(AppConstants.BUSINESS_ZONE)
                        .plusDays(homeDelivery ? HOME_DELIVERY_LEAD_DAYS : PICKUP_LEAD_DAYS)
                        .atTime(DEFAULT_DELIVERY_TIME);
    }

    private String resolveReference(SaleDeliveryDTO requested, boolean homeDelivery) {
        return requested.getReference() != null && !requested.getReference().isBlank()
                ? requested.getReference().trim() : homeDelivery ? WEB_ORDER_REFERENCE : PICKUP_REFERENCE;
    }

    Mono<List<Delivery>> findBySale(Integer saleId) {
        return deliveryRepository.findBySaleId(saleId).collectList();
    }

    Mono<Void> validateNotDelivered(List<Delivery> deliveries) {
        boolean delivered = deliveries.stream().anyMatch(delivery -> AppConstants.STATUS_DELIVERED.equals(delivery.getStatus()));
        return delivered
                ? Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "No se puede anular una venta que ya fue entregada"))
                : Mono.empty();
    }

    Mono<Void> cancelOpen(List<Delivery> deliveries) {
        LocalDateTime now = LocalDateTime.now();
        return Flux.fromIterable(deliveries)
                .filter(delivery -> !AppConstants.STATUS_CANCELLED.equals(delivery.getStatus()))
                .doOnNext(delivery -> {
                    delivery.setStatus(AppConstants.STATUS_CANCELLED);
                    delivery.setDeletedAt(now);
                    delivery.setRestoredAt(null);
                    delivery.setUpdatedAt(now);
                })
                .concatMap(deliveryRepository::save)
                .then();
    }
}

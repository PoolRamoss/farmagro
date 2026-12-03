package com.farmagro.service;

import com.farmagro.dto.ProductDTO;
import reactor.core.publisher.Mono;

import java.util.List;


public interface ProductPdfService {

    Mono<byte[]> exportToPdf(List<ProductDTO> products);
}

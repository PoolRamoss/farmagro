package com.farmagro.service;

import com.farmagro.dto.ProductDTO;
import reactor.core.publisher.Mono;

import java.util.List;


public interface ProductExcelService {

    Mono<byte[]> exportToExcel(List<ProductDTO> products);
}

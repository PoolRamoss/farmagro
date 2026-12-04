package com.farmagro.service;

import com.farmagro.dto.ProductDTO;
import org.springframework.http.codec.multipart.FilePart;
import reactor.core.publisher.Mono;

public interface ProductImageService {

    // Stores the picture, points the product at it and deletes the one it replaces.
    Mono<ProductDTO> upload(String productId, FilePart file);

    // Clears the product picture and deletes its file.
    Mono<ProductDTO> remove(String productId);
}

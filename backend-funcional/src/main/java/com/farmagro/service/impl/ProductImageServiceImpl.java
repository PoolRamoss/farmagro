package com.farmagro.service.impl;

import com.farmagro.dto.ProductDTO;
import com.farmagro.model.Product;
import com.farmagro.repository.ProductRepository;
import com.farmagro.service.ProductImageService;
import com.farmagro.util.AppConstants;
import com.farmagro.util.ValidationUtils;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.UUID;

@Slf4j
@Service
public class ProductImageServiceImpl implements ProductImageService {

    static final long MAX_IMAGE_BYTES = 2L * 1024 * 1024;
    static final String PUBLIC_PREFIX = "/uploads/products/";

    private final ProductRepository productRepository;
    private final ProductMapper productMapper;
    private final Path productsDir;

    public ProductImageServiceImpl(ProductRepository productRepository,
                                   ProductMapper productMapper,
                                   @Value("${farmagro.uploads.dir:uploads}") String uploadsDir) {
        this.productRepository = productRepository;
        this.productMapper = productMapper;
        this.productsDir = Path.of(uploadsDir).toAbsolutePath().normalize().resolve("products");
    }

    @Override
    public Mono<ProductDTO> upload(String productId, FilePart file) {
        return ValidationUtils.validateEntityExists(productRepository.findById(productId),
                        AppConstants.PRODUCT_ENTITY_NAME, productId)
                .flatMap(product -> store(productId, file)
                        .flatMap(newUrl -> replaceImage(productId, newUrl)
                                .onErrorResume(error -> deleteFile(newUrl).then(Mono.error(error)))));
    }

    @Override
    public Mono<ProductDTO> remove(String productId) {
        return replaceImage(productId, null);
    }

    // Saves the new url in the product (retrying version conflicts) and then deletes the file it replaces.
    private Mono<ProductDTO> replaceImage(String productId, String newUrl) {
        return Mono.defer(() -> ValidationUtils.validateEntityExists(productRepository.findById(productId),
                                AppConstants.PRODUCT_ENTITY_NAME, productId)
                        .flatMap(product -> {
                            String previous = product.getImageUrl();
                            product.setImageUrl(newUrl);
                            product.setUpdatedAt(LocalDateTime.now());
                            return productRepository.save(product).flatMap(saved -> deleteFile(previous).thenReturn(saved));
                        }))
                .retryWhen(OptimisticRetry.onVersionConflict())
                .map(productMapper::toDTO);
    }

    // Copies the upload next to its final place, checks size and real format, and only then gives it its name.
    private Mono<String> store(String productId, FilePart file) {
        return Mono.fromCallable(() -> Files.createDirectories(productsDir))
                .subscribeOn(Schedulers.boundedElastic())
                .flatMap(dir -> Mono.fromCallable(() -> Files.createTempFile(dir, "upload-", ".tmp"))
                        .subscribeOn(Schedulers.boundedElastic()))
                .flatMap(temp -> file.transferTo(temp)
                        .then(Mono.fromCallable(() -> publish(productId, temp)).subscribeOn(Schedulers.boundedElastic()))
                        .onErrorResume(error -> deleteQuietly(temp).then(Mono.error(error))));
    }

    private String publish(String productId, Path temp) throws IOException {
        long size = Files.size(temp);
        if (size == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El archivo de la imagen está vacío");
        }
        if (size > MAX_IMAGE_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "La imagen no puede superar los 2 MB");
        }
        byte[] header = new byte[ImageSignature.headerLength()];
        try (InputStream in = Files.newInputStream(temp)) {
            int read = in.readNBytes(header, 0, header.length);
            if (read < header.length) {
                header = java.util.Arrays.copyOf(header, read);
            }
        }
        String extension = ImageSignature.extensionFor(header).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "La imagen debe ser JPG, PNG o WebP"));
        String fileName = productId + "-" + UUID.randomUUID() + "." + extension;
        Files.move(temp, productsDir.resolve(fileName), StandardCopyOption.ATOMIC_MOVE);
        return PUBLIC_PREFIX + fileName;
    }

    private Mono<Void> deleteQuietly(Path path) {
        return Mono.fromRunnable(() -> {
            try {
                Files.deleteIfExists(path);
            } catch (IOException e) {
                log.warn("No se pudo borrar el archivo temporal {}", path, e);
            }
        }).subscribeOn(Schedulers.boundedElastic()).then();
    }

    // Only files this service created (known prefix, plain file name) are ever deleted; any other url is left alone.
    private Mono<Void> deleteFile(String publicUrl) {
        if (publicUrl == null || !publicUrl.startsWith(PUBLIC_PREFIX)) {
            return Mono.empty();
        }
        String name = publicUrl.substring(PUBLIC_PREFIX.length());
        Path target = productsDir.resolve(name).normalize();
        if (name.isEmpty() || name.contains("/") || name.contains("\\") || !target.getParent().equals(productsDir)) {
            return Mono.empty();
        }
        return deleteQuietly(target);
    }
}

package com.farmagro.service.impl;

import com.farmagro.model.Product;
import com.farmagro.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpStatus;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProductImageServiceTest {

    private static final byte[] PNG = pngOfSize(1024);

    @TempDir
    Path uploads;

    private ProductRepository repository;
    private ProductImageServiceImpl service;
    private Product product;

    @BeforeEach
    void setUp() {
        repository = mock(ProductRepository.class);
        product = Product.builder().id("PRD001").name("Glyphosate 480").status(true).build();
        when(repository.findById("PRD001")).thenReturn(Mono.just(product));
        when(repository.findById("PRD404")).thenReturn(Mono.empty());
        when(repository.save(any(Product.class))).thenAnswer(call -> Mono.just(call.getArgument(0)));
        service = new ProductImageServiceImpl(repository, new ProductMapper(), uploads.toString());
    }

    @Test
    @DisplayName("Stores a valid picture under /uploads/products and points the product at it")
    void shouldStoreValidPicture() throws IOException {
        StepVerifier.create(service.upload("PRD001", filePart(PNG)))
                .assertNext(dto -> {
                    assertTrue(dto.getImageUrl().startsWith("/uploads/products/PRD001-"));
                    assertTrue(dto.getImageUrl().endsWith(".png"));
                })
                .verifyComplete();

        Path stored = uploads.resolve("products").resolve(product.getImageUrl().substring("/uploads/products/".length()));
        assertTrue(Files.exists(stored));
        assertEquals(PNG.length, Files.size(stored));
        assertEquals(1, filesIn(uploads.resolve("products")).length, "no temporary file may remain");
    }

    @Test
    @DisplayName("Replacing a picture deletes the previous file")
    void shouldDeletePreviousPicture() throws IOException {
        service.upload("PRD001", filePart(PNG)).block();
        String firstUrl = product.getImageUrl();

        service.upload("PRD001", filePart(PNG)).block();

        assertFalse(firstUrl.equals(product.getImageUrl()));
        assertFalse(Files.exists(uploads.resolve("products").resolve(firstUrl.substring("/uploads/products/".length()))));
        assertEquals(1, filesIn(uploads.resolve("products")).length);
    }

    @Test
    @DisplayName("Rejects a file that is not an image even when it is named .png")
    void shouldRejectNonImage() throws IOException {
        byte[] text = "esto no es una imagen, aunque se llame foto.png".getBytes();

        StepVerifier.create(service.upload("PRD001", filePart(text)))
                .expectErrorSatisfies(error -> {
                    assertEquals(HttpStatus.BAD_REQUEST, ((ResponseStatusException) error).getStatusCode());
                    assertEquals("La imagen debe ser JPG, PNG o WebP", ((ResponseStatusException) error).getReason());
                })
                .verify();

        assertNull(product.getImageUrl());
        verify(repository, never()).save(any());
        assertEquals(0, filesIn(uploads.resolve("products")).length, "a rejected file must not stay on disk");
    }

    @Test
    @DisplayName("Rejects pictures over 2 MB and empty files")
    void shouldRejectOversizedAndEmpty() throws IOException {
        StepVerifier.create(service.upload("PRD001", filePart(pngOfSize(2 * 1024 * 1024 + 1))))
                .expectErrorSatisfies(error -> assertEquals(HttpStatus.PAYLOAD_TOO_LARGE, ((ResponseStatusException) error).getStatusCode()))
                .verify();
        StepVerifier.create(service.upload("PRD001", filePart(new byte[0])))
                .expectErrorSatisfies(error -> assertEquals(HttpStatus.BAD_REQUEST, ((ResponseStatusException) error).getStatusCode()))
                .verify();

        assertEquals(0, filesIn(uploads.resolve("products")).length);
    }

    @Test
    @DisplayName("Answers 404 for an unknown product without touching the disk")
    void shouldFailForUnknownProduct() {
        StepVerifier.create(service.upload("PRD404", filePart(PNG)))
                .expectErrorSatisfies(error -> assertEquals(HttpStatus.NOT_FOUND, ((ResponseStatusException) error).getStatusCode()))
                .verify();

        assertFalse(Files.exists(uploads.resolve("products")));
    }

    @Test
    @DisplayName("Removing the picture clears the url and deletes the file")
    void shouldRemovePicture() throws IOException {
        service.upload("PRD001", filePart(PNG)).block();
        String url = product.getImageUrl();

        StepVerifier.create(service.remove("PRD001")).assertNext(dto -> assertNull(dto.getImageUrl())).verifyComplete();

        assertFalse(Files.exists(uploads.resolve("products").resolve(url.substring("/uploads/products/".length()))));
    }

    @Test
    @DisplayName("Never deletes files outside the uploads folder, whatever the stored url says")
    void shouldIgnoreForeignUrls() throws IOException {
        Path outside = Files.writeString(uploads.resolve("secreto.txt"), "no me borres");
        product.setImageUrl("/uploads/products/../secreto.txt");

        StepVerifier.create(service.remove("PRD001")).assertNext(dto -> assertNull(dto.getImageUrl())).verifyComplete();
        product.setImageUrl("https://cdn.ejemplo.pe/foto.jpg");
        StepVerifier.create(service.remove("PRD001")).expectNextCount(1).verifyComplete();

        assertTrue(Files.exists(outside));
    }

    private static FilePart filePart(byte[] content) {
        FilePart part = mock(FilePart.class);
        when(part.transferTo(any(Path.class))).thenAnswer(call -> Mono.fromRunnable(() -> {
            try {
                Files.write(call.<Path>getArgument(0), content);
            } catch (IOException e) {
                throw new IllegalStateException(e);
            }
        }));
        return part;
    }

    private static byte[] pngOfSize(int size) {
        byte[] bytes = new byte[size];
        byte[] signature = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};
        System.arraycopy(signature, 0, bytes, 0, signature.length);
        return bytes;
    }

    private static Path[] filesIn(Path dir) throws IOException {
        if (!Files.exists(dir)) {
            return new Path[0];
        }
        try (Stream<Path> stream = Files.list(dir)) {
            return stream.toArray(Path[]::new);
        }
    }
}

package com.farmagro.service.impl;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ImageSignatureTest {

    @Test
    @DisplayName("Recognises JPEG, PNG and WebP by their first bytes")
    void shouldRecognizeSupportedFormats() {
        byte[] jpeg = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 0, 0, 0, 0, 0, 0, 0};
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};
        byte[] webp = "RIFF\0\0\0\0WEBP".getBytes(StandardCharsets.ISO_8859_1);

        assertEquals(Optional.of("jpg"), ImageSignature.extensionFor(jpeg));
        assertEquals(Optional.of("png"), ImageSignature.extensionFor(png));
        assertEquals(Optional.of("webp"), ImageSignature.extensionFor(webp));
    }

    @Test
    @DisplayName("Rejects other formats, a RIFF file that is not WebP and files too short to tell")
    void shouldRejectEverythingElse() {
        assertEquals(Optional.empty(), ImageSignature.extensionFor("GIF89a......".getBytes(StandardCharsets.ISO_8859_1)));
        assertEquals(Optional.empty(), ImageSignature.extensionFor("%PDF-1.7....".getBytes(StandardCharsets.ISO_8859_1)));
        assertEquals(Optional.empty(), ImageSignature.extensionFor("RIFF\0\0\0\0WAVE".getBytes(StandardCharsets.ISO_8859_1)));
        assertEquals(Optional.empty(), ImageSignature.extensionFor(new byte[]{(byte) 0xFF, (byte) 0xD8}));
        assertEquals(Optional.empty(), ImageSignature.extensionFor(new byte[0]));
    }
}

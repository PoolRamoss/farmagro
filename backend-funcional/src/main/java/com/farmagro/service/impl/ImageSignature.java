package com.farmagro.service.impl;

import java.util.Optional;

// Recognises the image formats the catalog accepts from the first bytes of the file, never from its name or
// the Content-Type the client declares, which anyone can fake.
final class ImageSignature {

    private static final int HEADER_BYTES = 12;

    private ImageSignature() {
        throw new UnsupportedOperationException("Utility class cannot be instantiated");
    }

    static int headerLength() {
        return HEADER_BYTES;
    }

    // File extension (without dot) for a supported format, empty when the bytes are not a supported image.
    static Optional<String> extensionFor(byte[] header) {
        if (startsWith(header, 0xFF, 0xD8, 0xFF)) {
            return Optional.of("jpg");
        }
        if (startsWith(header, 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)) {
            return Optional.of("png");
        }
        if (header.length >= HEADER_BYTES && startsWith(header, 'R', 'I', 'F', 'F') && matchesAt(header, 8, 'W', 'E', 'B', 'P')) {
            return Optional.of("webp");
        }
        return Optional.empty();
    }

    private static boolean startsWith(byte[] bytes, int... expected) {
        return matchesAt(bytes, 0, expected);
    }

    private static boolean matchesAt(byte[] bytes, int offset, int... expected) {
        if (bytes.length < offset + expected.length) {
            return false;
        }
        for (int i = 0; i < expected.length; i++) {
            if ((bytes[offset + i] & 0xFF) != expected[i]) {
                return false;
            }
        }
        return true;
    }
}

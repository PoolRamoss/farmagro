package com.farmagro.service.impl;

import java.util.Arrays;

final class RecordStatusColumns {

    static final String HEADER = "Estado";
    private static final String ACTIVE_LABEL = "Activo";
    private static final String INACTIVE_LABEL = "Inactivo";

    private RecordStatusColumns() {
        throw new UnsupportedOperationException("Utility class cannot be instantiated");
    }

    static String[] withStatusHeader(String[] headers) {
        String[] exportHeaders = Arrays.copyOf(headers, headers.length + 1);
        exportHeaders[headers.length] = HEADER;
        return exportHeaders;
    }

    static String label(Boolean status) {
        return Boolean.TRUE.equals(status) ? ACTIVE_LABEL : INACTIVE_LABEL;
    }
}

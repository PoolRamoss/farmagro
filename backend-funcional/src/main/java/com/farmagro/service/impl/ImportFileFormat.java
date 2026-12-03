package com.farmagro.service.impl;

// Import parsers clean cells per source: Excel hands numbers back as decimals ("987654321.0"),
// while CSV keeps each field as it was typed.
enum ImportFileFormat {
    EXCEL,
    CSV;

    boolean isExcel() {
        return this == EXCEL;
    }
}

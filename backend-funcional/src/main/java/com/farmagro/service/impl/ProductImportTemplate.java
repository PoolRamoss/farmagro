package com.farmagro.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;

// Builds the product import template: the sample rows of the CSV resource written in the import columns.
@Component
@RequiredArgsConstructor
final class ProductImportTemplate {

    private static final String TEMPLATE_RESOURCE = "templates/product-template.csv";

    private final ProductImportFileParser importFileParser;

    Mono<byte[]> generate() {
        return ImportFileSupport.parseCsvResource(TEMPLATE_RESOURCE, importFileParser::parseCsv)
                .collectList()
                .flatMap(products -> BlockingExportSupport.onBoundedElastic(() -> ExcelExportSupport.createWorkbook(
                        ProductExcelSheet.TITLE, ProductExcelSheet.headers(), products, ProductExcelSheet::writeRow)));
    }
}

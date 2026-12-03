package com.farmagro.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;

// Builds the supplier import template: the sample rows of the CSV resource written in the import columns.
@Component
@RequiredArgsConstructor
final class SupplierImportTemplate {

    private static final String TEMPLATE_RESOURCE = "templates/supplier-template.csv";

    private final SupplierImportFileParser importFileParser;

    Mono<byte[]> generate() {
        return ImportFileSupport.parseCsvResource(TEMPLATE_RESOURCE, importFileParser::parseCsv)
                .collectList()
                .flatMap(suppliers -> BlockingExportSupport.onBoundedElastic(() -> ExcelExportSupport.createWorkbook(
                        SupplierExcelSheet.TITLE, SupplierExcelSheet.headers(), suppliers,
                        SupplierExcelSheet::writeRow)));
    }
}

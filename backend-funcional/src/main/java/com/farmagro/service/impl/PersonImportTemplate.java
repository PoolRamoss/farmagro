package com.farmagro.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import com.farmagro.service.PersonImportFileParser;
import reactor.core.publisher.Mono;

// Builds the person import template: the sample rows of the CSV resource written in the import columns.
@Component
@RequiredArgsConstructor
final class PersonImportTemplate {

    private static final String TEMPLATE_RESOURCE = "templates/person-template.csv";

    private final PersonImportFileParser personImportFileParser;

    Mono<byte[]> generate() {
        return BlockingExportSupport.onBoundedElastic(
                ImportFileSupport.parseCsvResource(TEMPLATE_RESOURCE, personImportFileParser::parseCsv),
                persons -> ExcelExportSupport.createWorkbook(PersonExcelSheet.TITLE, PersonExcelSheet.headers(),
                        persons, PersonExcelSheet::writeRow));
    }
}

package com.farmagro.service.impl;

import lombok.RequiredArgsConstructor;
import com.farmagro.dto.PersonDTO;
import com.farmagro.repository.PersonRepository;
import com.farmagro.service.PersonExcelService;
import com.farmagro.service.PersonExportService;
import com.farmagro.service.PersonPdfService;
import com.farmagro.util.RecordStatusFilter;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Service
@RequiredArgsConstructor
public class PersonExportServiceImpl implements PersonExportService {

    private final PersonRepository personRepository;
    private final PersonMapper personMapper;
    private final PersonExcelService personExcelService;
    private final PersonPdfService personPdfService;
    private final PersonImportTemplate personImportTemplate;

    @Override
    public Mono<byte[]> exportExcel() {
        return exportExcel(RecordStatusFilter.ALL);
    }

    @Override
    public Mono<byte[]> exportExcel(RecordStatusFilter filter) {
        return personExcelService.exportToExcel(loadPersons(filter))
                .onErrorMap(error -> ExportFailureSupport.exportFailure("Error al generar el archivo Excel", error));
    }

    @Override
    public Mono<byte[]> exportPdf() {
        return exportPdf(RecordStatusFilter.ALL);
    }

    @Override
    public Mono<byte[]> exportPdf(RecordStatusFilter filter) {
        return personPdfService.exportToPdf(loadPersons(filter))
                .onErrorMap(error -> ExportFailureSupport.exportFailure("Error al generar el archivo PDF", error));
    }

    private Flux<PersonDTO> loadPersons(RecordStatusFilter filter) {
        return RecordStatusSourceSupport.select(filter, personRepository::findAll, personRepository::findByStatus)
                .map(personMapper::toDTO);
    }

    @Override
    public Mono<byte[]> getExcelTemplate() {
        return personImportTemplate.generate();
    }
}

package com.farmagro.service.impl;

import lombok.RequiredArgsConstructor;
import com.farmagro.dto.SupplierDTO;
import com.farmagro.repository.SupplierRepository;
import com.farmagro.service.SupplierExcelService;
import com.farmagro.service.SupplierExportService;
import com.farmagro.service.SupplierPdfService;
import com.farmagro.util.RecordStatusFilter;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SupplierExportServiceImpl implements SupplierExportService {

    private final SupplierRepository supplierRepository;
    private final SupplierMapper supplierMapper;
    private final SupplierExcelService supplierExcelService;
    private final SupplierPdfService supplierPdfService;
    private final SupplierImportTemplate supplierImportTemplate;

    @Override
    public Mono<byte[]> exportExcel() {
        return exportExcel(RecordStatusFilter.ALL);
    }

    @Override
    public Mono<byte[]> exportExcel(RecordStatusFilter filter) {
        return loadSuppliers(filter)
                .flatMap(suppliers -> supplierExcelService.exportToExcel(suppliers)
                        .onErrorResume(error -> exportFailure("Excel", error)));
    }

    @Override
    public Mono<byte[]> exportPdf() {
        return exportPdf(RecordStatusFilter.ALL);
    }

    @Override
    public Mono<byte[]> exportPdf(RecordStatusFilter filter) {
        return loadSuppliers(filter)
                .flatMap(suppliers -> supplierPdfService.exportToPdf(suppliers)
                        .onErrorResume(error -> exportFailure("PDF", error)));
    }

    @Override
    public Mono<byte[]> getExcelTemplate() {
        return supplierImportTemplate.generate();
    }

    private Mono<List<SupplierDTO>> loadSuppliers(RecordStatusFilter filter) {
        return RecordStatusSourceSupport.select(filter, supplierRepository::findAll, supplierRepository::findByStatus)
                .map(supplierMapper::toDTO)
                .collectList();
    }

    private Mono<byte[]> exportFailure(String format, Throwable error) {
        return Mono.error(ExportFailureSupport.exportFailure("Error al generar el archivo " + format, error));
    }
}

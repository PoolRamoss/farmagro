package com.farmagro.service;

import com.farmagro.util.RecordStatusFilter;
import reactor.core.publisher.Mono;

public interface SupplierExportService {

    Mono<byte[]> exportExcel();

    Mono<byte[]> exportExcel(RecordStatusFilter filter);

    Mono<byte[]> exportPdf();

    Mono<byte[]> exportPdf(RecordStatusFilter filter);

    Mono<byte[]> getExcelTemplate();
}

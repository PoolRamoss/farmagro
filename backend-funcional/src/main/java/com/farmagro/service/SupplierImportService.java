package com.farmagro.service;

import com.farmagro.dto.ImportResultDTO;
import org.springframework.http.codec.multipart.FilePart;
import reactor.core.publisher.Mono;

public interface SupplierImportService {

    Mono<ImportResultDTO> importSuppliers(FilePart file);
}

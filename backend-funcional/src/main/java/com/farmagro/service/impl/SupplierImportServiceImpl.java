package com.farmagro.service.impl;

import jakarta.validation.Validator;
import com.farmagro.dto.ImportResultDTO;
import com.farmagro.dto.SupplierDTO;
import com.farmagro.service.SupplierImportService;
import com.farmagro.service.SupplierService;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

@Service
public class SupplierImportServiceImpl implements SupplierImportService {

    private static final MasterImportFlow.Messages MESSAGES = new MasterImportFlow.Messages(
            MasterImportFlow.NO_VALID_RECORDS_MESSAGE,
            "Error al procesar el archivo de proveedores: no se pudo leer su contenido");

    private final SupplierImportFileParser importFileParser;
    private final MasterImportFlow<SupplierDTO> importFlow;

    public SupplierImportServiceImpl(SupplierService supplierService, SupplierImportFileParser importFileParser,
                                     Validator validator) {
        this.importFileParser = importFileParser;
        this.importFlow = new MasterImportFlow<>(validator, supplierService::create,
                (rowNumber, supplier) -> "Fila " + rowNumber, MESSAGES);
    }

    @Override
    public Mono<ImportResultDTO> importSuppliers(FilePart file) {
        return importFlow.importFile(file, importFileParser::parseCsv, importFileParser::parseExcel);
    }
}

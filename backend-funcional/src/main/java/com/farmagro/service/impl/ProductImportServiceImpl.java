package com.farmagro.service.impl;

import jakarta.validation.Validator;
import com.farmagro.dto.ImportResultDTO;
import com.farmagro.dto.ProductDTO;
import com.farmagro.service.ProductImportService;
import com.farmagro.service.ProductService;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

@Service
public class ProductImportServiceImpl implements ProductImportService {

    private static final MasterImportFlow.Messages MESSAGES = new MasterImportFlow.Messages(
            MasterImportFlow.NO_VALID_RECORDS_MESSAGE,
            "Error al procesar el archivo de productos: no se pudo leer su contenido");

    private final ProductImportFileParser importFileParser;
    private final MasterImportFlow<ProductDTO> importFlow;

    public ProductImportServiceImpl(ProductService productService, ProductImportFileParser importFileParser,
                                    Validator validator) {
        this.importFileParser = importFileParser;
        this.importFlow = new MasterImportFlow<>(validator, productService::create,
                (rowNumber, product) -> "Producto '" + product.getName() + "'", MESSAGES);
    }

    @Override
    public Mono<ImportResultDTO> importProducts(FilePart filePart) {
        return importFlow.importFile(filePart, importFileParser::parseCsv, importFileParser::parseExcel);
    }
}

package com.farmagro.service.impl;

import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Row;
import org.springframework.stereotype.Service;
import com.farmagro.dto.ProductDTO;
import com.farmagro.service.ProductExcelService;
import reactor.core.publisher.Mono;

import java.util.List;

@Service
public class ProductExcelServiceImpl implements ProductExcelService {

    private static final String[] EXPORT_HEADERS = RecordStatusColumns.withStatusHeader(ProductExcelSheet.headers());
    private static final int STATUS_COLUMN = EXPORT_HEADERS.length - 1;

    @Override
    public Mono<byte[]> exportToExcel(List<ProductDTO> products) {
        return BlockingExportSupport.onBoundedElastic(() -> ExcelExportSupport.createWorkbook(
                ProductExcelSheet.TITLE, EXPORT_HEADERS, products, this::writeExportRow));
    }

    private void writeExportRow(Row row, ProductDTO product, CellStyle style) {
        ProductExcelSheet.writeRow(row, product, style);
        ExcelExportSupport.createCell(row, STATUS_COLUMN, RecordStatusColumns.label(product.getStatus()), style);
    }
}

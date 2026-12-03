package com.farmagro.service.impl;

import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Row;
import org.springframework.stereotype.Service;
import com.farmagro.dto.SupplierDTO;
import com.farmagro.service.SupplierExcelService;
import reactor.core.publisher.Mono;

import java.util.List;

@Service
public class SupplierExcelServiceImpl implements SupplierExcelService {

    private static final String[] EXPORT_HEADERS = RecordStatusColumns.withStatusHeader(SupplierExcelSheet.headers());
    private static final int STATUS_COLUMN = EXPORT_HEADERS.length - 1;

    @Override
    public Mono<byte[]> exportToExcel(List<SupplierDTO> suppliers) {
        return BlockingExportSupport.onBoundedElastic(() -> ExcelExportSupport.createWorkbook(
                SupplierExcelSheet.TITLE, EXPORT_HEADERS, suppliers, this::writeExportRow));
    }

    private void writeExportRow(Row row, SupplierDTO supplier, CellStyle style) {
        SupplierExcelSheet.writeRow(row, supplier, style);
        ExcelExportSupport.createCell(row, STATUS_COLUMN, RecordStatusColumns.label(supplier.getStatus()), style);
    }
}

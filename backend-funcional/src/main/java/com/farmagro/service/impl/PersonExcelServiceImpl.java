package com.farmagro.service.impl;

import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Row;
import org.springframework.stereotype.Service;
import com.farmagro.dto.PersonDTO;
import com.farmagro.service.PersonExcelService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Service
public class PersonExcelServiceImpl implements PersonExcelService {

    private static final String[] EXPORT_HEADERS = RecordStatusColumns.withStatusHeader(PersonExcelSheet.headers());
    private static final int STATUS_COLUMN = EXPORT_HEADERS.length - 1;

    @Override
    public Mono<byte[]> exportToExcel(Flux<PersonDTO> persons) {
        return BlockingExportSupport.onBoundedElastic(persons, people -> ExcelExportSupport.createWorkbook(
                PersonExcelSheet.TITLE, EXPORT_HEADERS, people, this::writeExportRow));
    }

    private void writeExportRow(Row row, PersonDTO person, CellStyle style) {
        PersonExcelSheet.writeRow(row, person, style);
        ExcelExportSupport.createCell(row, STATUS_COLUMN, RecordStatusColumns.label(person.getStatus()), style);
    }
}

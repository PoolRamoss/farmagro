package com.farmagro.service.impl;

import jakarta.validation.Validator;
import org.springframework.http.HttpStatus;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.web.server.ResponseStatusException;
import com.farmagro.dto.ImportResultDTO;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.io.InputStream;
import java.util.List;
import java.util.function.Function;

final class MasterImportFlow<T> {

    private static final int COUNT_INCREMENT = 1;
    private static final int FIRST_DATA_ROW_NUMBER = 2;
    private static final String MISSING_FILE_MESSAGE = "Debe seleccionar un archivo para importar";
    private static final String ROW_ERROR_SEPARATOR = ": ";
    // Shared by the product and supplier imports; the person import keeps its own wording.
    static final String NO_VALID_RECORDS_MESSAGE = "El archivo no contiene registros válidos para importar";

    @FunctionalInterface
    interface RowLabel<T> {
        String describe(long rowNumber, T row);
    }

    record Messages(String noRecords, String fileFailure) {
    }

    private final Validator validator;
    private final Function<T, Mono<?>> creator;
    private final RowLabel<T> rowLabel;
    private final Messages messages;

    MasterImportFlow(Validator validator, Function<T, Mono<?>> creator, RowLabel<T> rowLabel, Messages messages) {
        this.validator = validator;
        this.creator = creator;
        this.rowLabel = rowLabel;
        this.messages = messages;
    }

    Mono<ImportResultDTO> importFile(FilePart file, Function<InputStream, Flux<T>> csvParser,
                                     Function<InputStream, Flux<T>> excelParser) {
        if (file == null) {
            return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST, MISSING_FILE_MESSAGE));
        }
        return MasterImportFiles.readRows(file, csvParser, excelParser)
                .flatMap(this::importRows)
                .onErrorMap(error -> ImportFailureSupport.importFailure(messages.fileFailure(), error));
    }

    private Mono<ImportResultDTO> importRows(List<T> rows) {
        if (rows.isEmpty()) {
            return Mono.just(ImportResultDTO.builder()
                    .errors(List.of(messages.noRecords()))
                    .build());
        }
        ImportResultDTO result = ImportResultDTO.builder().totalRows(rows.size()).build();
        return Flux.fromIterable(rows)
                .index()
                .concatMap(row -> importRow(row.getT1() + FIRST_DATA_ROW_NUMBER, row.getT2(), result))
                .then(Mono.just(result));
    }

    // A failed row is counted and described, never fatal: the remaining rows are still imported.
    private Mono<Void> importRow(long rowNumber, T row, ImportResultDTO result) {
        return ImportDtoValidation.validate(validator, row)
                .then(creator.apply(row))
                .doOnNext(saved -> {
                    result.setImportedCount(result.getImportedCount() + COUNT_INCREMENT);
                    result.getImported().add(saved);
                })
                .then()
                .onErrorResume(error -> {
                    result.setErrorCount(result.getErrorCount() + COUNT_INCREMENT);
                    result.getErrors().add(rowLabel.describe(rowNumber, row) + ROW_ERROR_SEPARATOR
                            + ImportDtoValidation.reason(error));
                    return Mono.empty();
                });
    }
}

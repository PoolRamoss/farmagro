package com.farmagro.rest;

import com.farmagro.dto.DefaultPageSize;
import com.farmagro.dto.PageQuery;
import com.farmagro.util.AppConstants;
import com.farmagro.util.StatusFilters;
import com.farmagro.dto.ImportResultDTO;
import com.farmagro.dto.SupplierDTO;
import com.farmagro.service.SupplierService;
import com.farmagro.service.SupplierExportService;
import com.farmagro.service.SupplierImportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/v1/suppliers")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class SupplierRest {

    private final SupplierService supplierService;
    private final SupplierExportService supplierExportService;
    private final SupplierImportService supplierImportService;

    @GetMapping
    public Flux<SupplierDTO> getAll(@DefaultPageSize(AppConstants.DEFAULT_LIST_PAGE_SIZE) PageQuery pageQuery) {
        return supplierService.findAll(pageQuery.page(), pageQuery.size());
    }

    @GetMapping("/status")
    public Flux<SupplierDTO> getByStatus(
            @RequestParam Boolean active,
            @DefaultPageSize(AppConstants.DEFAULT_LIST_PAGE_SIZE) PageQuery pageQuery) {
        return supplierService.findByStatus(active, pageQuery.page(), pageQuery.size());
    }

    @GetMapping("/{id}")
    public Mono<SupplierDTO> getById(@PathVariable String id) {
        return supplierService.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<SupplierDTO> create(@Valid @RequestBody SupplierDTO dto) {
        return supplierService.create(dto);
    }

    @PutMapping("/{id}")
    public Mono<SupplierDTO> update(@PathVariable String id,
                                    @Valid @RequestBody SupplierDTO dto) {
        return supplierService.update(id, dto);
    }

    @PatchMapping("/{id}/delete")
    public Mono<SupplierDTO> delete(@PathVariable String id) {
        return supplierService.delete(id);
    }

    @PatchMapping("/{id}/restore")
    public Mono<SupplierDTO> restore(@PathVariable String id) {
        return supplierService.restore(id);
    }

    @GetMapping("/export/excel")
    public Mono<ResponseEntity<byte[]>> exportExcel(
            @RequestParam(name = AppConstants.RECORD_STATUS_PARAM, required = false) String status) {
        return StatusFilters.validateRecordStatus(status)
                .flatMap(filter -> supplierExportService.exportExcel(filter))
                .map(bytes -> ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"suppliers_farmagro.xlsx\"")
                        .contentType(MediaType.parseMediaType(AppConstants.EXCEL_MEDIA_TYPE))
                        .body(bytes));
    }

    @GetMapping("/export/pdf")
    public Mono<ResponseEntity<byte[]>> exportPdf(
            @RequestParam(name = AppConstants.RECORD_STATUS_PARAM, required = false) String status) {
        return StatusFilters.validateRecordStatus(status)
                .flatMap(filter -> supplierExportService.exportPdf(filter))
                .map(bytes -> ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"suppliers_farmagro.pdf\"")
                        .contentType(MediaType.APPLICATION_PDF)
                        .body(bytes));
    }

    @GetMapping("/template/excel")
    public Mono<ResponseEntity<byte[]>> getTemplate() {
        return supplierExportService.getExcelTemplate()
                .map(bytes -> ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"plantilla_suppliers_farmagro.xlsx\"")
                        .contentType(MediaType.parseMediaType(AppConstants.EXCEL_MEDIA_TYPE))
                        .body(bytes));
    }

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Mono<ImportResultDTO> importSuppliers(@RequestPart("file") FilePart file) {
        return supplierImportService.importSuppliers(file);
    }
}

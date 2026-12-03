package com.farmagro.rest;

import com.farmagro.dto.PageQuery;
import com.farmagro.dto.ImportResultDTO;
import com.farmagro.dto.PersonDTO;
import com.farmagro.util.AppConstants;
import com.farmagro.util.StatusFilters;
import com.farmagro.model.PersonRole;
import com.farmagro.service.PersonImportService;
import com.farmagro.service.PersonExportService;
import com.farmagro.service.PersonService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/v1/persons")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class PersonRest {

    private static final String INVALID_ROLE_MESSAGE =
            "Rol inválido: '%s'. Valores permitidos: ADMINISTRATOR, VENDOR, WAREHOUSE, DELIVERY, CUSTOMER";

    private final PersonService personService;
    private final PersonImportService personImportService;
    private final PersonExportService personExportService;

    @GetMapping
    public Flux<PersonDTO> getAll(PageQuery pageQuery) {
        return personService.findAll(pageQuery.page(), pageQuery.size());
    }

    @GetMapping("/status")
    public Flux<PersonDTO> getByStatus(
            @RequestParam Boolean active,
            PageQuery pageQuery) {
        return personService.findByStatus(active, pageQuery.page(), pageQuery.size());
    }

    @GetMapping("/role/{role}")
    public Flux<PersonDTO> getByRole(
            @PathVariable("role") String role,
            PageQuery pageQuery) {
        return toStoredRole(role)
                .flatMapMany(storedRole -> personService.findByRole(storedRole, pageQuery.page(), pageQuery.size()));
    }

    @GetMapping("/role/{role}/status")
    public Flux<PersonDTO> getByRoleAndStatus(
            @PathVariable("role") String role,
            @RequestParam Boolean active,
            PageQuery pageQuery) {
        return toStoredRole(role)
                .flatMapMany(storedRole -> personService.findByRoleAndStatus(
                        storedRole, active, pageQuery.page(), pageQuery.size()));
    }

    // The route never yields a null role; checking it keeps a direct call on the same 400.
    private Mono<String> toStoredRole(String role) {
        if (role == null) {
            return Mono.error(invalidRole(role, null));
        }
        try {
            return Mono.just(PersonRole.fromValue(role).toStorageValue());
        } catch (IllegalArgumentException exception) {
            return Mono.error(invalidRole(role, exception));
        }
    }

    private ResponseStatusException invalidRole(String role, Throwable cause) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, INVALID_ROLE_MESSAGE.formatted(role), cause);
    }

    @GetMapping("/{id}")
    public Mono<PersonDTO> getById(@PathVariable String id) {
        return personService.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<PersonDTO> create(@Valid @RequestBody PersonDTO dto) {
        return personService.create(dto);
    }

    @PutMapping("/{id}")
    public Mono<PersonDTO> update(@PathVariable String id,
                                   @Valid @RequestBody PersonDTO dto) {
        return personService.update(id, dto);
    }

    @PatchMapping("/{id}/delete")
    public Mono<PersonDTO> delete(@PathVariable String id) {
        return personService.delete(id);
    }

    @PatchMapping("/{id}/restore")
    public Mono<PersonDTO> restore(@PathVariable String id) {
        return personService.restore(id);
    }

    @GetMapping("/export/excel")
    public Mono<ResponseEntity<byte[]>> exportExcel(
            @RequestParam(name = AppConstants.RECORD_STATUS_PARAM, required = false) String status) {
        return StatusFilters.validateRecordStatus(status)
                .flatMap(filter -> personExportService.exportExcel(filter))
                .map(bytes -> ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"persons_farmagro.xlsx\"")
                        .contentType(MediaType.parseMediaType(AppConstants.EXCEL_MEDIA_TYPE))
                        .body(bytes));
    }

    @GetMapping("/export/pdf")
    public Mono<ResponseEntity<byte[]>> exportPdf(
            @RequestParam(name = AppConstants.RECORD_STATUS_PARAM, required = false) String status) {
        return StatusFilters.validateRecordStatus(status)
                .flatMap(filter -> personExportService.exportPdf(filter))
                .map(bytes -> ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"persons_farmagro.pdf\"")
                        .contentType(MediaType.APPLICATION_PDF)
                        .body(bytes));
    }

    @GetMapping("/template/excel")
    public Mono<ResponseEntity<byte[]>> getTemplate() {
        return personExportService.getExcelTemplate()
                .map(bytes -> ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"persons_template_farmagro.xlsx\"")
                        .contentType(MediaType.parseMediaType(AppConstants.EXCEL_MEDIA_TYPE))
                        .body(bytes));
    }

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Mono<ImportResultDTO> importPersons(@RequestPart("file") FilePart file) {
        return personImportService.importPersons(file);
    }
}

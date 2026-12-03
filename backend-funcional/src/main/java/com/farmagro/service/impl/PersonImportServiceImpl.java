package com.farmagro.service.impl;

import jakarta.validation.Validator;
import com.farmagro.dto.ImportResultDTO;
import com.farmagro.dto.PersonDTO;
import com.farmagro.service.PersonImportFileParser;
import com.farmagro.service.PersonImportService;
import com.farmagro.service.PersonService;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

@Service
public class PersonImportServiceImpl implements PersonImportService {

    private static final MasterImportFlow.Messages MESSAGES = new MasterImportFlow.Messages(
            "El archivo subido no contiene registros válidos para importar",
            "Error al procesar el archivo de personas: no se pudo leer su contenido");

    private final PersonImportFileParser personImportFileParser;
    private final MasterImportFlow<PersonDTO> importFlow;

    public PersonImportServiceImpl(PersonService personService, PersonImportFileParser personImportFileParser,
                                   Validator validator) {
        this.personImportFileParser = personImportFileParser;
        this.importFlow = new MasterImportFlow<>(validator, personService::create,
                (rowNumber, person) -> "Doc " + person.getDocumentNumber() + " (" + person.getFirstNames() + ")",
                MESSAGES);
    }

    @Override
    public Mono<ImportResultDTO> importPersons(FilePart filePart) {
        return importFlow.importFile(filePart, personImportFileParser::parseCsv, personImportFileParser::parseExcel);
    }
}

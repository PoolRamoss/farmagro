package com.farmagro.service.impl;

import com.farmagro.util.TextNormalizer;
import com.farmagro.util.AppConstants;
import com.farmagro.dto.CustomerDTO;
import com.farmagro.dto.PersonDTO;
import com.farmagro.model.PersonRole;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.ss.usermodel.Row;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

import java.io.InputStream;

@Slf4j
@Service
public class PersonImportFileParserImpl implements com.farmagro.service.PersonImportFileParser {

    private record PersonImportRow(
            PersonIdentity identity,
            PersonContact contact,
            PersonAccess access,
            CustomerDTO customer) {
    }

    private record PersonAccess(PersonRole role, String password) {
    }

    private record PersonNames(String firstNames, String lastNames) {
    }

    private record PersonIdentity(
            String id,
            String documentType,
            String documentNumber,
            PersonNames names) {
    }

    private record PersonContact(String phone, String email) {
    }

    // UBIGEO ids are positive, so 0 never matches a row and the import reports that row as invalid.
    private static final int INVALID_GEOGRAPHIC_LOCATION_ID = 0;
    private static final String DEFAULT_ROLE = PersonRole.CUSTOMER.toStorageValue();
    private static final String DEFAULT_PASSWORD = PersonEntityFactory.DEFAULT_PERSON_PASSWORD;
    private static final String DEFAULT_DOCUMENT_TYPE = AppConstants.DOCUMENT_TYPE_DNI;
    private static final String DEFAULT_PHONE_NUMBER = "900000000";
    private static final String DEFAULT_CUSTOMER_ADDRESS = "Dirección central";

    private static final int FIRST_DATA_ROW_INDEX = 1;
    private static final int FIRST_WORKSHEET_INDEX = 0;
    private static final int MINIMUM_CSV_FIELDS = 4;

    public Flux<PersonDTO> parseExcel(InputStream is) {
        return ImportFileSupport.parseExcel(is, FIRST_WORKSHEET_INDEX, FIRST_DATA_ROW_INDEX,
                row -> isEmptyRow(row) ? null : buildPersonDtoFromRow(row));
    }

    private boolean isEmptyRow(Row row) {
        String documentType = ImportFileSupport.getIntegerCellValue(row.getCell(PersonColumns.DOCUMENT_TYPE));
        String documentNumber = ImportFileSupport.getIntegerCellValue(row.getCell(PersonColumns.DOCUMENT_NUMBER));
        return TextNormalizer.isBlank(documentType) && TextNormalizer.isBlank(documentNumber);
    }

    private PersonDTO buildPersonDtoFromRow(Row row) {
        String[] rowValues = new String[PersonColumns.COUNT];
        for (int columnIndex = 0; columnIndex < PersonColumns.COUNT; columnIndex++) {
            rowValues[columnIndex] = ImportFileSupport.getIntegerCellValue(row.getCell(columnIndex));
        }
        return buildPersonDtoFromValues(rowValues, ImportFileFormat.EXCEL);
    }

    private PersonDTO buildPersonDtoFromValues(String[] personCells, ImportFileFormat fileFormat) {
        return toPersonDTO(buildImportRow(personCells, fileFormat));
    }

    private PersonImportRow buildImportRow(String[] personCells, ImportFileFormat fileFormat) {
        PersonRole role = readImportRole(personCells);
        return new PersonImportRow(
                buildPersonIdentity(personCells, fileFormat),
                buildPersonContact(personCells, fileFormat),
                new PersonAccess(role, resolveImportPassword(personCells, fileFormat)),
                buildImportCustomer(personCells, role));
    }

    private PersonRole readImportRole(String[] personCells) {
        return normalizeRoleName(cellAt(personCells, PersonColumns.ROLE, DEFAULT_ROLE));
    }

    private PersonIdentity buildPersonIdentity(String[] personCells, ImportFileFormat fileFormat) {
        String documentType = cellAt(personCells, PersonColumns.DOCUMENT_TYPE, DEFAULT_DOCUMENT_TYPE);
        String documentNumber = cellAt(personCells, PersonColumns.DOCUMENT_NUMBER, AppConstants.EMPTY_TEXT);
        return new PersonIdentity(
                normalizeId(cellAt(personCells, PersonColumns.ID, null)),
                normalizeDocumentType(documentType),
                normalizeImportedDocumentNumber(documentNumber, fileFormat),
                new PersonNames(
                        trimOrEmpty(cellAt(personCells, PersonColumns.FIRST_NAMES, AppConstants.EMPTY_TEXT)),
                        getLastNames(cellAt(personCells, PersonColumns.LAST_NAMES, AppConstants.EMPTY_TEXT),
                                documentType)));
    }

    private String normalizeImportedDocumentNumber(String documentNumber, ImportFileFormat fileFormat) {
        return fileFormat.isExcel() ? normalizeExcelDocumentNumber(documentNumber) : trimOrEmpty(documentNumber);
    }

    private PersonContact buildPersonContact(String[] personCells, ImportFileFormat fileFormat) {
        String defaultPhone = fileFormat.isExcel() ? DEFAULT_PHONE_NUMBER : AppConstants.EMPTY_TEXT;
        String phone = cellAt(personCells, PersonColumns.PHONE, defaultPhone);
        String normalizedPhone = fileFormat.isExcel() ? TextNormalizer.stripExcelDecimal(phone) : trimOrEmpty(phone);
        return new PersonContact(normalizedPhone,
                normalizeEmail(cellAt(personCells, PersonColumns.EMAIL, AppConstants.EMPTY_TEXT)));
    }

    private String resolveImportPassword(String[] personCells, ImportFileFormat fileFormat) {
        String password = cellAt(personCells, PersonColumns.INITIAL_PASSWORD, DEFAULT_PASSWORD);
        return fileFormat.isExcel() ? getPasswordHash(password) : normalizePassword(password);
    }

    private CustomerDTO buildImportCustomer(String[] personCells, PersonRole role) {
        String address = cellAt(personCells, PersonColumns.ADDRESS, AppConstants.EMPTY_TEXT);
        String locationId = cellAt(personCells, PersonColumns.GEOGRAPHIC_LOCATION, AppConstants.EMPTY_TEXT);
        return buildCustomerForRole(role, address, locationId);
    }

    private String cellAt(String[] personCells, int columnIndex, String defaultText) {
        return columnIndex < personCells.length && personCells[columnIndex] != null
                ? personCells[columnIndex] : defaultText;
    }

    private String normalizePassword(String password) {
        return password != null && !password.isBlank() ? password.trim() : DEFAULT_PASSWORD;
    }

    private PersonDTO toPersonDTO(PersonImportRow row) {
        return PersonDTO.builder()
                .id(row.identity().id())
                .documentType(row.identity().documentType())
                .documentNumber(row.identity().documentNumber())
                .firstNames(row.identity().names().firstNames())
                .lastNames(row.identity().names().lastNames())
                .phone(row.contact().phone())
                .email(row.contact().email())
                .role(row.access().role())
                .passwordHash(row.access().password())
                .customer(row.customer())
                .status(true)
                .build();
    }

    private String normalizeId(String id) {
        return id == null || id.isBlank() ? null : id.trim();
    }

    private String normalizeDocumentType(String documentType) {
        return documentType == null ? DEFAULT_DOCUMENT_TYPE : TextNormalizer.code(documentType);
    }

    private String normalizeExcelDocumentNumber(String documentNumber) {
        return documentNumber == null ? AppConstants.EMPTY_TEXT : TextNormalizer.stripExcelDecimal(documentNumber);
    }

    private String trimOrEmpty(String text) {
        return TextNormalizer.trimOrEmpty(text);
    }

    private String normalizeEmail(String email) {
        return email == null ? AppConstants.EMPTY_TEXT : TextNormalizer.email(email);
    }

    private PersonRole normalizeRoleName(String roleName) {
        if (roleName == null || roleName.isBlank()) {
            return PersonRole.CUSTOMER;
        }
        try {
            return PersonRole.fromValue(roleName);
        } catch (IllegalArgumentException illegalArgumentException) {
            log.warn("Invalid person role in import file: {}", roleName);
            return null;
        }
    }

    private CustomerDTO buildCustomerForRole(PersonRole role, String address, String geographicLocationValue) {
        if (PersonRole.CUSTOMER != role) {
            return null;
        }

        Integer geographicLocationId = parseGeographicLocationId(geographicLocationValue);
        String addressValue = isMissing(address) ? DEFAULT_CUSTOMER_ADDRESS : address.trim();

        return CustomerDTO.builder()
                .address(addressValue)
                .geographicLocationId(geographicLocationId)
                .build();
    }

    private Integer parseGeographicLocationId(String geographicLocationValue) {
        if (isMissing(geographicLocationValue)) {
            return null;
        }
        try {
            return Integer.parseInt(TextNormalizer.stripExcelDecimal(geographicLocationValue));
        } catch (NumberFormatException numberFormatException) {
            log.warn("Invalid geographicLocation format in import file: {}", geographicLocationValue);
        }
        return INVALID_GEOGRAPHIC_LOCATION_ID;
    }

    private String getLastNames(String lastNames, String documentType) {
        if (lastNames != null && !lastNames.isBlank()) {
            return lastNames.trim();
        }
        return AppConstants.DOCUMENT_TYPE_RUC.equalsIgnoreCase(documentType)
                ? AppConstants.MISSING_VALUE_PLACEHOLDER : AppConstants.EMPTY_TEXT;
    }

    private boolean isMissing(String cellText) {
        return TextNormalizer.isBlank(cellText) || AppConstants.MISSING_VALUE_PLACEHOLDER.equals(cellText.trim());
    }

    private String getPasswordHash(String password) {
        if (password != null && !password.isBlank() && !PersonColumns.MASKED_PASSWORD.equals(password)) {
            return password.trim();
        }
        return DEFAULT_PASSWORD;
    }

    public Flux<PersonDTO> parseCsv(InputStream is) {
        return ImportFileSupport.parseCsv(is, FIRST_DATA_ROW_INDEX, MINIMUM_CSV_FIELDS, this::buildPersonDto);
    }

    private PersonDTO buildPersonDto(String[] csvFields) {
        return buildPersonDtoFromValues(csvFields, ImportFileFormat.CSV);
    }
}

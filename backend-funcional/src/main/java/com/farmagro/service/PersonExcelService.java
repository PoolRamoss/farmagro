package com.farmagro.service;

import com.farmagro.dto.PersonDTO;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface PersonExcelService {

    Mono<byte[]> exportToExcel(Flux<PersonDTO> persons);

}

package com.farmagro.service;

import com.farmagro.dto.PersonDTO;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;


public interface PersonPdfService {

    Mono<byte[]> exportToPdf(Flux<PersonDTO> persons);
}

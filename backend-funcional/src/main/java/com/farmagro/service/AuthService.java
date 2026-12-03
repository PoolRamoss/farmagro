package com.farmagro.service;

import com.farmagro.dto.AuthResponseDTO;
import com.farmagro.dto.LoginRequestDTO;
import com.farmagro.dto.RegisterRequestDTO;
import reactor.core.publisher.Mono;


public interface AuthService {


    Mono<AuthResponseDTO> login(LoginRequestDTO dto);


    Mono<AuthResponseDTO> register(RegisterRequestDTO dto);
}

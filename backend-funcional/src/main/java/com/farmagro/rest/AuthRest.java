package com.farmagro.rest;

import com.farmagro.dto.AuthResponseDTO;
import com.farmagro.dto.LoginRequestDTO;
import com.farmagro.dto.RegisterRequestDTO;
import com.farmagro.service.AuthService;
import com.farmagro.service.BusinessEventService;
import com.farmagro.util.BusinessEvents;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AuthRest {

    private final AuthService authService;
    private final BusinessEventService businessEventService;

    @PostMapping("/login")
    public Mono<AuthResponseDTO> login(@Valid @RequestBody LoginRequestDTO dto) {
        return authService.login(dto)
                .flatMap(user -> businessEventService.publish(BusinessEvents.login(user.getId())).thenReturn(user));
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<AuthResponseDTO> register(@Valid @RequestBody RegisterRequestDTO dto) {
        return authService.register(dto)
                .flatMap(user -> businessEventService.publish(BusinessEvents.register(user.getId())).thenReturn(user));
    }
}

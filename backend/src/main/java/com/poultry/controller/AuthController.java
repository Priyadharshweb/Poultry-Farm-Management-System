package com.poultry.controller;

import com.poultry.dto.AuthDto;
import com.poultry.service.AuthService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication")
public class AuthController {

    private final AuthService service;

    @PostMapping("/login")
    public AuthDto.LoginResponse login(@Valid @RequestBody AuthDto.LoginRequest request) {
        return service.login(request);
    }

   /** Public. Creates an automatically approved and enabled Farm Manager account. */
    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthDto.SignupResponse signup(@Valid @RequestBody AuthDto.SignupRequest request) {
        return service.signup(request);
    }

    @GetMapping("/me")
    public AuthDto.UserInfo me() {
        return service.me();
    }
}

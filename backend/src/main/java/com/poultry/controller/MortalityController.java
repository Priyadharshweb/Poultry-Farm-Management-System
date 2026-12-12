package com.poultry.controller;

import com.poultry.dto.MortalityDto;
import com.poultry.service.MortalityService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/mortality")
@RequiredArgsConstructor
@Tag(name = "Mortality")
public class MortalityController {

    private final MortalityService service;

    @GetMapping
    public List<MortalityDto.Response> list(
            @RequestParam(required = false) Long flockId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return service.findAll(flockId, from, to);
    }

    @GetMapping("/{id}")
    public MortalityDto.Response get(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MortalityDto.Response create(@Valid @RequestBody MortalityDto.Request request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public MortalityDto.Response update(@PathVariable Long id, @Valid @RequestBody MortalityDto.Request request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}

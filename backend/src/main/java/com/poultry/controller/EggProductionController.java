package com.poultry.controller;

import com.poultry.dto.EggProductionDto;
import com.poultry.service.EggProductionService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/eggs/production")
@RequiredArgsConstructor
@Tag(name = "Egg Production")
public class EggProductionController {

    private final EggProductionService service;

    @GetMapping
    public List<EggProductionDto.Response> list(
            @RequestParam(required = false) Long flockId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return service.findAll(flockId, from, to);
    }

    @GetMapping("/{id}")
    public EggProductionDto.Response get(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EggProductionDto.Response create(@Valid @RequestBody EggProductionDto.Request request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public EggProductionDto.Response update(@PathVariable Long id, @Valid @RequestBody EggProductionDto.Request request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}

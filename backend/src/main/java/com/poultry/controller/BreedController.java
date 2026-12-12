package com.poultry.controller;

import com.poultry.dto.BreedDto;
import com.poultry.service.BreedService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/breeds")
@RequiredArgsConstructor
@Tag(name = "Breeds")
public class BreedController {

    private final BreedService service;

    @GetMapping
    public List<BreedDto.Response> list() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public BreedDto.Response get(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BreedDto.Response create(@Valid @RequestBody BreedDto.Request request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public BreedDto.Response update(@PathVariable Long id, @Valid @RequestBody BreedDto.Request request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}

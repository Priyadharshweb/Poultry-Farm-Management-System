package com.poultry.controller;

import com.poultry.dto.FarmDto;
import com.poultry.service.FarmService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/farms")
@RequiredArgsConstructor
@Tag(name = "Farms")
public class FarmController {

    private final FarmService service;

    @GetMapping
    public List<FarmDto.Response> list() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public FarmDto.Response get(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FarmDto.Response create(@Valid @RequestBody FarmDto.Request request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public FarmDto.Response update(@PathVariable Long id, @Valid @RequestBody FarmDto.Request request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}

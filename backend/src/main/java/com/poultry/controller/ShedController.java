package com.poultry.controller;

import com.poultry.dto.ShedDto;
import com.poultry.service.ShedService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sheds")
@RequiredArgsConstructor
@Tag(name = "Sheds")
public class ShedController {

    private final ShedService service;

    @GetMapping
    public List<ShedDto.Response> list(@RequestParam(required = false) Long farmId) {
        return service.findAll(farmId);
    }

    @GetMapping("/{id}")
    public ShedDto.Response get(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ShedDto.Response create(@Valid @RequestBody ShedDto.Request request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public ShedDto.Response update(@PathVariable Long id, @Valid @RequestBody ShedDto.Request request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}

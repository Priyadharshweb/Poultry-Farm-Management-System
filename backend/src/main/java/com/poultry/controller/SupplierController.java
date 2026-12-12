package com.poultry.controller;

import com.poultry.dto.SupplierDto;
import com.poultry.service.SupplierService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** A Farm Manager works with their own suppliers; Admins list all. There is no delete endpoint. */
@RestController
@RequestMapping("/api/suppliers")
@RequiredArgsConstructor
@Tag(name = "Suppliers")
public class SupplierController {

    private final SupplierService service;

    @GetMapping
    public List<SupplierDto.Response> list() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public SupplierDto.Response get(@PathVariable Long id) {
        return service.findById(id);
    }

    /** Farm Manager only; the caller becomes the single owner of the new supplier. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SupplierDto.Response create(@Valid @RequestBody SupplierDto.Request request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public SupplierDto.Response update(@PathVariable Long id, @Valid @RequestBody SupplierDto.Request request) {
        return service.update(id, request);
    }
}

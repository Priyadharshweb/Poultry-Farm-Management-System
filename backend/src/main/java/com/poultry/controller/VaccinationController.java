package com.poultry.controller;

import com.poultry.dto.VaccinationDto;
import com.poultry.service.VaccinationService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/vaccinations")
@RequiredArgsConstructor
@Tag(name = "Vaccinations")
public class VaccinationController {

    private final VaccinationService service;

    @GetMapping
    public List<VaccinationDto.Response> list(@RequestParam(required = false) Long flockId,
                                              @RequestParam(required = false) String status) {
        return service.findAll(flockId, status);
    }

    /** Vaccinations due from today through the next {days} days (default 7). */
    @GetMapping("/upcoming")
    public List<VaccinationDto.Response> upcoming(@RequestParam(defaultValue = "7") int days) {
        return service.upcoming(days);
    }

    @GetMapping("/overdue")
    public List<VaccinationDto.Response> overdue() {
        return service.overdue();
    }

    @GetMapping("/{id}")
    public VaccinationDto.Response get(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public VaccinationDto.Response create(@Valid @RequestBody VaccinationDto.Request request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public VaccinationDto.Response update(@PathVariable Long id, @Valid @RequestBody VaccinationDto.Request request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}

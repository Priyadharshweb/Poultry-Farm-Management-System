package com.poultry.controller;

import com.poultry.dto.FlockDto;
import com.poultry.service.FlockService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/flocks")
@RequiredArgsConstructor
@Tag(name = "Flocks")
public class FlockController {

    private final FlockService service;

    @GetMapping
    public List<FlockDto.Response> list(@RequestParam(required = false) String status,
                                        @RequestParam(required = false) Long shedId,
                                        @RequestParam(required = false) Long farmId) {
        return service.findAll(status, shedId, farmId);
    }

    @GetMapping("/{id}")
    public FlockDto.Response get(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FlockDto.Response create(@Valid @RequestBody FlockDto.Request request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public FlockDto.Response update(@PathVariable Long id, @Valid @RequestBody FlockDto.Request request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}

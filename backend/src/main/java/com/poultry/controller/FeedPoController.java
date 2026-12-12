package com.poultry.controller;

import com.poultry.dto.FeedPoDto;
import com.poultry.service.FeedPoService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/feed-pos")
@RequiredArgsConstructor
@Tag(name = "Feed Purchase Orders")
public class FeedPoController {

    private final FeedPoService service;

    @GetMapping
    public List<FeedPoDto.Response> list(
            @RequestParam(required = false) Long farmId,
            @RequestParam(required = false) Long supplierId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return service.findAll(farmId, supplierId, status, from, to);
    }

    @GetMapping("/{id}")
    public FeedPoDto.Response get(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FeedPoDto.Response create(@Valid @RequestBody FeedPoDto.Request request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public FeedPoDto.Response update(@PathVariable Long id, @Valid @RequestBody FeedPoDto.Request request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}

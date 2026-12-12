package com.poultry.controller;

import com.poultry.dto.FeedTypeDto;
import com.poultry.service.FeedTypeService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/feed-types")
@RequiredArgsConstructor
@Tag(name = "Feed Types")
public class FeedTypeController {

    private final FeedTypeService service;

    @GetMapping
    public List<FeedTypeDto.Response> list() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public FeedTypeDto.Response get(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FeedTypeDto.Response create(@Valid @RequestBody FeedTypeDto.Request request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public FeedTypeDto.Response update(@PathVariable Long id, @Valid @RequestBody FeedTypeDto.Request request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}

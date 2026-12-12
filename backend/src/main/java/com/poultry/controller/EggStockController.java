package com.poultry.controller;

import com.poultry.dto.EggStockDto;
import com.poultry.service.EggStockService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/eggs/stock")
@RequiredArgsConstructor
@Tag(name = "Egg Stock (read-only)")
public class EggStockController {

    private final EggStockService service;

    @GetMapping
    public List<EggStockDto.Response> list(@RequestParam(required = false) Long farmId) {
        return service.findAll(farmId);
    }
}

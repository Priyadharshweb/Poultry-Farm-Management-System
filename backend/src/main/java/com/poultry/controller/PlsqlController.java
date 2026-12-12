package com.poultry.controller;

import com.poultry.dto.PlsqlDto;
import com.poultry.service.PlsqlService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/** Endpoints backed by Oracle PL/SQL objects (Phase 4). Existing /api/vaccinations/upcoming is left untouched. */
@RestController
@RequestMapping("/api/plsql")
@RequiredArgsConstructor
@Tag(name = "PL/SQL")
public class PlsqlController {

    private final PlsqlService service;

    /** Feed conversion ratio of one flock (function FEED_CONVERSION_RATIO). 404 if the flock does not exist. */
    @GetMapping("/fcr/{flockId}")
    public PlsqlDto.FcrResponse fcr(@PathVariable Long flockId) {
        return service.fcr(flockId);
    }

    /**
     * Flocks whose weekly mortality exceeds 1 % (procedure GENERATE_WEEKLY_MORTALITY_ALERTS).
     * weekStart = any date inside the week to evaluate (yyyy-MM-dd); omitted = the current week.
     * ADMIN: runs the procedure for ALL farms and stores new alerts once in MORTALITY_ALERTS (no duplicates on repeat).
     * FARM MANAGER: the procedure is not executed; only alerts already stored for the caller's own farms are returned.
     */
    @GetMapping("/mortality-alerts")
    public PlsqlDto.MortalityAlertsResponse mortalityAlerts(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart) {
        return service.mortalityAlerts(weekStart);
    }

    /** SCHEDULED vaccinations due from today through today + days, grouped by shed (procedure UPCOMING_VACCINATIONS). */
    @GetMapping("/vaccinations/upcoming")
    public PlsqlDto.UpcomingVaccinationsResponse upcomingVaccinations(@RequestParam(defaultValue = "7") int days) {
        return service.upcomingVaccinations(days);
    }
}

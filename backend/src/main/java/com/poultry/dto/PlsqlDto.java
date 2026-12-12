package com.poultry.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Response shapes of the endpoints backed by Oracle PL/SQL objects (Phase 4). */
public final class PlsqlDto {
    private PlsqlDto() {}

    /**
     * FEED_CONVERSION_RATIO result for one flock.
     * status: OK | NO_WEIGHT_DATA | NO_FEED_DATA | NON_POSITIVE_GAIN.  When it is not OK, fcr is null and
     * message says why (this is an expected state, so the HTTP status is still 200).
     */
    public record FcrResponse(Long flockId, String flockCode, String flockName, String birdType,
                              String breedName, BigDecimal standardFcr,
                              BigDecimal fcr, BigDecimal totalFeedKg, BigDecimal liveWeightGainKg,
                              LocalDate lastWeighDate, String status, String message) {
    }

    public record MortalityAlert(Long id, Long flockId, String flockCode, String flockName,
                                 Long farmId, String farmName, Long shedId, String shedCode, String shedName,
                                 LocalDate periodStart, LocalDate periodEnd, Integer startingCount,
                                 Integer deadBirds, BigDecimal mortalityPct, BigDecimal thresholdPct,
                                 String status) {
    }

    /**
     * weekStart..weekEnd is the Monday..Sunday week. generated = true only when an Admin run evaluated all farms and
     * stored new alerts; for a Farm Manager it is false: the list is what was already stored for their own farms.
     */
    public record MortalityAlertsResponse(LocalDate weekStart, LocalDate weekEnd, BigDecimal thresholdPct,
                                          int newAlerts, int updatedAlerts, int total,
                                          List<MortalityAlert> alerts, boolean generated) {
    }

    public record VaccinationItem(Long id, Long flockId, String flockCode, String flockName, Integer flockBirds,
                                  String vaccineName, String diseaseTarget, String method,
                                  LocalDate dueDate, long daysToDue, String status) {
    }

    public record ShedVaccinations(Long shedId, String shedCode, String shedName, Long farmId, String farmName,
                                   List<VaccinationItem> vaccinations) {
    }

    /** from..to is the inclusive window; sheds are in farm / shed-code order. */
    public record UpcomingVaccinationsResponse(LocalDate from, LocalDate to, int days, int total,
                                               List<ShedVaccinations> sheds) {
    }
}

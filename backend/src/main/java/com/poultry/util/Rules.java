package com.poultry.util;

import com.poultry.entity.Flock;
import com.poultry.exception.BusinessRuleException;

import java.time.LocalDate;

/** Small shared validation helpers. */
public final class Rules {
    private Rules() {}

    public static void requireActive(Flock flock) {
        if (!"ACTIVE".equals(flock.getStatus())) {
            throw new BusinessRuleException("Flock " + flock.getFlockCode()
                    + " is " + flock.getStatus() + "; records can only be added to ACTIVE flocks.");
        }
    }

    /** Record date must not be in the future and not before the flock start date. */
    public static void checkRecordDate(LocalDate date, Flock flock, String what) {
        if (date.isAfter(LocalDate.now())) {
            throw new BusinessRuleException(what + " date cannot be in the future.");
        }
        if (date.isBefore(flock.getStartDate())) {
            throw new BusinessRuleException(what + " date cannot be before the flock start date ("
                    + flock.getStartDate() + ").");
        }
    }

    public static int nz(Integer v) {
        return v == null ? 0 : v;
    }

    public static String code(String s) {
        return s == null ? null : s.trim().toUpperCase();
    }
}

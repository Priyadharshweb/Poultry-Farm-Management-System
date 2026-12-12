package com.poultry.util;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class Money {
    private Money() {}

    /** Same as Oracle ROUND(a * b, 2) used by the virtual columns. */
    public static BigDecimal mult(BigDecimal a, BigDecimal b) {
        return a.multiply(b).setScale(2, RoundingMode.HALF_UP);
    }
}

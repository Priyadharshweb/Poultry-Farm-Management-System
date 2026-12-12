package com.poultry.util;

import java.time.LocalDate;

public final class Dates {
    private Dates() {}

    private static final LocalDate MIN = LocalDate.of(1900, 1, 1);
    private static final LocalDate MAX = LocalDate.of(2999, 12, 31);

    public static LocalDate from(LocalDate d) { return d != null ? d : MIN; }
    public static LocalDate to(LocalDate d)   { return d != null ? d : MAX; }
}

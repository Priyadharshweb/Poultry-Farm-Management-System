package com.poultry.dto;

import com.poultry.entity.EggStock;

public final class EggStockDto {
    private EggStockDto() {}

    public record Response(Long id, Long farmId, String farmName, String gradeCode, Long quantity) {
        public static Response from(EggStock s) {
            return new Response(s.getEggStockId(), s.getFarm().getFarmId(), s.getFarm().getFarmName(),
                    s.getGrade().getGradeCode(), s.getQuantity());
        }
    }
}

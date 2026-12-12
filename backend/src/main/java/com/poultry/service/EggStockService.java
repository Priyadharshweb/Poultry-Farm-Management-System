package com.poultry.service;

import com.poultry.security.FarmAccess;
import com.poultry.dto.EggStockDto;
import com.poultry.entity.EggGrade;
import com.poultry.entity.EggStock;
import com.poultry.entity.Farm;
import com.poultry.exception.BusinessRuleException;
import com.poultry.repository.EggGradeRepository;
import com.poultry.repository.EggStockRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Sellable egg inventory per farm and grade (A, B, C). Damaged eggs are never stocked. */
@Service
@RequiredArgsConstructor
public class EggStockService {

    private final EggStockRepository repo;
    private final EggGradeRepository gradeRepo;
    private final FarmAccess access;

    @Transactional(readOnly = true)
    public List<EggStockDto.Response> findAll(Long farmId) {
        FarmAccess.Scope scope = access.scope();
        return repo.findAll(Sort.by("farm.farmId").and(Sort.by("grade.gradeId"))).stream()
                .filter(s -> scope.allows(s.getFarm().getFarmId()))
                .filter(s -> farmId == null || farmId.equals(s.getFarm().getFarmId()))
                .map(EggStockDto.Response::from)
                .toList();
    }

    /**
     * Adds (delta > 0) or removes (delta < 0) eggs. Must be called inside the caller's transaction.
     * Locks the stock row; refuses to go below zero.
     */
    @Transactional
    public void adjust(Farm farm, String gradeCode, long delta) {
        if (delta == 0) {
            return;
        }
        EggGrade grade = gradeRepo.findByGradeCode(gradeCode)
                .orElseThrow(() -> new BusinessRuleException("Egg grade '" + gradeCode + "' is not defined."));
        EggStock stock = repo.findForUpdate(farm.getFarmId(), grade.getGradeId()).orElse(null);
        if (stock == null) {
            if (delta < 0) {
                throw new BusinessRuleException("No grade " + gradeCode + " egg stock exists for farm "
                        + farm.getFarmName() + "; cannot remove " + (-delta) + " eggs.");
            }
            stock = new EggStock();
            stock.setFarm(farm);
            stock.setGrade(grade);
            stock.setQuantity(0L);
        }
        long updated = stock.getQuantity() + delta;
        if (updated < 0) {
            throw new BusinessRuleException("Insufficient grade " + gradeCode + " egg stock at farm "
                    + farm.getFarmName() + ": available " + stock.getQuantity()
                    + ", change requested " + delta + ".");
        }
        stock.setQuantity(updated);
        repo.saveAndFlush(stock);
    }
}

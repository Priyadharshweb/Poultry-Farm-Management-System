package com.poultry.service;

import com.poultry.security.FarmAccess;
import com.poultry.dto.EggProductionDto;
import com.poultry.entity.EggProduction;
import com.poultry.entity.Farm;
import com.poultry.entity.Flock;
import com.poultry.exception.BusinessRuleException;
import com.poultry.exception.ConflictException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.EggProductionRepository;
import com.poultry.repository.FlockRepository;
import com.poultry.util.Dates;
import com.poultry.util.Rules;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

/** Each write also adjusts egg stock (grades A, B, C) in the same transaction. */
@Service
@RequiredArgsConstructor
public class EggProductionService {

    private final EggProductionRepository repo;
    private final FlockRepository flockRepo;
    private final EggStockService stockService;
    private final FarmAccess access;

    @Transactional(readOnly = true)
    public List<EggProductionDto.Response> findAll(Long flockId, LocalDate from, LocalDate to) {
        Sort sort = Sort.by(Sort.Direction.DESC, "productionDate").and(Sort.by("productionId"));
        List<EggProduction> list = flockId == null
                ? repo.findByProductionDateBetween(Dates.from(from), Dates.to(to), sort)
                : repo.findByFlock_FlockIdAndProductionDateBetween(flockId, Dates.from(from), Dates.to(to), sort);
        FarmAccess.Scope scope = access.scope();
        return list.stream()
                .filter(p -> scope.allows(FarmAccess.farmIdOf(p.getFlock())))
                .map(EggProductionDto.Response::from).toList();
    }

    @Transactional(readOnly = true)
    public EggProductionDto.Response findById(Long id) {
        return EggProductionDto.Response.from(get(id));
    }

    @Transactional
    public EggProductionDto.Response create(EggProductionDto.Request r) {
        Flock flock = access.own(flockRepo.findById(r.flockId())
                .orElseThrow(() -> new ResourceNotFoundException("Flock", r.flockId())));
        Rules.requireActive(flock);
        requireLayer(flock);
        Rules.checkRecordDate(r.productionDate(), flock, "Egg production");
        if (repo.existsByFlock_FlockIdAndProductionDate(flock.getFlockId(), r.productionDate())) {
            throw new ConflictException("Egg production is already recorded for flock " + flock.getFlockCode()
                    + " on " + r.productionDate() + ". Edit that record instead.");
        }
        if (flock.getCurrentCount() <= 0) {
            throw new BusinessRuleException("Flock " + flock.getFlockCode() + " has no live birds.");
        }
        EggProduction p = new EggProduction();
        p.setFlock(flock);
        p.setProductionDate(r.productionDate());
        p.setBirdsOnDate(flock.getCurrentCount());

        int a = Rules.nz(r.gradeA()), b = Rules.nz(r.gradeB()), c = Rules.nz(r.gradeC()), d = Rules.nz(r.damagedEggs());
        int total = total(r, a, b, c, d, flock.getCurrentCount());

        Farm farm = flock.getShed().getFarm();
        stockService.adjust(farm, "A", a);
        stockService.adjust(farm, "B", b);
        stockService.adjust(farm, "C", c);

        set(p, a, b, c, d, total);
        return EggProductionDto.Response.from(repo.saveAndFlush(p));
    }

    @Transactional
    public EggProductionDto.Response update(Long id, EggProductionDto.Request r) {
        EggProduction p = get(id);
        Flock flock = p.getFlock();
        if (!flock.getFlockId().equals(r.flockId())) {
            throw new BusinessRuleException("The flock of an egg production record cannot be changed. Delete and re-create it.");
        }
        Rules.checkRecordDate(r.productionDate(), flock, "Egg production");
        if (repo.existsByFlock_FlockIdAndProductionDateAndProductionIdNot(flock.getFlockId(), r.productionDate(), id)) {
            throw new ConflictException("Egg production is already recorded for flock " + flock.getFlockCode()
                    + " on " + r.productionDate() + ".");
        }
        int a = Rules.nz(r.gradeA()), b = Rules.nz(r.gradeB()), c = Rules.nz(r.gradeC()), d = Rules.nz(r.damagedEggs());
        int total = total(r, a, b, c, d, p.getBirdsOnDate());

        Farm farm = flock.getShed().getFarm();
        stockService.adjust(farm, "A", (long) a - p.getGradeA());
        stockService.adjust(farm, "B", (long) b - p.getGradeB());
        stockService.adjust(farm, "C", (long) c - p.getGradeC());

        p.setProductionDate(r.productionDate());
        set(p, a, b, c, d, total);
        return EggProductionDto.Response.from(repo.saveAndFlush(p));
    }

    @Transactional
    public void delete(Long id) {
        EggProduction p = get(id);
        Farm farm = p.getFlock().getShed().getFarm();
        // Fails with 422 if those eggs have already been sold (stock would go negative).
        stockService.adjust(farm, "A", -p.getGradeA());
        stockService.adjust(farm, "B", -p.getGradeB());
        stockService.adjust(farm, "C", -p.getGradeC());
        repo.delete(p);
        repo.flush();
    }

    private EggProduction get(Long id) {
        EggProduction p = repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Egg production record", id));
        access.requireFarmId(FarmAccess.farmIdOf(p.getFlock()), "Egg production record", id);
        return p;
    }

    private void requireLayer(Flock flock) {
        if (!"LAYER".equals(flock.getBirdType())) {
            throw new BusinessRuleException("Egg production can only be recorded for LAYER flocks.");
        }
    }

    private int total(EggProductionDto.Request r, int a, int b, int c, int d, int birds) {
        int sum = a + b + c + d;
        if (r.totalEggs() != null && r.totalEggs() != sum) {
            throw new BusinessRuleException("Total eggs (" + r.totalEggs() + ") must equal Grade A + B + C + Damaged ("
                    + sum + ").");
        }
        if (sum > birds) {
            throw new BusinessRuleException("Total eggs (" + sum + ") cannot exceed the number of live birds (" + birds + ").");
        }
        return sum;
    }

    private void set(EggProduction p, int a, int b, int c, int d, int total) {
        p.setGradeA(a);
        p.setGradeB(b);
        p.setGradeC(c);
        p.setDamagedEggs(d);
        p.setTotalEggs(total);
    }
}

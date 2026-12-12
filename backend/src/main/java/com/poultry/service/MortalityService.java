package com.poultry.service;

import com.poultry.security.FarmAccess;
import com.poultry.dto.MortalityDto;
import com.poultry.entity.Flock;
import com.poultry.entity.MortalityLog;
import com.poultry.exception.BusinessRuleException;
import com.poultry.exception.ConflictException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.FlockRepository;
import com.poultry.repository.MortalityLogRepository;
import com.poultry.util.Dates;
import com.poultry.util.Rules;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

/**
 * Every write locks the flock row (SELECT ... FOR UPDATE) and adjusts FLOCKS.current_count in the
 * SAME transaction as the MORTALITY_LOG change, so the count can never drift.
 */
@Service
@RequiredArgsConstructor
public class MortalityService {

    private final MortalityLogRepository repo;
    private final FlockRepository flockRepo;
    private final FarmAccess access;

    @Transactional(readOnly = true)
    public List<MortalityDto.Response> findAll(Long flockId, LocalDate from, LocalDate to) {
        Sort sort = Sort.by(Sort.Direction.DESC, "logDate").and(Sort.by("mortalityId"));
        List<MortalityLog> list = flockId == null
                ? repo.findByLogDateBetween(Dates.from(from), Dates.to(to), sort)
                : repo.findByFlock_FlockIdAndLogDateBetween(flockId, Dates.from(from), Dates.to(to), sort);
        FarmAccess.Scope scope = access.scope();
        return list.stream()
                .filter(m -> scope.allows(FarmAccess.farmIdOf(m.getFlock())))
                .map(MortalityDto.Response::from).toList();
    }

    @Transactional(readOnly = true)
    public MortalityDto.Response findById(Long id) {
        return MortalityDto.Response.from(get(id));
    }

    @Transactional
    public MortalityDto.Response create(MortalityDto.Request r) {
        Flock flock = access.own(flockRepo.findByIdForUpdate(r.flockId())
                .orElseThrow(() -> new ResourceNotFoundException("Flock", r.flockId())));
        Rules.requireActive(flock);
        Rules.checkRecordDate(r.logDate(), flock, "Mortality");
        if (repo.existsByFlock_FlockIdAndLogDate(flock.getFlockId(), r.logDate())) {
            throw new ConflictException("Mortality is already recorded for flock " + flock.getFlockCode()
                    + " on " + r.logDate() + ". Edit that record instead.");
        }
        if (r.deadBirds() > flock.getCurrentCount()) {
            throw new BusinessRuleException("Dead birds (" + r.deadBirds() + ") exceed the live birds in flock "
                    + flock.getFlockCode() + " (" + flock.getCurrentCount() + ").");
        }
        flock.setCurrentCount(flock.getCurrentCount() - r.deadBirds());

        MortalityLog m = new MortalityLog();
        m.setFlock(flock);
        apply(m, r);
        return MortalityDto.Response.from(repo.saveAndFlush(m));
    }

    @Transactional
    public MortalityDto.Response update(Long id, MortalityDto.Request r) {
        MortalityLog m = get(id);
        if (!m.getFlock().getFlockId().equals(r.flockId())) {
            throw new BusinessRuleException("The flock of a mortality record cannot be changed. Delete and re-create it.");
        }
        Flock flock = flockRepo.findByIdForUpdate(r.flockId())
                .orElseThrow(() -> new ResourceNotFoundException("Flock", r.flockId()));
        Rules.checkRecordDate(r.logDate(), flock, "Mortality");
        if (repo.existsByFlock_FlockIdAndLogDateAndMortalityIdNot(flock.getFlockId(), r.logDate(), id)) {
            throw new ConflictException("Mortality is already recorded for flock " + flock.getFlockCode()
                    + " on " + r.logDate() + ".");
        }
        int delta = r.deadBirds() - m.getDeadBirds();          // + = more dead, - = fewer dead
        if (delta > flock.getCurrentCount()) {
            throw new BusinessRuleException("Increase of " + delta + " dead birds exceeds the live birds in flock "
                    + flock.getFlockCode() + " (" + flock.getCurrentCount() + ").");
        }
        flock.setCurrentCount(flock.getCurrentCount() - delta);
        apply(m, r);
        return MortalityDto.Response.from(repo.saveAndFlush(m));
    }

    @Transactional
    public void delete(Long id) {
        MortalityLog m = get(id);
        Flock flock = flockRepo.findByIdForUpdate(m.getFlock().getFlockId())
                .orElseThrow(() -> new ResourceNotFoundException("Flock", m.getFlock().getFlockId()));
        flock.setCurrentCount(flock.getCurrentCount() + m.getDeadBirds());   // birds restored
        repo.delete(m);
        repo.flush();
    }

    private MortalityLog get(Long id) {
        MortalityLog m = repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Mortality record", id));
        access.requireFarmId(FarmAccess.farmIdOf(m.getFlock()), "Mortality record", id);
        return m;
    }

    private void apply(MortalityLog m, MortalityDto.Request r) {
        m.setLogDate(r.logDate());
        m.setDeadBirds(r.deadBirds());
        m.setReason(r.reason() != null ? r.reason() : "UNKNOWN");
        m.setRemarks(r.remarks());
    }
}

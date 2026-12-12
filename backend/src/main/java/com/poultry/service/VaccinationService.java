package com.poultry.service;

import com.poultry.security.FarmAccess;
import com.poultry.dto.VaccinationDto;
import com.poultry.entity.Flock;
import com.poultry.entity.Vaccination;
import com.poultry.exception.BusinessRuleException;
import com.poultry.exception.ConflictException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.FlockRepository;
import com.poultry.repository.VaccinationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

/**
 * NOTE (Phase 2): the "upcoming" list uses a JPA query. In Phase 5 the same endpoint will be
 * switched to the PL/SQL UPCOMING_VACCINATIONS cursor.
 */
@Service
@RequiredArgsConstructor
public class VaccinationService {

    private final VaccinationRepository repo;
    private final FlockRepository flockRepo;
    private final FarmAccess access;

    @Transactional(readOnly = true)
    public List<VaccinationDto.Response> findAll(Long flockId, String status) {
        Sort sort = Sort.by(Sort.Direction.ASC, "dueDate").and(Sort.by("vaccinationId"));
        List<Vaccination> list = flockId == null ? repo.findAll(sort) : repo.findByFlock_FlockId(flockId, sort);
        FarmAccess.Scope scope = access.scope();
        return list.stream()
                .filter(v -> scope.allows(FarmAccess.farmIdOf(v.getFlock())))
                .filter(v -> status == null || status.equalsIgnoreCase(v.getStatus()))
                .map(VaccinationDto.Response::from)
                .toList();
    }

    /** SCHEDULED vaccinations due from today up to today + days (inclusive). */
    @Transactional(readOnly = true)
    public List<VaccinationDto.Response> upcoming(int days) {
        if (days < 1 || days > 90) {
            throw new BusinessRuleException("days must be between 1 and 90.");
        }
        LocalDate today = LocalDate.now();
        FarmAccess.Scope scope = access.scope();
        return repo.findByStatusAndDueDateBetween("SCHEDULED", today, today.plusDays(days),
                        Sort.by("dueDate").and(Sort.by("vaccinationId")))
                .stream()
                .filter(v -> scope.allows(FarmAccess.farmIdOf(v.getFlock())))
                .map(VaccinationDto.Response::from).toList();
    }

    /** SCHEDULED vaccinations whose due date is already past. */
    @Transactional(readOnly = true)
    public List<VaccinationDto.Response> overdue() {
        FarmAccess.Scope scope = access.scope();
        return repo.findByStatusAndDueDateBefore("SCHEDULED", LocalDate.now(), Sort.by("dueDate"))
                .stream()
                .filter(v -> scope.allows(FarmAccess.farmIdOf(v.getFlock())))
                .map(VaccinationDto.Response::from).toList();
    }

    @Transactional(readOnly = true)
    public VaccinationDto.Response findById(Long id) {
        return VaccinationDto.Response.from(get(id));
    }

    @Transactional
    public VaccinationDto.Response create(VaccinationDto.Request r) {
        Flock flock = access.own(flockRepo.findById(r.flockId())
                .orElseThrow(() -> new ResourceNotFoundException("Flock", r.flockId())));
        String name = r.vaccineName().trim();
        if (repo.existsByFlock_FlockIdAndVaccineNameAndDueDate(flock.getFlockId(), name, r.dueDate())) {
            throw new ConflictException("Vaccination '" + name + "' is already scheduled for flock "
                    + flock.getFlockCode() + " on " + r.dueDate() + ".");
        }
        Vaccination v = new Vaccination();
        v.setFlock(flock);
        apply(v, r, flock, name);
        return VaccinationDto.Response.from(repo.saveAndFlush(v));
    }

    @Transactional
    public VaccinationDto.Response update(Long id, VaccinationDto.Request r) {
        Vaccination v = get(id);
        Flock flock = access.own(flockRepo.findById(r.flockId())
                .orElseThrow(() -> new ResourceNotFoundException("Flock", r.flockId())));
        String name = r.vaccineName().trim();
        if (repo.existsByFlock_FlockIdAndVaccineNameAndDueDateAndVaccinationIdNot(flock.getFlockId(), name,
                r.dueDate(), id)) {
            throw new ConflictException("Vaccination '" + name + "' is already scheduled for flock "
                    + flock.getFlockCode() + " on " + r.dueDate() + ".");
        }
        v.setFlock(flock);
        apply(v, r, flock, name);
        return VaccinationDto.Response.from(repo.saveAndFlush(v));
    }

    @Transactional
    public void delete(Long id) {
        repo.delete(get(id));
        repo.flush();
    }

    private Vaccination get(Long id) {
        Vaccination v = repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Vaccination", id));
        access.requireFarmId(FarmAccess.farmIdOf(v.getFlock()), "Vaccination", id);
        return v;
    }

    private void apply(Vaccination v, VaccinationDto.Request r, Flock flock, String name) {
        String status = r.status() != null ? r.status()
                : (r.administeredDate() != null ? "COMPLETED" : "SCHEDULED");
        if ("COMPLETED".equals(status) && r.administeredDate() == null) {
            throw new BusinessRuleException("administeredDate is required when status is COMPLETED.");
        }
        if (!"COMPLETED".equals(status) && r.administeredDate() != null) {
            throw new BusinessRuleException("administeredDate can only be set when status is COMPLETED.");
        }
        if (r.administeredDate() != null && r.administeredDate().isBefore(flock.getStartDate())) {
            throw new BusinessRuleException("administeredDate cannot be before the flock start date ("
                    + flock.getStartDate() + ").");
        }
        if (r.nextDueDate() != null && r.nextDueDate().isBefore(r.dueDate())) {
            throw new BusinessRuleException("nextDueDate cannot be before dueDate.");
        }
        if (r.birdsVaccinated() != null && r.birdsVaccinated() > flock.getInitialCount()) {
            throw new BusinessRuleException("birdsVaccinated (" + r.birdsVaccinated()
                    + ") exceeds the flock's initial bird count (" + flock.getInitialCount() + ").");
        }
        v.setVaccineName(name);
        v.setDiseaseTarget(r.diseaseTarget());
        v.setMethod(r.method());
        v.setDueDate(r.dueDate());
        v.setAdministeredDate(r.administeredDate());
        v.setBirdsVaccinated(r.birdsVaccinated());
        v.setStatus(status);
        v.setNextDueDate(r.nextDueDate());
        v.setRemarks(r.remarks());
    }
}

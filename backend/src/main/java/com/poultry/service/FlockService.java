package com.poultry.service;

import com.poultry.security.FarmAccess;
import com.poultry.dto.FlockDto;
import com.poultry.entity.Breed;
import com.poultry.entity.Flock;
import com.poultry.entity.Shed;
import com.poultry.exception.BusinessRuleException;
import com.poultry.exception.ConflictException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.BreedRepository;
import com.poultry.repository.FlockRepository;
import com.poultry.repository.ShedRepository;
import com.poultry.util.Rules;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class FlockService {

    private final FlockRepository repo;
    private final ShedRepository shedRepo;
    private final BreedRepository breedRepo;
    private final FarmAccess access;

    @Transactional(readOnly = true)
    public List<FlockDto.Response> findAll(String status, Long shedId, Long farmId) {
        FarmAccess.Scope scope = access.scope();
        return repo.findAll(Sort.by("flockCode")).stream()
                .filter(f -> scope.allows(FarmAccess.farmIdOf(f)))
                .filter(f -> status == null || status.equalsIgnoreCase(f.getStatus()))
                .filter(f -> shedId == null || shedId.equals(f.getShed().getShedId()))
                .filter(f -> farmId == null || farmId.equals(f.getShed().getFarm().getFarmId()))
                .map(FlockDto.Response::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public FlockDto.Response findById(Long id) {
        return FlockDto.Response.from(get(id));
    }

    @Transactional
    public FlockDto.Response create(FlockDto.Request r) {
        Shed shed = access.own(shedRepo.findById(r.shedId())
                .orElseThrow(() -> new ResourceNotFoundException("Shed", r.shedId())));
        Breed breed = breedRepo.findById(r.breedId())
                .orElseThrow(() -> new ResourceNotFoundException("Breed", r.breedId()));
        validateTypes(r, shed, breed);

        String code = Rules.code(r.flockCode());
        if (repo.existsByFlockCode(code)) {
            throw new ConflictException("Flock code '" + code + "' already exists.");
        }
        String status = r.status() != null ? r.status() : "ACTIVE";
        if ("ACTIVE".equals(status) && repo.existsByShed_ShedIdAndStatus(shed.getShedId(), "ACTIVE")) {
            throw new ConflictException("Shed " + shed.getShedName()
                    + " already has an ACTIVE flock. Complete that flock first.");
        }
        checkCapacity(r.initialCount(), shed);

        Flock f = new Flock();
        f.setInitialCount(r.initialCount());
        f.setCurrentCount(r.initialCount());           // nothing dead or sold yet
        apply(f, r, shed, breed, code, status);
        return FlockDto.Response.from(repo.saveAndFlush(f));
    }

    @Transactional
    public FlockDto.Response update(Long id, FlockDto.Request r) {
        Flock f = access.own(repo.findByIdForUpdate(id).orElseThrow(() -> new ResourceNotFoundException("Flock", id)));
        Shed shed = access.own(shedRepo.findById(r.shedId())
                .orElseThrow(() -> new ResourceNotFoundException("Shed", r.shedId())));
        Breed breed = breedRepo.findById(r.breedId())
                .orElseThrow(() -> new ResourceNotFoundException("Breed", r.breedId()));
        validateTypes(r, shed, breed);

        String code = Rules.code(r.flockCode());
        if (repo.existsByFlockCodeAndFlockIdNot(code, id)) {
            throw new ConflictException("Flock code '" + code + "' already exists.");
        }
        String status = r.status() != null ? r.status() : f.getStatus();
        if ("ACTIVE".equals(status)
                && repo.existsByShed_ShedIdAndStatusAndFlockIdNot(shed.getShedId(), "ACTIVE", id)) {
            throw new ConflictException("Shed " + shed.getShedName() + " already has another ACTIVE flock.");
        }

        // Bird counts are changed only by mortality / sales. Initial count may be corrected
        // only while nothing has been removed from the flock.
        if (!r.initialCount().equals(f.getInitialCount())) {
            if (!f.getCurrentCount().equals(f.getInitialCount())) {
                throw new BusinessRuleException(
                        "Initial bird count cannot be changed after mortality or sales have been recorded.");
            }
            f.setInitialCount(r.initialCount());
            f.setCurrentCount(r.initialCount());
        }
        checkCapacity(f.getInitialCount(), shed);

        apply(f, r, shed, breed, code, status);
        return FlockDto.Response.from(repo.saveAndFlush(f));
    }

    @Transactional
    public void delete(Long id) {
        repo.delete(get(id));
        repo.flush();   // FK violation (flock has feed/mortality/egg/... records) -> 409
    }

    private Flock get(Long id) {
        return access.own(repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Flock", id)));
    }

    private void validateTypes(FlockDto.Request r, Shed shed, Breed breed) {
        if (!r.birdType().equals(breed.getBirdType())) {
            throw new BusinessRuleException("Breed " + breed.getBreedName() + " is a "
                    + breed.getBirdType() + " breed but the flock bird type is " + r.birdType() + ".");
        }
        if (!r.birdType().equals(shed.getShedType())) {
            throw new BusinessRuleException("Shed " + shed.getShedName() + " is a "
                    + shed.getShedType() + " shed but the flock bird type is " + r.birdType() + ".");
        }
    }

    private void checkCapacity(int birds, Shed shed) {
        if (birds > shed.getCapacity()) {
            throw new BusinessRuleException("Initial count " + birds + " exceeds the capacity ("
                    + shed.getCapacity() + ") of shed " + shed.getShedName() + ".");
        }
    }

    private void apply(Flock f, FlockDto.Request r, Shed shed, Breed breed, String code, String status) {
        f.setFlockCode(code);
        f.setFlockName(r.flockName().trim());
        f.setShed(shed);
        f.setBreed(breed);
        f.setBirdType(r.birdType());
        f.setChickWeightKg(r.chickWeightKg() != null ? r.chickWeightKg() : new BigDecimal("0.040"));
        f.setStartDate(r.startDate());
        f.setStatus(status);

        LocalDate end = r.endDate();
        if (!"ACTIVE".equals(status) && end == null) {
            end = LocalDate.now();                       // closing a flock stamps the end date
        }
        if ("ACTIVE".equals(status)) {
            end = null;
        }
        if (end != null && end.isBefore(r.startDate())) {
            throw new BusinessRuleException("End date cannot be before the start date.");
        }
        f.setEndDate(end);
    }
}

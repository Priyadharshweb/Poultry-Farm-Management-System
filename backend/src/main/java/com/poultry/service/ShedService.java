package com.poultry.service;

import com.poultry.security.FarmAccess;
import com.poultry.dto.ShedDto;
import com.poultry.entity.Farm;
import com.poultry.entity.Shed;
import com.poultry.exception.BusinessRuleException;
import com.poultry.exception.ConflictException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.FarmRepository;
import com.poultry.repository.FlockRepository;
import com.poultry.repository.ShedRepository;
import com.poultry.util.Rules;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ShedService {

    private final ShedRepository repo;
    private final FarmRepository farmRepo;
    private final FlockRepository flockRepo;
    private final FarmAccess access;

    @Transactional(readOnly = true)
    public List<ShedDto.Response> findAll(Long farmId) {
        Sort sort = Sort.by("shedCode");
        List<Shed> list = farmId == null ? repo.findAll(sort) : repo.findByFarm_FarmId(farmId, sort);
        FarmAccess.Scope scope = access.scope();
        return list.stream()
                .filter(s -> scope.allows(s.getFarm().getFarmId()))
                .map(ShedDto.Response::from).toList();
    }

    @Transactional(readOnly = true)
    public ShedDto.Response findById(Long id) {
        return ShedDto.Response.from(get(id));
    }

    @Transactional
    public ShedDto.Response create(ShedDto.Request r) {
        Farm farm = access.own(farmRepo.findById(r.farmId())
                .orElseThrow(() -> new ResourceNotFoundException("Farm", r.farmId())));
        String code = Rules.code(r.shedCode());
        if (repo.existsByFarm_FarmIdAndShedCode(farm.getFarmId(), code)) {
            throw new ConflictException("Shed code '" + code + "' already exists in farm " + farm.getFarmCode() + ".");
        }
        Shed s = new Shed();
        apply(s, r, farm, code);
        return ShedDto.Response.from(repo.saveAndFlush(s));
    }

    @Transactional
    public ShedDto.Response update(Long id, ShedDto.Request r) {
        Shed s = get(id);
        Farm farm = access.own(farmRepo.findById(r.farmId())
                .orElseThrow(() -> new ResourceNotFoundException("Farm", r.farmId())));
        String code = Rules.code(r.shedCode());
        if (repo.existsByFarm_FarmIdAndShedCodeAndShedIdNot(farm.getFarmId(), code, id)) {
            throw new ConflictException("Shed code '" + code + "' already exists in farm " + farm.getFarmCode() + ".");
        }
        flockRepo.findByShed_ShedIdAndStatus(id, "ACTIVE").ifPresent(fl -> {
            if (r.capacity() < fl.getCurrentCount()) {
                throw new BusinessRuleException("Capacity " + r.capacity() + " is below the "
                        + fl.getCurrentCount() + " birds currently in flock " + fl.getFlockCode() + ".");
            }
            if (!r.shedType().equals(fl.getBirdType())) {
                throw new BusinessRuleException("Shed type cannot be changed to " + r.shedType()
                        + " while an active " + fl.getBirdType() + " flock is housed in it.");
            }
        });
        apply(s, r, farm, code);
        return ShedDto.Response.from(repo.saveAndFlush(s));
    }

    @Transactional
    public void delete(Long id) {
        repo.delete(get(id));
        repo.flush();
    }

    private Shed get(Long id) {
        return access.own(repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Shed", id)));
    }

    private void apply(Shed s, ShedDto.Request r, Farm farm, String code) {
        s.setFarm(farm);
        s.setShedCode(code);
        s.setShedName(r.shedName().trim());
        s.setShedType(r.shedType());
        s.setCapacity(r.capacity());
        s.setAreaSqft(r.areaSqft());
        s.setStatus(r.status() != null ? r.status() : "ACTIVE");
    }
}

package com.poultry.service;

import com.poultry.security.AuthUser;
import com.poultry.security.FarmAccess;
import com.poultry.dto.FarmDto;
import com.poultry.entity.Farm;
import com.poultry.exception.ConflictException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.FarmRepository;
import com.poultry.util.Rules;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FarmService {

    private final FarmRepository repo;
    private final FarmAccess access;

    @Transactional(readOnly = true)
    public List<FarmDto.Response> findAll() {
        FarmAccess.Scope scope = access.scope();
        return repo.findAll(Sort.by("farmCode")).stream()
                .filter(f -> scope.allows(f.getFarmId()))
                .map(FarmDto.Response::from).toList();
    }

    @Transactional(readOnly = true)
    public FarmDto.Response findById(Long id) {
        return FarmDto.Response.from(get(id));
    }

    @Transactional
    public FarmDto.Response create(FarmDto.Request r) {
        AuthUser owner = access.requireFarmManager();     // the creator becomes the farm's single owner
        String code = Rules.code(r.farmCode());
        if (repo.existsByFarmCode(code)) {
            throw new ConflictException("Farm code '" + code + "' already exists.");
        }
        Farm f = new Farm();
        apply(f, r, code);
        Farm saved = repo.saveAndFlush(f);
        access.registerOwner(saved.getFarmId(), owner.id());   // same transaction: farm and owner, or neither
        return FarmDto.Response.from(saved);
    }

    @Transactional
    public FarmDto.Response update(Long id, FarmDto.Request r) {
        Farm f = get(id);
        String code = Rules.code(r.farmCode());
        if (repo.existsByFarmCodeAndFarmIdNot(code, id)) {
            throw new ConflictException("Farm code '" + code + "' already exists.");
        }
        apply(f, r, code);
        return FarmDto.Response.from(repo.saveAndFlush(f));
    }

    @Transactional
    public void delete(Long id) {
        repo.delete(get(id));
        repo.flush(); // surface FK violations here so they map to a clean 409
    }

    private Farm get(Long id) {
        return access.own(repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Farm", id)));
    }

    private void apply(Farm f, FarmDto.Request r, String code) {
        f.setFarmCode(code);
        f.setFarmName(r.farmName().trim());
        f.setLocation(r.location());
        f.setDistrict(r.district());
        f.setState(r.state());
        f.setContactPerson(r.contactPerson());
        f.setContactPhone(r.contactPhone());
        f.setStatus(r.status() != null ? r.status() : "ACTIVE");
    }
}

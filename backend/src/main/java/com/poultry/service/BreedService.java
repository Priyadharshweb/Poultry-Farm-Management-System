package com.poultry.service;

import com.poultry.dto.BreedDto;
import com.poultry.entity.Breed;
import com.poultry.exception.ConflictException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.BreedRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BreedService {

    private final BreedRepository repo;

    @Transactional(readOnly = true)
    public List<BreedDto.Response> findAll() {
        return repo.findAll(Sort.by("breedName")).stream().map(BreedDto.Response::from).toList();
    }

    @Transactional(readOnly = true)
    public BreedDto.Response findById(Long id) {
        return BreedDto.Response.from(get(id));
    }

    @Transactional
    public BreedDto.Response create(BreedDto.Request r) {
        String name = r.breedName().trim();
        if (repo.existsByBreedName(name)) {
            throw new ConflictException("Breed '" + name + "' already exists.");
        }
        Breed b = new Breed();
        apply(b, r, name);
        return BreedDto.Response.from(repo.saveAndFlush(b));
    }

    @Transactional
    public BreedDto.Response update(Long id, BreedDto.Request r) {
        Breed b = get(id);
        String name = r.breedName().trim();
        if (repo.existsByBreedNameAndBreedIdNot(name, id)) {
            throw new ConflictException("Breed '" + name + "' already exists.");
        }
        apply(b, r, name);
        return BreedDto.Response.from(repo.saveAndFlush(b));
    }

    @Transactional
    public void delete(Long id) {
        repo.delete(get(id));
        repo.flush();
    }

    private Breed get(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Breed", id));
    }

    private void apply(Breed b, BreedDto.Request r, String name) {
        b.setBreedName(name);
        b.setBirdType(r.birdType());
        b.setStdEggProductionPct(r.stdEggProductionPct());
        b.setStdFcr(r.stdFcr());
        b.setStdWeeklyMortalityPct(r.stdWeeklyMortalityPct() != null ? r.stdWeeklyMortalityPct() : BigDecimal.ONE);
        b.setDescription(r.description());
        b.setStatus(r.status() != null ? r.status() : "ACTIVE");
    }
}

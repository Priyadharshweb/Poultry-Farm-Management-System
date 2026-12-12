package com.poultry.service;

import com.poultry.dto.EggGradeDto;
import com.poultry.entity.EggGrade;
import com.poultry.exception.BusinessRuleException;
import com.poultry.exception.ConflictException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.EggGradeRepository;
import com.poultry.util.Rules;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class EggGradeService {

    private final EggGradeRepository repo;

    @Transactional(readOnly = true)
    public List<EggGradeDto.Response> findAll() {
        return repo.findAll(Sort.by("gradeId")).stream().map(EggGradeDto.Response::from).toList();
    }

    @Transactional(readOnly = true)
    public EggGradeDto.Response findById(Long id) {
        return EggGradeDto.Response.from(get(id));
    }

    @Transactional
    public EggGradeDto.Response create(EggGradeDto.Request r) {
        String code = Rules.code(r.gradeCode());
        if (repo.existsByGradeCode(code)) {
            throw new ConflictException("Egg grade '" + code + "' already exists.");
        }
        EggGrade g = new EggGrade();
        apply(g, r, code);
        return EggGradeDto.Response.from(repo.saveAndFlush(g));
    }

    @Transactional
    public EggGradeDto.Response update(Long id, EggGradeDto.Request r) {
        EggGrade g = get(id);
        String code = Rules.code(r.gradeCode());
        if (repo.existsByGradeCodeAndGradeIdNot(code, id)) {
            throw new ConflictException("Egg grade '" + code + "' already exists.");
        }
        apply(g, r, code);
        return EggGradeDto.Response.from(repo.saveAndFlush(g));
    }

    @Transactional
    public void delete(Long id) {
        repo.delete(get(id));
        repo.flush();
    }

    private EggGrade get(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Egg grade", id));
    }

    private void apply(EggGrade g, EggGradeDto.Request r, String code) {
        if (r.minWeightG() != null && r.maxWeightG() != null && r.maxWeightG().compareTo(r.minWeightG()) < 0) {
            throw new BusinessRuleException("maxWeightG cannot be less than minWeightG.");
        }
        g.setGradeCode(code);
        g.setDescription(r.description());
        g.setMinWeightG(r.minWeightG());
        g.setMaxWeightG(r.maxWeightG());
        g.setPricePerEgg(r.pricePerEgg());
        g.setSellable(r.sellable() == null || r.sellable() ? 1 : 0);
    }
}

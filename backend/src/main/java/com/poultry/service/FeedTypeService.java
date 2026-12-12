package com.poultry.service;

import com.poultry.dto.FeedTypeDto;
import com.poultry.entity.FeedType;
import com.poultry.exception.ConflictException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.FeedTypeRepository;
import com.poultry.util.Rules;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FeedTypeService {

    private final FeedTypeRepository repo;

    @Transactional(readOnly = true)
    public List<FeedTypeDto.Response> findAll() {
        return repo.findAll(Sort.by("feedCode")).stream().map(FeedTypeDto.Response::from).toList();
    }

    @Transactional(readOnly = true)
    public FeedTypeDto.Response findById(Long id) {
        return FeedTypeDto.Response.from(get(id));
    }

    @Transactional
    public FeedTypeDto.Response create(FeedTypeDto.Request r) {
        String code = Rules.code(r.feedCode());
        if (repo.existsByFeedCode(code)) {
            throw new ConflictException("Feed code '" + code + "' already exists.");
        }
        FeedType t = new FeedType();
        apply(t, r, code);
        return FeedTypeDto.Response.from(repo.saveAndFlush(t));
    }

    @Transactional
    public FeedTypeDto.Response update(Long id, FeedTypeDto.Request r) {
        FeedType t = get(id);
        String code = Rules.code(r.feedCode());
        if (repo.existsByFeedCodeAndFeedTypeIdNot(code, id)) {
            throw new ConflictException("Feed code '" + code + "' already exists.");
        }
        apply(t, r, code);
        return FeedTypeDto.Response.from(repo.saveAndFlush(t));
    }

    @Transactional
    public void delete(Long id) {
        repo.delete(get(id));
        repo.flush();
    }

    private FeedType get(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Feed type", id));
    }

    private void apply(FeedType t, FeedTypeDto.Request r, String code) {
        t.setFeedCode(code);
        t.setFeedName(r.feedName().trim());
        t.setBirdType(r.birdType());
        t.setStage(r.stage());
        t.setProteinPct(r.proteinPct());
        t.setDefaultCostPerKg(r.defaultCostPerKg());
        t.setStatus(r.status() != null ? r.status() : "ACTIVE");
    }
}

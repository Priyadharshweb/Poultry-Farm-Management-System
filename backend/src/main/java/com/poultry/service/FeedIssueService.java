package com.poultry.service;

import com.poultry.security.FarmAccess;
import com.poultry.dto.FeedIssueDto;
import com.poultry.entity.FeedIssue;
import com.poultry.entity.FeedType;
import com.poultry.entity.Flock;
import com.poultry.exception.BusinessRuleException;
import com.poultry.exception.ConflictException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.FeedIssueRepository;
import com.poultry.repository.FeedTypeRepository;
import com.poultry.repository.FlockRepository;
import com.poultry.util.Dates;
import com.poultry.util.Rules;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

/**
 * NOTE (Phase 2): feed issues do NOT yet deduct FEED_STOCK. Stock is increased by Goods Receipts
 * (Procure-to-Pay, later phase); the deduction will be added together with it so stock never
 * goes out of sync.
 */
@Service
@RequiredArgsConstructor
public class FeedIssueService {

    private final FeedIssueRepository repo;
    private final FlockRepository flockRepo;
    private final FeedTypeRepository feedTypeRepo;
    private final FarmAccess access;

    @Transactional(readOnly = true)
    public List<FeedIssueDto.Response> findAll(Long flockId, LocalDate from, LocalDate to) {
        Sort sort = Sort.by(Sort.Direction.DESC, "issueDate").and(Sort.by("issueId"));
        List<FeedIssue> list = flockId == null
                ? repo.findByIssueDateBetween(Dates.from(from), Dates.to(to), sort)
                : repo.findByFlock_FlockIdAndIssueDateBetween(flockId, Dates.from(from), Dates.to(to), sort);
        FarmAccess.Scope scope = access.scope();
        return list.stream()
                .filter(i -> scope.allows(FarmAccess.farmIdOf(i.getFlock())))
                .map(FeedIssueDto.Response::from).toList();
    }

    @Transactional(readOnly = true)
    public FeedIssueDto.Response findById(Long id) {
        return FeedIssueDto.Response.from(get(id));
    }

    @Transactional
    public FeedIssueDto.Response create(FeedIssueDto.Request r) {
        Flock flock = access.own(flockRepo.findById(r.flockId())
                .orElseThrow(() -> new ResourceNotFoundException("Flock", r.flockId())));
        Rules.requireActive(flock);
        Rules.checkRecordDate(r.issueDate(), flock, "Feed issue");
        FeedType ft = feedType(r.feedTypeId(), flock);
        if (repo.existsByFlock_FlockIdAndFeedType_FeedTypeIdAndIssueDate(flock.getFlockId(), ft.getFeedTypeId(),
                r.issueDate())) {
            throw new ConflictException("This feed type was already issued to flock " + flock.getFlockCode()
                    + " on " + r.issueDate() + ". Edit that record instead.");
        }
        FeedIssue i = new FeedIssue();
        i.setFlock(flock);
        apply(i, r, ft);
        return FeedIssueDto.Response.from(repo.saveAndFlush(i));
    }

    @Transactional
    public FeedIssueDto.Response update(Long id, FeedIssueDto.Request r) {
        FeedIssue i = get(id);
        Flock flock = i.getFlock();
        if (!flock.getFlockId().equals(r.flockId())) {
            throw new BusinessRuleException("The flock of a feed issue cannot be changed. Delete and re-create it.");
        }
        Rules.checkRecordDate(r.issueDate(), flock, "Feed issue");
        FeedType ft = feedType(r.feedTypeId(), flock);
        if (repo.existsByFlock_FlockIdAndFeedType_FeedTypeIdAndIssueDateAndIssueIdNot(flock.getFlockId(),
                ft.getFeedTypeId(), r.issueDate(), id)) {
            throw new ConflictException("This feed type was already issued to flock " + flock.getFlockCode()
                    + " on " + r.issueDate() + ".");
        }
        apply(i, r, ft);
        return FeedIssueDto.Response.from(repo.saveAndFlush(i));
    }

    @Transactional
    public void delete(Long id) {
        repo.delete(get(id));
        repo.flush();
    }

    private FeedIssue get(Long id) {
        FeedIssue i = repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Feed issue", id));
        access.requireFarmId(FarmAccess.farmIdOf(i.getFlock()), "Feed issue", id);
        return i;
    }

    private FeedType feedType(Long id, Flock flock) {
        FeedType ft = feedTypeRepo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Feed type", id));
        if (!ft.getBirdType().equals(flock.getBirdType())) {
            throw new BusinessRuleException("Feed type " + ft.getFeedName() + " is for " + ft.getBirdType()
                    + " birds but flock " + flock.getFlockCode() + " is " + flock.getBirdType() + ".");
        }
        return ft;
    }

    private void apply(FeedIssue i, FeedIssueDto.Request r, FeedType ft) {
        i.setFeedType(ft);
        i.setIssueDate(r.issueDate());
        i.setQuantityKg(r.quantityKg());
        i.setCostPerKg(r.costPerKg() != null ? r.costPerKg() : ft.getDefaultCostPerKg());
        i.setRemarks(r.remarks());
    }
}

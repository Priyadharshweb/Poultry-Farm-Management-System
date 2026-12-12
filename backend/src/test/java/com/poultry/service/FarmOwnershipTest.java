package com.poultry.service;

import com.poultry.dto.FarmDto;
import com.poultry.dto.ShedDto;
import com.poultry.entity.Farm;
import com.poultry.exception.ForbiddenException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.FarmRepository;
import com.poultry.repository.FlockRepository;
import com.poultry.repository.ShedRepository;
import com.poultry.security.AuthUser;
import com.poultry.security.FarmAccess;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;

/** Farm / shed / PL/SQL services must apply ownership BEFORE reading or writing anything. */
class FarmOwnershipTest {

    private FarmRepository farmRepo;
    private FarmAccess access;

    @BeforeEach
    void setUp() {
        farmRepo = mock(FarmRepository.class);
        access = mock(FarmAccess.class);
    }

    private Farm farm(Long id) {
        Farm f = new Farm();
        f.setFarmId(id);
        f.setFarmCode("F" + id);
        f.setFarmName("Farm " + id);
        return f;
    }

    private FarmDto.Request farmRequest() {
        return new FarmDto.Request("NEW1", "New Farm", null, null, null, null, null, null);
    }

    @Test
    void listShowsOnlyTheFarmsInTheCallersScope() {
        when(farmRepo.findAll(any(Sort.class))).thenReturn(List.of(farm(1L), farm(2L), farm(3L)));
        when(access.scope()).thenReturn(new FarmAccess.Scope(false, Set.of(1L, 3L)));

        List<FarmDto.Response> farms = new FarmService(farmRepo, access).findAll();

        assertEquals(List.of(1L, 3L), farms.stream().map(FarmDto.Response::id).toList());
    }

    @Test
    void aNewManagerWithNoFarmsGetsAnEmptyList() {
        when(farmRepo.findAll(any(Sort.class))).thenReturn(List.of(farm(1L), farm(2L)));
        when(access.scope()).thenReturn(new FarmAccess.Scope(false, Set.of()));
        assertTrue(new FarmService(farmRepo, access).findAll().isEmpty());
    }

    @Test
    void readingSomeoneElsesFarmIsNotFound() {
        Farm other = farm(2L);
        when(farmRepo.findById(2L)).thenReturn(Optional.of(other));
        when(access.own(other)).thenThrow(new ResourceNotFoundException("Farm", 2L));
        FarmService service = new FarmService(farmRepo, access);

        assertThrows(ResourceNotFoundException.class, () -> service.findById(2L));
        assertThrows(ResourceNotFoundException.class, () -> service.update(2L, farmRequest()));
        assertThrows(ResourceNotFoundException.class, () -> service.delete(2L));
        verify(farmRepo, never()).saveAndFlush(any());
        verify(farmRepo, never()).delete(any());
    }

    @Test
    void creatingAFarmMakesTheCreatorItsSingleOwnerInTheSameCall() {
        when(access.requireFarmManager()).thenReturn(new AuthUser(7L, "user7", "User 7", "FARM_MANAGER"));
        when(farmRepo.saveAndFlush(any(Farm.class))).thenAnswer(inv -> {
            Farm f = inv.getArgument(0);
            f.setFarmId(55L);
            return f;
        });

        new FarmService(farmRepo, access).create(farmRequest());

        verify(access).registerOwner(55L, 7L);
    }

    @Test
    void anAdminCannotCreateAnOwnerlessFarm() {
        when(access.requireFarmManager()).thenThrow(new ForbiddenException("Only a Farm Manager can create a farm."));

        assertThrows(ForbiddenException.class, () -> new FarmService(farmRepo, access).create(farmRequest()));
        verify(farmRepo, never()).saveAndFlush(any());
        verify(access, never()).registerOwner(anyLong(), anyLong());
    }

    @Test
    void aShedCannotBeCreatedOnSomeoneElsesFarm() {
        ShedRepository shedRepo = mock(ShedRepository.class);
        Farm other = farm(2L);
        when(farmRepo.findById(2L)).thenReturn(Optional.of(other));
        when(access.own(other)).thenThrow(new ResourceNotFoundException("Farm", 2L));
        ShedService service = new ShedService(shedRepo, farmRepo, mock(FlockRepository.class), access);

        ShedDto.Request request = new ShedDto.Request(2L, "S1", "Shed 1", "LAYER", 1000, new BigDecimal("500"), null);

        assertThrows(ResourceNotFoundException.class, () -> service.create(request));
        verify(shedRepo, never()).saveAndFlush(any());
    }

    @Test
    void fcrOfSomeoneElsesFlockNeverReachesTheDatabase() {
        FlockRepository flockRepo = mock(FlockRepository.class);
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        com.poultry.entity.Flock other = new com.poultry.entity.Flock();
        other.setFlockId(9L);
        when(flockRepo.findById(9L)).thenReturn(Optional.of(other));
        when(access.own(other)).thenThrow(new ResourceNotFoundException("Flock", 9L));

        assertThrows(ResourceNotFoundException.class, () -> new PlsqlService(jdbc, flockRepo, access).fcr(9L));
        verifyNoInteractions(jdbc);
    }
}

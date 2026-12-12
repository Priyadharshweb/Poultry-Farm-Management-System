package com.poultry.service;

import com.poultry.dto.FeedPoDto;
import com.poultry.entity.Farm;
import com.poultry.entity.FeedPo;
import com.poultry.entity.FeedSupplier;
import com.poultry.entity.FeedType;
import com.poultry.exception.BusinessRuleException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.*;
import com.poultry.security.AuthUser;
import com.poultry.security.FarmAccess;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** A purchase order may only join a supplier and a farm that belong to the same Farm Manager. */
class FeedPoSupplierOwnershipTest {

    private UserFarmRepository userFarms;
    private UserSupplierRepository userSuppliers;
    private FeedPoRepository poRepo;
    private FeedSupplierRepository supplierRepo;
    private FarmRepository farmRepo;
    private FeedTypeRepository feedTypeRepo;
    private FeedPoService service;
    private final FeedType feedType = new FeedType();

    @BeforeEach
    void setUp() {
        userFarms = mock(UserFarmRepository.class);
        userSuppliers = mock(UserSupplierRepository.class);
        FarmAccess access = new FarmAccess(userFarms, userSuppliers);
        poRepo = mock(FeedPoRepository.class);
        supplierRepo = mock(FeedSupplierRepository.class);
        farmRepo = mock(FarmRepository.class);
        feedTypeRepo = mock(FeedTypeRepository.class);
        service = new FeedPoService(poRepo, supplierRepo, farmRepo, feedTypeRepo, access);

        feedType.setFeedTypeId(5L);
        feedType.setFeedName("Layer mash");
        when(feedTypeRepo.findById(5L)).thenReturn(Optional.of(feedType));

        // manager 1: farm 10 + supplier 500   |   manager 2: farm 20 + supplier 600
        when(userFarms.findFarmIdsByUserId(1L)).thenReturn(List.of(10L));
        when(userFarms.findFarmIdsByUserId(2L)).thenReturn(List.of(20L));
        when(userFarms.findOwnerId(10L)).thenReturn(Optional.of(1L));
        when(userFarms.findOwnerId(20L)).thenReturn(Optional.of(2L));
        when(userSuppliers.findOwnerId(500L)).thenReturn(Optional.of(1L));
        when(userSuppliers.findOwnerId(600L)).thenReturn(Optional.of(2L));
        when(userSuppliers.existsBySupplierIdAndUserId(500L, 1L)).thenReturn(true);
        when(userSuppliers.existsBySupplierIdAndUserId(600L, 2L)).thenReturn(true);
        when(farmRepo.findById(10L)).thenReturn(Optional.of(farm(10L)));
        when(farmRepo.findById(20L)).thenReturn(Optional.of(farm(20L)));
        when(supplierRepo.findById(500L)).thenReturn(Optional.of(supplier(500L)));
        when(supplierRepo.findById(600L)).thenReturn(Optional.of(supplier(600L)));
        when(poRepo.saveAndFlush(any(FeedPo.class))).thenAnswer(inv -> {
            FeedPo p = inv.getArgument(0);
            p.setPoId(900L);
            return p;
        });
    }

    @AfterEach
    void clear() {
        SecurityContextHolder.clearContext();
    }

    private static void signIn(long id, String role) {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                new AuthUser(id, "user" + id, "User " + id, role), null, List.of()));
    }

    private static Farm farm(Long id) {
        Farm f = new Farm();
        f.setFarmId(id);
        f.setFarmCode("F" + id);
        f.setFarmName("Farm " + id);
        return f;
    }

    private static FeedSupplier supplier(Long id) {
        FeedSupplier s = new FeedSupplier();
        s.setSupplierId(id);
        s.setSupplierCode("SUP" + id);
        s.setSupplierName("Supplier " + id);
        return s;
    }

    private static FeedPoDto.Request request(Long supplierId, Long farmId) {
        return new FeedPoDto.Request("PO-T-1", supplierId, farmId, 5L, new BigDecimal("100"), new BigDecimal("30"),
                LocalDate.of(2026, 12, 1), null, null);
    }

    @Test
    void aManagerCanOrderFromTheirOwnSupplierForTheirOwnFarm() {
        signIn(1, "FARM_MANAGER");
        FeedPoDto.Response r = service.create(request(500L, 10L));
        assertEquals(500L, r.supplierId());
        assertEquals(10L, r.farmId());
        verify(poRepo).saveAndFlush(any(FeedPo.class));
    }

    @Test
    void aManagerCannotUseAnotherManagersSupplier() {
        signIn(1, "FARM_MANAGER");
        assertThrows(ResourceNotFoundException.class, () -> service.create(request(600L, 10L)));
        verify(poRepo, never()).saveAndFlush(any());
    }

    @Test
    void aManagerCannotOrderForAnotherManagersFarm() {
        signIn(1, "FARM_MANAGER");
        assertThrows(ResourceNotFoundException.class, () -> service.create(request(500L, 20L)));
        verify(poRepo, never()).saveAndFlush(any());
    }

    @Test
    void anAdminMayPickAnyPairButSupplierAndFarmMustStillShareTheOwner() {
        signIn(99, "ADMIN");
        assertThrows(BusinessRuleException.class, () -> service.create(request(600L, 10L)));     // owners 2 and 1
        verify(poRepo, never()).saveAndFlush(any());
        assertDoesNotThrow(() -> service.create(request(600L, 20L)));                             // both owned by 2
    }

    @Test
    void aSupplierWithoutAnOwnerCanNeverBeUsed() {
        signIn(99, "ADMIN");
        when(supplierRepo.findById(700L)).thenReturn(Optional.of(supplier(700L)));
        when(userSuppliers.findOwnerId(700L)).thenReturn(Optional.empty());
        assertThrows(BusinessRuleException.class, () -> service.create(request(700L, 10L)));
    }

    // ------------------------------------------------------------------ after a farm transfer

    /** Farm 10 now belongs to manager 2, but its old purchase order still names manager 1's supplier 500. */
    private FeedPo oldPoOnTransferredFarm() {
        FeedPo p = new FeedPo();
        p.setPoId(77L);
        p.setPoNumber("PO-OLD");
        p.setSupplier(supplier(500L));
        p.setFarm(farm(10L));
        p.setFeedType(feedType);
        p.setStatus("CREATED");
        p.setReceivedQtyKg(BigDecimal.ZERO);
        when(poRepo.findById(77L)).thenReturn(Optional.of(p));
        when(userFarms.findFarmIdsByUserId(2L)).thenReturn(List.of(10L, 20L));
        when(userFarms.findOwnerId(10L)).thenReturn(Optional.of(2L));
        return p;
    }

    @Test
    void theNewOwnerCanStillEditTheHistoricPurchaseOrderWithoutTouchingItsSupplier() {
        FeedPo old = oldPoOnTransferredFarm();
        signIn(2, "FARM_MANAGER");

        FeedPoDto.Response r = service.update(77L, new FeedPoDto.Request("PO-OLD", 500L, 10L, 5L,
                new BigDecimal("120"), new BigDecimal("30"), LocalDate.of(2026, 12, 1), null, "APPROVED"));

        assertEquals(500L, r.supplierId());                       // unchanged historic link
        assertEquals("APPROVED", old.getStatus());
    }

    @Test
    void butSwitchingToASupplierTheNewOwnerDoesNotOwnIsRefused() {
        oldPoOnTransferredFarm();
        signIn(2, "FARM_MANAGER");
        when(userSuppliers.existsBySupplierIdAndUserId(500L, 2L)).thenReturn(false);

        assertThrows(ResourceNotFoundException.class, () -> service.update(77L, new FeedPoDto.Request("PO-OLD", 500L, 20L, 5L,
                new BigDecimal("120"), new BigDecimal("30"), LocalDate.of(2026, 12, 1), null, null)));
    }
}

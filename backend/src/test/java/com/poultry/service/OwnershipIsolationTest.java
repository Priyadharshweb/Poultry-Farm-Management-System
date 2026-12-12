package com.poultry.service;

import com.poultry.dto.FarmDto;
import com.poultry.dto.ShedDto;
import com.poultry.dto.SupplierDto;
import com.poultry.entity.Farm;
import com.poultry.entity.FeedSupplier;
import com.poultry.entity.Shed;
import com.poultry.exception.ForbiddenException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.*;
import com.poultry.security.AuthUser;
import com.poultry.security.FarmAccess;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Sort;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;

/**
 * Two Farm Managers, one Admin, the REAL FarmAccess and real services over mocked repositories:
 * manager 1 owns farm 10 (shed 100, supplier 500); manager 2 owns farm 20 (shed 200, supplier 600);
 * a brand-new manager 3 owns nothing.
 */
class OwnershipIsolationTest {

    private UserFarmRepository userFarms;
    private UserSupplierRepository userSuppliers;
    private FarmAccess access;
    private FarmRepository farmRepo;
    private ShedRepository shedRepo;
    private FeedSupplierRepository supplierRepo;
    private FarmService farmService;
    private ShedService shedService;
    private SupplierService supplierService;

    @BeforeEach
    void setUp() {
        userFarms = mock(UserFarmRepository.class);
        userSuppliers = mock(UserSupplierRepository.class);
        access = new FarmAccess(userFarms, userSuppliers);
        when(userFarms.findFarmIdsByUserId(1L)).thenReturn(List.of(10L));
        when(userFarms.findFarmIdsByUserId(2L)).thenReturn(List.of(20L));
        when(userFarms.findFarmIdsByUserId(3L)).thenReturn(List.of());
        when(userSuppliers.findSupplierIdsByUserId(1L)).thenReturn(List.of(500L));
        when(userSuppliers.findSupplierIdsByUserId(2L)).thenReturn(List.of(600L));
        when(userSuppliers.findSupplierIdsByUserId(3L)).thenReturn(List.of());
        when(userSuppliers.existsBySupplierIdAndUserId(500L, 1L)).thenReturn(true);
        when(userSuppliers.existsBySupplierIdAndUserId(600L, 2L)).thenReturn(true);

        farmRepo = mock(FarmRepository.class);
        shedRepo = mock(ShedRepository.class);
        supplierRepo = mock(FeedSupplierRepository.class);
        Farm f10 = farm(10L), f20 = farm(20L);
        when(farmRepo.findAll(any(Sort.class))).thenReturn(List.of(f10, f20));
        when(farmRepo.findById(10L)).thenReturn(Optional.of(f10));
        when(farmRepo.findById(20L)).thenReturn(Optional.of(f20));
        when(shedRepo.findAll(any(Sort.class))).thenReturn(List.of(shed(100L, f10), shed(200L, f20)));
        when(shedRepo.findById(100L)).thenReturn(Optional.of(shed(100L, f10)));
        when(shedRepo.findById(200L)).thenReturn(Optional.of(shed(200L, f20)));
        when(supplierRepo.findAll(any(Sort.class))).thenReturn(List.of(supplier(500L), supplier(600L)));
        when(supplierRepo.findById(500L)).thenReturn(Optional.of(supplier(500L)));
        when(supplierRepo.findById(600L)).thenReturn(Optional.of(supplier(600L)));

        farmService = new FarmService(farmRepo, access);
        shedService = new ShedService(shedRepo, farmRepo, mock(FlockRepository.class), access);
        supplierService = new SupplierService(supplierRepo, access);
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

    private static Shed shed(Long id, Farm farm) {
        Shed s = new Shed();
        s.setShedId(id);
        s.setFarm(farm);
        s.setShedCode("S" + id);
        s.setShedName("Shed " + id);
        return s;
    }

    private static FeedSupplier supplier(Long id) {
        FeedSupplier s = new FeedSupplier();
        s.setSupplierId(id);
        s.setSupplierCode("SUP" + id);
        s.setSupplierName("Supplier " + id);
        return s;
    }

    // ------------------------------------------------------------------ farms and sheds

    @Test
    void eachManagerSeesOnlyTheirOwnFarmsAndSheds() {
        signIn(1, "FARM_MANAGER");
        assertEquals(List.of(10L), farmService.findAll().stream().map(FarmDto.Response::id).toList());
        assertEquals(List.of(100L), shedService.findAll(null).stream().map(ShedDto.Response::id).toList());

        signIn(2, "FARM_MANAGER");
        assertEquals(List.of(20L), farmService.findAll().stream().map(FarmDto.Response::id).toList());
        assertEquals(List.of(200L), shedService.findAll(null).stream().map(ShedDto.Response::id).toList());
    }

    @Test
    void aNewManagerSeesNothingAtAll() {
        signIn(3, "FARM_MANAGER");
        assertTrue(farmService.findAll().isEmpty());
        assertTrue(shedService.findAll(null).isEmpty());
        assertTrue(supplierService.findAll().isEmpty());
    }

    @Test
    void anAdminSeesEverything() {
        signIn(99, "ADMIN");
        assertEquals(2, farmService.findAll().size());
        assertEquals(2, shedService.findAll(null).size());
        assertEquals(2, supplierService.findAll().size());
    }

    @Test
    void readingAnotherManagersFarmOrShedLooksLikeItDoesNotExist() {
        signIn(1, "FARM_MANAGER");
        assertThrows(ResourceNotFoundException.class, () -> farmService.findById(20L));
        assertThrows(ResourceNotFoundException.class, () -> shedService.findById(200L));
        assertEquals(10L, farmService.findById(10L).id());
    }

    @Test
    void aShedCannotBeCreatedOnAnotherManagersFarm() {
        signIn(1, "FARM_MANAGER");
        ShedDto.Request onFarm20 = new ShedDto.Request(20L, "NEW", "New shed", "LAYER", 100, BigDecimal.TEN, null);
        assertThrows(ResourceNotFoundException.class, () -> shedService.create(onFarm20));
        verify(shedRepo, never()).saveAndFlush(any());
    }

    @Test
    void aShedCannotBeMovedOntoAnotherManagersFarm() {
        signIn(1, "FARM_MANAGER");
        ShedDto.Request toFarm20 = new ShedDto.Request(20L, "S100", "Shed 100", "LAYER", 100, BigDecimal.TEN, null);
        assertThrows(ResourceNotFoundException.class, () -> shedService.update(100L, toFarm20));
        verify(shedRepo, never()).saveAndFlush(any());
    }

    @Test
    void creatingAFarmMakesTheCreatorTheOnlyOwner() {
        signIn(3, "FARM_MANAGER");
        when(farmRepo.saveAndFlush(any(Farm.class))).thenAnswer(inv -> {
            Farm f = inv.getArgument(0);
            f.setFarmId(30L);
            return f;
        });

        farmService.create(new FarmDto.Request("NEW1", "New farm", null, null, null, null, null, null));

        verify(userFarms).insertOwner(30L, 3L);
        verify(userFarms, times(1)).insertOwner(anyLong(), anyLong());
    }

    @Test
    void anAdminCannotCreateAFarmThatWouldHaveNoOwner() {
        signIn(99, "ADMIN");
        assertThrows(ForbiddenException.class,
                () -> farmService.create(new FarmDto.Request("NEW1", "New farm", null, null, null, null, null, null)));
        verify(farmRepo, never()).saveAndFlush(any());
        verify(userFarms, never()).insertOwner(anyLong(), anyLong());
    }

    // ------------------------------------------------------------------ suppliers

    @Test
    void eachManagerSeesOnlyTheirOwnSuppliers() {
        signIn(1, "FARM_MANAGER");
        assertEquals(List.of(500L), supplierService.findAll().stream().map(SupplierDto.Response::id).toList());
        signIn(2, "FARM_MANAGER");
        assertEquals(List.of(600L), supplierService.findAll().stream().map(SupplierDto.Response::id).toList());
    }

    @Test
    void anotherManagersSupplierCannotBeReadOrEdited() {
        signIn(1, "FARM_MANAGER");
        assertThrows(ResourceNotFoundException.class, () -> supplierService.findById(600L));
        SupplierDto.Request edit = new SupplierDto.Request("SUP600", "Renamed", null, null, null, null, null, null);
        assertThrows(ResourceNotFoundException.class, () -> supplierService.update(600L, edit));
        verify(supplierRepo, never()).saveAndFlush(any());
    }

    @Test
    void aNewSupplierBelongsToItsCreatorAlone() {
        signIn(3, "FARM_MANAGER");
        when(supplierRepo.saveAndFlush(any(FeedSupplier.class))).thenAnswer(inv -> {
            FeedSupplier s = inv.getArgument(0);
            s.setSupplierId(700L);
            return s;
        });

        SupplierDto.Response created = supplierService.create(
                new SupplierDto.Request("sup700", " Green Feeds ", null, null, null, null, null, null));

        assertEquals("SUP700", created.supplierCode());
        assertEquals("Green Feeds", created.supplierName());
        assertEquals("ACTIVE", created.status());
        verify(userSuppliers).insertOwner(700L, 3L);
        verify(userSuppliers, times(1)).insertOwner(anyLong(), anyLong());
    }

    @Test
    void anAdminCannotCreateAnOwnerlessSupplier() {
        signIn(99, "ADMIN");
        assertThrows(ForbiddenException.class, () -> supplierService.create(
                new SupplierDto.Request("SUP9", "Nobody's", null, null, null, null, null, null)));
        verify(supplierRepo, never()).saveAndFlush(any());
        verify(userSuppliers, never()).insertOwner(anyLong(), anyLong());
    }
}

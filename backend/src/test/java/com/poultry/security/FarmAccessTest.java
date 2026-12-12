package com.poultry.security;

import com.poultry.entity.Farm;
import com.poultry.entity.FeedSupplier;
import com.poultry.entity.Shed;
import com.poultry.exception.BusinessRuleException;
import com.poultry.exception.ForbiddenException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.exception.UnauthorizedException;
import com.poultry.repository.UserFarmRepository;
import com.poultry.repository.UserSupplierRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class FarmAccessTest {

    private UserFarmRepository userFarms;
    private UserSupplierRepository userSuppliers;
    private FarmAccess access;

    @BeforeEach
    void setUp() {
        userFarms = mock(UserFarmRepository.class);
        userSuppliers = mock(UserSupplierRepository.class);
        access = new FarmAccess(userFarms, userSuppliers);
    }

    @AfterEach
    void clear() {
        SecurityContextHolder.clearContext();
    }

    private static void signIn(Long id, String role) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(new AuthUser(id, "user" + id, "User " + id, role), null, List.of()));
    }

    private static Farm farm(Long id) {
        Farm f = new Farm();
        f.setFarmId(id);
        f.setFarmCode("F" + id);
        return f;
    }

    @Test
    void managerScopeContainsOnlyTheirOwnFarms() {
        signIn(7L, "FARM_MANAGER");
        when(userFarms.findFarmIdsByUserId(7L)).thenReturn(List.of(1L, 2L, 3L));
        FarmAccess.Scope scope = access.scope();
        assertFalse(scope.all());
        assertTrue(scope.allows(1L) && scope.allows(3L));
        assertFalse(scope.allows(4L));
        assertFalse(scope.allows(null));
    }

    @Test
    void newManagerWithoutFarmsSeesNothing() {
        signIn(8L, "FARM_MANAGER");
        when(userFarms.findFarmIdsByUserId(8L)).thenReturn(List.of());
        assertFalse(access.scope().allows(1L));
    }

    @Test
    void adminScopeIsUnrestricted() {
        signIn(1L, "ADMIN");
        assertTrue(access.scope().all());
        assertTrue(access.scope().allows(999L));
    }

    @Test
    void someoneElsesFarmLooksExactlyLikeAMissingOne() {
        signIn(7L, "FARM_MANAGER");
        when(userFarms.findFarmIdsByUserId(7L)).thenReturn(List.of(1L));
        Farm mine = farm(1L);
        assertSame(mine, access.own(mine));                                    // owned: returned unchanged
        assertThrows(ResourceNotFoundException.class, () -> access.own(farm(2L)));
    }

    @Test
    void shedIsOwnedThroughItsFarm() {
        signIn(7L, "FARM_MANAGER");
        when(userFarms.findFarmIdsByUserId(7L)).thenReturn(List.of(1L));
        Shed mine = new Shed();
        mine.setShedId(10L);
        mine.setFarm(farm(1L));
        Shed theirs = new Shed();
        theirs.setShedId(11L);
        theirs.setFarm(farm(2L));
        assertSame(mine, access.own(mine));
        assertThrows(ResourceNotFoundException.class, () -> access.own(theirs));
    }

    @Test
    void onlyAFarmManagerMayCreateFarms() {
        signIn(1L, "ADMIN");
        assertThrows(ForbiddenException.class, () -> access.requireFarmManager());
        signIn(2L, "STAFF");
        assertThrows(ForbiddenException.class, () -> access.requireFarmManager());
        signIn(3L, "FARM_MANAGER");
        assertEquals(3L, access.requireFarmManager().id());
    }

    @Test
    void onlyAFarmManagerMayCreateSuppliers() {
        signIn(1L, "ADMIN");
        assertThrows(ForbiddenException.class, () -> access.requireSupplierManager());
        signIn(2L, "STAFF");
        assertThrows(ForbiddenException.class, () -> access.requireSupplierManager());
        signIn(3L, "FARM_MANAGER");
        assertEquals(3L, access.requireSupplierManager().id());
    }

    @Test
    void anAdminSeesAllSuppliersAndAManagerOnlyTheirOwn() {
        signIn(1L, "ADMIN");
        assertNull(access.supplierIds());
        signIn(7L, "FARM_MANAGER");
        when(userSuppliers.findSupplierIdsByUserId(7L)).thenReturn(List.of(5L, 6L));
        assertEquals(java.util.Set.of(5L, 6L), access.supplierIds());
    }

    @Test
    void anonymousCallerIsUnauthorized() {
        assertThrows(UnauthorizedException.class, () -> access.user());
    }

    @Test
    void supplierMustBelongToCaller() {
        signIn(7L, "FARM_MANAGER");
        FeedSupplier s = new FeedSupplier();
        s.setSupplierId(5L);
        when(userSuppliers.existsBySupplierIdAndUserId(5L, 7L)).thenReturn(false);
        assertThrows(ResourceNotFoundException.class, () -> access.own(s));
        when(userSuppliers.existsBySupplierIdAndUserId(5L, 7L)).thenReturn(true);
        assertSame(s, access.own(s));
    }

    @Test
    void purchaseOrderSupplierAndFarmMustShareTheSameOwner() {
        FeedSupplier s = new FeedSupplier();
        s.setSupplierId(5L);
        s.setSupplierCode("S5");
        Farm f = farm(1L);
        when(userFarms.findOwnerId(1L)).thenReturn(Optional.of(7L));
        when(userSuppliers.findOwnerId(5L)).thenReturn(Optional.of(8L));
        assertThrows(BusinessRuleException.class, () -> access.requireSameOwner(s, f));
        when(userSuppliers.findOwnerId(5L)).thenReturn(Optional.of(7L));
        assertDoesNotThrow(() -> access.requireSameOwner(s, f));
    }
}

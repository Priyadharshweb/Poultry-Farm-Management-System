package com.poultry.service;

import com.poultry.dto.AdminDto;
import com.poultry.entity.AppUser;
import com.poultry.entity.Farm;
import com.poultry.entity.FarmOwnershipLog;
import com.poultry.entity.FeedSupplier;
import com.poultry.entity.UserFarm;
import com.poultry.exception.BusinessRuleException;
import com.poultry.exception.ConflictException;
import com.poultry.exception.ForbiddenException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.AppUserRepository;
import com.poultry.repository.FarmOwnershipLogRepository;
import com.poultry.repository.FarmRepository;
import com.poultry.repository.FeedSupplierRepository;
import com.poultry.repository.UserFarmRepository;
import com.poultry.repository.UserSupplierRepository;
import com.poultry.security.AuthUser;
import com.poultry.security.FarmAccess;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.InvalidDataAccessResourceUsageException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;

class AdminServiceTest {

    private AppUserRepository users;
    private FarmRepository farms;
    private UserFarmRepository userFarms;
    private FarmAccess access;
    private FarmOwnershipLogRepository ownershipLog;
    private FeedSupplierRepository suppliers;
    private UserSupplierRepository userSuppliers;
    private AdminService service;

    @BeforeEach
    void setUp() {
        users = mock(AppUserRepository.class);
        farms = mock(FarmRepository.class);
        userFarms = mock(UserFarmRepository.class);
        access = mock(FarmAccess.class);
        when(access.user()).thenReturn(new AuthUser(1L, "admin", "Admin", "ADMIN"));
        ownershipLog = mock(FarmOwnershipLogRepository.class);
        suppliers = mock(FeedSupplierRepository.class);
        userSuppliers = mock(UserSupplierRepository.class);
        service = new AdminService(users, farms, userFarms, access, ownershipLog, suppliers, userSuppliers);
    }

    private Farm farm(Long id) {
        Farm f = new Farm();
        f.setFarmId(id);
        f.setFarmCode("F" + id);
        f.setFarmName("Farm " + id);
        return f;
    }

    private AppUser user(Long id, String role, String status, int enabled) {
        AppUser u = new AppUser();
        u.setUserId(id);
        u.setUsername("user" + id);
        u.setFullName("User " + id);
        u.setRole(role);
        u.setApprovalStatus(status);
        u.setEnabled(enabled);
        return u;
    }

    // ------------------------------------------------------------------ farm assignment

    @Test
    void assignsAnUnownedFarmToAnApprovedManager() {
        when(farms.findById(10L)).thenReturn(Optional.of(farm(10L)));
        when(users.findById(7L)).thenReturn(Optional.of(user(7L, "FARM_MANAGER", "APPROVED", 1)));
        when(userFarms.findOwnerId(10L)).thenReturn(Optional.empty());

        AdminDto.FarmRow row = service.assignFarm(10L, 7L);

        verify(userFarms).insertOwner(10L, 7L);
        assertEquals(7L, row.ownerId());
        FarmOwnershipLog entry = savedLogEntry();
        assertEquals("ASSIGN", entry.getAction());
        assertNull(entry.getFromUserId());
        assertEquals(7L, entry.getToUserId());
        assertEquals(1L, entry.getChangedBy());
    }

    @Test
    void refusesToAssignAFarmThatAnotherManagerAlreadyOwns() {
        when(farms.findById(10L)).thenReturn(Optional.of(farm(10L)));
        when(users.findById(7L)).thenReturn(Optional.of(user(7L, "FARM_MANAGER", "APPROVED", 1)));
        when(users.findById(8L)).thenReturn(Optional.of(user(8L, "FARM_MANAGER", "APPROVED", 1)));
        when(userFarms.findOwnerId(10L)).thenReturn(Optional.of(8L));

        ConflictException ex = assertThrows(ConflictException.class, () -> service.assignFarm(10L, 7L));

        assertTrue(ex.getMessage().contains("user8"));
        verify(userFarms, never()).insertOwner(anyLong(), anyLong());
    }

    @Test
    void assigningToTheCurrentOwnerChangesNothing() {
        when(farms.findById(10L)).thenReturn(Optional.of(farm(10L)));
        when(users.findById(7L)).thenReturn(Optional.of(user(7L, "FARM_MANAGER", "APPROVED", 1)));
        when(userFarms.findOwnerId(10L)).thenReturn(Optional.of(7L));

        assertEquals(7L, service.assignFarm(10L, 7L).ownerId());
        verify(userFarms, never()).insertOwner(anyLong(), anyLong());
    }

    @Test
    void aSimultaneousAssignmentLosesToTheDatabaseKey() {
        when(farms.findById(10L)).thenReturn(Optional.of(farm(10L)));
        when(users.findById(7L)).thenReturn(Optional.of(user(7L, "FARM_MANAGER", "APPROVED", 1)));
        when(userFarms.findOwnerId(10L)).thenReturn(Optional.empty());
        when(userFarms.insertOwner(10L, 7L)).thenThrow(new DataIntegrityViolationException("ORA-00001"));

        assertThrows(ConflictException.class, () -> service.assignFarm(10L, 7L));
        verify(ownershipLog, never()).saveAndFlush(any());
    }

    @Test
    void onlyAnApprovedEnabledFarmManagerCanOwnAFarm() {
        when(farms.findById(10L)).thenReturn(Optional.of(farm(10L)));
        when(userFarms.findOwnerId(10L)).thenReturn(Optional.empty());

        when(users.findById(2L)).thenReturn(Optional.of(user(2L, "ADMIN", "APPROVED", 1)));
        assertThrows(BusinessRuleException.class, () -> service.assignFarm(10L, 2L));
        when(users.findById(3L)).thenReturn(Optional.of(user(3L, "STAFF", "APPROVED", 1)));
        assertThrows(BusinessRuleException.class, () -> service.assignFarm(10L, 3L));
        when(users.findById(4L)).thenReturn(Optional.of(user(4L, "FARM_MANAGER", "PENDING", 0)));
        assertThrows(BusinessRuleException.class, () -> service.assignFarm(10L, 4L));
        verify(userFarms, never()).insertOwner(anyLong(), anyLong());
    }

    @Test
    void unknownFarmOrUserIsNotFound() {
        when(farms.findById(99L)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.assignFarm(99L, 7L));
        when(farms.findById(10L)).thenReturn(Optional.of(farm(10L)));
        when(users.findById(77L)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.assignFarm(10L, 77L));
    }

    @Test
    void aFarmManagerCannotUseAdminOperations() {
        when(access.user()).thenReturn(new AuthUser(7L, "user7", "User 7", "FARM_MANAGER"));
        assertThrows(ForbiddenException.class, () -> service.assignFarm(10L, 7L));
        assertThrows(ForbiddenException.class, () -> service.approve(7L));
        assertThrows(ForbiddenException.class, () -> service.users(null, null));
        verify(userFarms, never()).insertOwner(anyLong(), anyLong());
    }

    // ------------------------------------------------------------------ approval

    @Test
    void approvalEnablesAPendingAccountAndRecordsWho() {
        AppUser pending = user(7L, "FARM_MANAGER", "PENDING", 0);
        when(users.findById(7L)).thenReturn(Optional.of(pending));

        service.approve(7L);

        assertEquals("APPROVED", pending.getApprovalStatus());
        assertEquals(1, pending.getEnabled());
        assertEquals(1L, pending.getApprovedBy());
        assertNotNull(pending.getApprovedAt());
    }

    @Test
    void rejectionKeepsTheAccountDisabled() {
        AppUser pending = user(7L, "FARM_MANAGER", "PENDING", 0);
        when(users.findById(7L)).thenReturn(Optional.of(pending));

        service.reject(7L);

        assertEquals("REJECTED", pending.getApprovalStatus());
        assertEquals(0, pending.getEnabled());
    }

    @Test
    void onlyPendingAccountsCanBeApprovedOrRejected() {
        when(users.findById(7L)).thenReturn(Optional.of(user(7L, "FARM_MANAGER", "APPROVED", 1)));
        assertThrows(ConflictException.class, () -> service.approve(7L));
        assertThrows(ConflictException.class, () -> service.reject(7L));
    }

    // ------------------------------------------------------------------ helpers for the new tests

    private FarmOwnershipLog savedLogEntry() {
        ArgumentCaptor<FarmOwnershipLog> c = ArgumentCaptor.forClass(FarmOwnershipLog.class);
        verify(ownershipLog).saveAndFlush(c.capture());
        return c.getValue();
    }

    private UserFarm ownerRow(Long ownerId) {
        UserFarm row = mock(UserFarm.class);
        when(row.getUserId()).thenReturn(ownerId);
        return row;
    }

    
private void farmOwnedBy(Long farmId, Long ownerId) {
    when(farms.findById(farmId))
            .thenReturn(Optional.of(farm(farmId)));

    UserFarm row = ownerRow(ownerId);

    when(userFarms.lockByFarmId(farmId))
            .thenReturn(Optional.of(row));

    when(users.findById(ownerId))
            .thenReturn(Optional.of(user(ownerId, "FARM_MANAGER", "APPROVED", 1)));
}


    // ------------------------------------------------------------------ farm transfer

    @Test
    void transfersAFarmToAnotherApprovedManagerAndRecordsIt() {
        farmOwnedBy(10L, 8L);
        when(users.findById(7L)).thenReturn(Optional.of(user(7L, "FARM_MANAGER", "APPROVED", 1)));
        when(userFarms.transferOwner(10L, 8L, 7L)).thenReturn(1);

        AdminDto.FarmRow row = service.transferFarm(10L, new AdminDto.TransferRequest(7L, 8L, "  Sold to new manager  "));

        assertEquals(7L, row.ownerId());
        verify(userFarms).transferOwner(10L, 8L, 7L);
        FarmOwnershipLog entry = savedLogEntry();
        assertEquals("TRANSFER", entry.getAction());
        assertEquals(8L, entry.getFromUserId());
        assertEquals(7L, entry.getToUserId());
        assertEquals(1L, entry.getChangedBy());
        assertEquals("Sold to new manager", entry.getReason());
        verify(userFarms, never()).insertOwner(anyLong(), anyLong());          // never a second owner row
    }

    @Test
    void theOwnershipRowIsLockedBeforeItIsChanged() {
        farmOwnedBy(10L, 8L);
        when(users.findById(7L)).thenReturn(Optional.of(user(7L, "FARM_MANAGER", "APPROVED", 1)));
        when(userFarms.transferOwner(10L, 8L, 7L)).thenReturn(1);

        service.transferFarm(10L, new AdminDto.TransferRequest(7L, 8L, null));

        var order = inOrder(userFarms, ownershipLog);
        order.verify(userFarms).lockByFarmId(10L);
        order.verify(userFarms).transferOwner(10L, 8L, 7L);
        order.verify(ownershipLog).saveAndFlush(any(FarmOwnershipLog.class));
    }

    @Test
    void aStaleScreenCannotOverwriteSomeoneElsesChange() {
        farmOwnedBy(10L, 9L);                                     // it is now owned by 9, the Admin saw 8
        when(users.findById(7L)).thenReturn(Optional.of(user(7L, "FARM_MANAGER", "APPROVED", 1)));

        ConflictException ex = assertThrows(ConflictException.class,
                () -> service.transferFarm(10L, new AdminDto.TransferRequest(7L, 8L, null)));

        assertTrue(ex.getMessage().contains("user9"));
        verify(userFarms, never()).transferOwner(anyLong(), anyLong(), anyLong());
        verify(ownershipLog, never()).saveAndFlush(any());
    }

    @Test
    void aFarmCannotBeTransferredToItsCurrentOwner() {
        farmOwnedBy(10L, 8L);
        assertThrows(BusinessRuleException.class, () -> service.transferFarm(10L, new AdminDto.TransferRequest(8L, 8L, null)));
        verify(userFarms, never()).transferOwner(anyLong(), anyLong(), anyLong());
    }

    @Test
    void aFarmWithoutAnOwnerMustBeAssignedNotTransferred() {
        when(farms.findById(10L)).thenReturn(Optional.of(farm(10L)));
        when(users.findById(7L)).thenReturn(Optional.of(user(7L, "FARM_MANAGER", "APPROVED", 1)));
        when(userFarms.lockByFarmId(10L)).thenReturn(Optional.empty());

        assertThrows(ConflictException.class, () -> service.transferFarm(10L, new AdminDto.TransferRequest(7L, 8L, null)));
        verify(userFarms, never()).transferOwner(anyLong(), anyLong(), anyLong());
    }

    @Test
    void theNewOwnerMustBeAnApprovedEnabledFarmManager() {
        farmOwnedBy(10L, 8L);
        when(users.findById(2L)).thenReturn(Optional.of(user(2L, "ADMIN", "APPROVED", 1)));
        when(users.findById(4L)).thenReturn(Optional.of(user(4L, "FARM_MANAGER", "PENDING", 0)));
        when(users.findById(5L)).thenReturn(Optional.of(user(5L, "FARM_MANAGER", "APPROVED", 0)));

        for (long target : new long[]{2L, 4L, 5L}) {
            assertThrows(BusinessRuleException.class,
                    () -> service.transferFarm(10L, new AdminDto.TransferRequest(target, 8L, null)));
        }
        verify(userFarms, never()).transferOwner(anyLong(), anyLong(), anyLong());
    }

    @Test
    void ifTheRowChangedHandsInBetweenNothingIsRecorded() {
        farmOwnedBy(10L, 8L);
        when(users.findById(7L)).thenReturn(Optional.of(user(7L, "FARM_MANAGER", "APPROVED", 1)));
        when(userFarms.transferOwner(10L, 8L, 7L)).thenReturn(0);

        assertThrows(ConflictException.class, () -> service.transferFarm(10L, new AdminDto.TransferRequest(7L, 8L, null)));
        verify(ownershipLog, never()).saveAndFlush(any());
    }

    @Test
    void ifTheHistoryCannotBeWrittenTheTransferFailsSoTheTransactionRollsBack() {
        farmOwnedBy(10L, 8L);
        when(users.findById(7L)).thenReturn(Optional.of(user(7L, "FARM_MANAGER", "APPROVED", 1)));
        when(userFarms.transferOwner(10L, 8L, 7L)).thenReturn(1);
        when(ownershipLog.saveAndFlush(any(FarmOwnershipLog.class)))
                .thenThrow(new InvalidDataAccessResourceUsageException("ORA-00942: table or view does not exist"));

        BusinessRuleException ex = assertThrows(BusinessRuleException.class,
                () -> service.transferFarm(10L, new AdminDto.TransferRequest(7L, 8L, null)));

        assertTrue(ex.getMessage().contains("FARM_OWNERSHIP_LOG"));     // a RuntimeException: @Transactional rolls back the UPDATE
    }

    @Test
    void onlyAnAdminCanTransfer() {
        when(access.user()).thenReturn(new AuthUser(7L, "user7", "User 7", "FARM_MANAGER"));
        assertThrows(ForbiddenException.class, () -> service.transferFarm(10L, new AdminDto.TransferRequest(7L, 8L, null)));
        assertThrows(ForbiddenException.class, () -> service.farmHistory(10L));
        verify(userFarms, never()).lockByFarmId(anyLong());
        verify(userFarms, never()).transferOwner(anyLong(), anyLong(), anyLong());
    }

    @Test
    void historyShowsWhoMovedTheFarmFromWhomToWhom() {
        when(farms.findById(10L)).thenReturn(Optional.of(farm(10L)));
        FarmOwnershipLog transfer = new FarmOwnershipLog(10L, "TRANSFER", 8L, 7L, 1L, "sold");
        FarmOwnershipLog assign = new FarmOwnershipLog(10L, "ASSIGN", null, 8L, 1L, null);
        when(ownershipLog.findByFarmIdOrderByLogIdDesc(10L)).thenReturn(List.of(transfer, assign));
        when(users.findAllById(any())).thenReturn(List.of(
                user(1L, "ADMIN", "APPROVED", 1), user(7L, "FARM_MANAGER", "APPROVED", 1), user(8L, "FARM_MANAGER", "APPROVED", 1)));

        List<AdminDto.OwnershipEvent> events = service.farmHistory(10L);

        assertEquals(2, events.size());
        assertEquals("TRANSFER", events.get(0).action());
        assertEquals("user8", events.get(0).fromUsername());
        assertEquals("user7", events.get(0).toUsername());
        assertEquals("user1", events.get(0).changedByUsername());
        assertNull(events.get(1).fromUsername());
    }

    // ------------------------------------------------------------------ supplier ownership

    private FeedSupplier supplier(Long id) {
        FeedSupplier s = new FeedSupplier();
        s.setSupplierId(id);
        s.setSupplierCode("SUP" + id);
        s.setSupplierName("Supplier " + id);
        return s;
    }

    @Test
    void assignsAnUnownedSupplierToAnApprovedManager() {
        when(suppliers.findById(500L)).thenReturn(Optional.of(supplier(500L)));
        when(users.findById(7L)).thenReturn(Optional.of(user(7L, "FARM_MANAGER", "APPROVED", 1)));
        when(userSuppliers.findOwnerId(500L)).thenReturn(Optional.empty());

        AdminDto.SupplierRow row = service.assignSupplier(500L, 7L);

        verify(userSuppliers).insertOwner(500L, 7L);
        assertEquals(7L, row.ownerId());
    }

    @Test
    void aSupplierAlreadyOwnedByAnotherManagerIsNeverReassigned() {
        when(suppliers.findById(500L)).thenReturn(Optional.of(supplier(500L)));
        when(users.findById(7L)).thenReturn(Optional.of(user(7L, "FARM_MANAGER", "APPROVED", 1)));
        when(users.findById(8L)).thenReturn(Optional.of(user(8L, "FARM_MANAGER", "APPROVED", 1)));
        when(userSuppliers.findOwnerId(500L)).thenReturn(Optional.of(8L));

        assertThrows(ConflictException.class, () -> service.assignSupplier(500L, 7L));
        verify(userSuppliers, never()).insertOwner(anyLong(), anyLong());
    }

    @Test
    void aSimultaneousSupplierAssignmentLosesToTheDatabaseKey() {
        when(suppliers.findById(500L)).thenReturn(Optional.of(supplier(500L)));
        when(users.findById(7L)).thenReturn(Optional.of(user(7L, "FARM_MANAGER", "APPROVED", 1)));
        when(userSuppliers.findOwnerId(500L)).thenReturn(Optional.empty());
        when(userSuppliers.insertOwner(500L, 7L)).thenThrow(new DataIntegrityViolationException("ORA-00001"));

        assertThrows(ConflictException.class, () -> service.assignSupplier(500L, 7L));
    }

    @Test
    void aSupplierCanOnlyBelongToAnApprovedFarmManager() {
        when(suppliers.findById(500L)).thenReturn(Optional.of(supplier(500L)));
        when(userSuppliers.findOwnerId(500L)).thenReturn(Optional.empty());
        when(users.findById(4L)).thenReturn(Optional.of(user(4L, "FARM_MANAGER", "PENDING", 0)));
        when(users.findById(3L)).thenReturn(Optional.of(user(3L, "STAFF", "APPROVED", 1)));

        assertThrows(BusinessRuleException.class, () -> service.assignSupplier(500L, 4L));
        assertThrows(BusinessRuleException.class, () -> service.assignSupplier(500L, 3L));
        verify(userSuppliers, never()).insertOwner(anyLong(), anyLong());
    }
}

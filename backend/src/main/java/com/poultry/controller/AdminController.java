package com.poultry.controller;

import com.poultry.dto.AdminDto;
import com.poultry.service.AdminService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** ADMIN only (enforced by the URL rule in SecurityConfig and again in AdminService). */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@Tag(name = "Administration")
public class AdminController {

    private final AdminService service;

    /** status = PENDING | APPROVED | REJECTED, role = FARM_MANAGER | ADMIN | STAFF (both optional). */
    @GetMapping("/users")
    public List<AdminDto.UserRow> users(@RequestParam(required = false) String status,
                                        @RequestParam(required = false) String role) {
        return service.users(status, role);
    }

    @PostMapping("/users/{id}/approve")
    public AdminDto.UserRow approve(@PathVariable Long id) {
        return service.approve(id);
    }

    @PostMapping("/users/{id}/reject")
    public AdminDto.UserRow reject(@PathVariable Long id) {
        return service.reject(id);
    }

    /** Every farm with its single owner (null when it has none). */
    @GetMapping("/farms")
    public List<AdminDto.FarmRow> farms() {
        return service.farms();
    }

    /** 409 if the farm already has an owner. */
    @PutMapping("/farms/{farmId}/owner")
    public AdminDto.FarmRow assign(@PathVariable Long farmId, @Valid @RequestBody AdminDto.AssignOwnerRequest request) {
        return service.assignFarm(farmId, request.userId());
    }

    /** Moves a farm that already has an owner to another approved Farm Manager (atomic; 409 if it changed meanwhile). */
    @PostMapping("/farms/{farmId}/transfer")
    public AdminDto.FarmRow transfer(@PathVariable Long farmId, @Valid @RequestBody AdminDto.TransferRequest request) {
        return service.transferFarm(farmId, request);
    }

    @GetMapping("/farms/{farmId}/ownership-history")
    public List<AdminDto.OwnershipEvent> history(@PathVariable Long farmId) {
        return service.farmHistory(farmId);
    }

    /** Every supplier with its single owner (null when it has none). */
    @GetMapping("/suppliers")
    public List<AdminDto.SupplierRow> suppliers() {
        return service.suppliers();
    }

    /** 409 if the supplier already has an owner. */
    @PutMapping("/suppliers/{supplierId}/owner")
    public AdminDto.SupplierRow assignSupplier(@PathVariable Long supplierId,
                                               @Valid @RequestBody AdminDto.AssignOwnerRequest request) {
        return service.assignSupplier(supplierId, request.userId());
    }
}

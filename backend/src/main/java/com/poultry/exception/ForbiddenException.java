package com.poultry.exception;

/** HTTP 403: authenticated, but not allowed (e.g. account pending approval, or wrong role). */
public class ForbiddenException extends RuntimeException {
    public ForbiddenException(String message) {
        super(message);
    }
}

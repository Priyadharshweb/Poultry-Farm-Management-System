package com.poultry.exception;

/** HTTP 401: missing / invalid credentials. */
public class UnauthorizedException extends RuntimeException {
    public UnauthorizedException(String message) {
        super(message);
    }
}

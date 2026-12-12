package com.poultry.exception;

/** Duplicate / conflicting record. HTTP 409. */
public class ConflictException extends RuntimeException {
    public ConflictException(String message) {
        super(message);
    }
}

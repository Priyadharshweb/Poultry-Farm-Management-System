package com.poultry.exception;

/** A business rule was violated (e.g. selling more birds than available). HTTP 422. */
public class BusinessRuleException extends RuntimeException {
    public BusinessRuleException(String message) {
        super(message);
    }
}

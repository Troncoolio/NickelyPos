package com.nickely.pos.common;

/** Violación de una regla de negocio, p. ej. stock insuficiente (HTTP 409). */
public class BusinessException extends RuntimeException {
    public BusinessException(String message) {
        super(message);
    }
}
